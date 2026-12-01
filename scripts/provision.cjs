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
  if (process.env.ZARI_ADMIN_EMAIL) {
    await api(db+'/zariAccess/ownerEmail.json','PUT',process.env.ZARI_ADMIN_EMAIL.trim().toLowerCase());
    console.log('Administrator mailbox assigned');
  }
  const config='https://identitytoolkit.googleapis.com/admin/v2/projects/'+project+'/config';
  if ((await api(config,'GET',null,[404])).status===404) {
    await api('https://www.googleapis.com/identitytoolkit/v3/relyingparty/setProjectConfig','POST',{delegatedProjectNumber:'1714834902',allowPasswordUser:true});
  }
  await api(config+'?updateMask=signIn.email.enabled,signIn.email.passwordRequired','PATCH',{signIn:{email:{enabled:true,passwordRequired:true}}});
  console.log('Email sign-in configured');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
