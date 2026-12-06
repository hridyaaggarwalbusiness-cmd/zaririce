const {getAccessToken} = require('firebase-tools/lib/auth');
const project = 'zari-rice';
const dbName = 'zari-rice-default-rtdb';
const adminSite = 'zari-rice-admin';
async function main() {
  const {access_token} = await getAccessToken(process.env.FIREBASE_TOKEN, []);
  async function api(url, method='GET', body, allowed=[]) {
    const res = await fetch(url, {method, headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'}, body:body && JSON.stringify(body)});
    if (!res.ok && !allowed.includes(res.status)) {
      const error = await res.json().catch(()=>({}));
      throw new Error(method+' '+new URL(url).pathname+' '+res.status+' '+(error.error?.message || ''));
    }
    const text=await res.text();
    return {status:res.status, data:text ? require('json5').parse(text) : null};
  }
  const sites = 'https://firebasehosting.googleapis.com/v1beta1/projects/'+project+'/sites';
  if ((await api(sites+'/'+adminSite,'GET',null,[404])).status===404) await api(sites+'?siteId='+adminSite,'POST',{});
  console.log('Admin Hosting site ready');
  const usage='https://serviceusage.googleapis.com/v1/projects/1714834902/services/';
  for(const name of ['firebasedatabase.googleapis.com','identitytoolkit.googleapis.com']){
    if ((await api(usage+name)).data.state!=='ENABLED') {
      const op=await api(usage+name+':enable','POST',{});
      while (!(await api('https://serviceusage.googleapis.com/v1/'+op.data.name)).data.done) await new Promise(r=>setTimeout(r,2000));
    }
  }
  const instances='https://firebasedatabase.googleapis.com/v1beta/projects/'+project+'/locations/asia-southeast1/instances';
  if ((await api(instances+'/'+dbName,'GET',null,[404])).status===404) {
    await api(instances+'?databaseId='+dbName,'POST',{type:'DEFAULT_DATABASE'});
  }
  console.log('Realtime Database ready');
  const db = 'https://'+dbName+'.asia-southeast1.firebasedatabase.app';
  const rulesUrl = db+'/.settings/rules.json';
  const existing = (await api(rulesUrl)).data;
  if (existing.rules['.read'] || existing.rules['.write']) throw new Error('Review existing root permissions before installing private inquiry rules');
  const additions = require('../business-rules.json');
  await api(rulesUrl,'PUT',{rules:{...existing.rules,...additions}});
  console.log('Business database rules installed');
  // Move previously submitted reviews once, after retiring the visitor inbox rule.
  const inbox=(await api(db+'/zariBusiness/reviewInbox.json')).data || {};
  const moves={};
  for(const [key,review] of Object.entries(inbox)){
    const {author,score,comment,createdAt}=review;
    if(typeof author!=='string'||typeof comment!=='string'||!Number.isInteger(score)||score<1||score>5)continue;
    const id=require('node:crypto').createHash('sha256').update('legacy-review:'+key).digest('hex');
    moves['customerReviews/'+id]={author,score,comment,createdAt};
    moves['reviewInbox/'+key]=null;
  }
  if(Object.keys(moves).length)await api(db+'/zariBusiness.json','PATCH',moves);
  const event=JSON.parse(require('node:fs').readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  const emails=(event.inputs?.staff || '').split(',').map(e=>e.trim().toLowerCase()).filter(Boolean);
  if (!emails.length) return;
  const known=(await api(db+'/zariAccess/staff.json')).data || {};
  const staff={};
  const accounts='https://identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts';
  for(const email of new Set(emails)) {
    const found=await api(accounts+':lookup','POST',{email:[email]});
    let account=found.data.users?.[0];
    if(!account){
      account=(await api(accounts,'POST',{email,password:require('node:crypto').randomBytes(48).toString('base64url')})).data;
    } else if(!account.emailVerified && known[account.localId]!==email){
      throw new Error('Existing unverified account: verify its mailbox before assigning staff access.');
    }
    staff[account.localId]=email;
  }
  await api(db+'/zariAccess.json','PATCH',{staff,ownerUid:null,ownerEmail:null});
  console.log('Provisioned '+Object.keys(staff).length+' designated staff accounts');

}
main().catch(e=>{console.error(e.message);process.exitCode=1});
