const {getAccessToken}=require('firebase-tools/lib/auth');
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const project='zari-rice',db='https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app';
const firestore='https://firestore.googleapis.com/v1/projects/'+project+'/databases';
async function main(){
 const {access_token}=await getAccessToken(process.env.FIREBASE_TOKEN,[]);
 async function api(url,method='GET',body,allowed=[]){
  const r=await fetch(url,{method,headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const txt=await r.text();
  if(!r.ok&&!allowed.includes(r.status))throw Error(method+' '+new URL(url).pathname+' '+r.status+' '+JSON.stringify(JSON.parse(txt).error?.message||'Request failed'));
  return r.ok&&txt?JSON.parse(txt):null;
 }
 const get=k=>api(db+'/'+k+'.json'),patch=(k,x)=>api(db+'/'+k+'.json','PATCH',x);
 const b='zariBusiness',now=Date.now();
 if(process.argv.includes('--init')){
  const use='https://serviceusage.googleapis.com/v1/projects/1714834902/services/firestore.googleapis.com';
  if((await api(use)).state!=='ENABLED'){const op=await api(use+':enable','POST',{});while(!(await api('https://serviceusage.googleapis.com/v1/'+op.name)).done)await new Promise(r=>setTimeout(r,2000));}
  if(!(await api(firestore+'/(default)','GET',undefined,[404]))){const op=await api(firestore+'?databaseId=(default)','POST',{type:'FIRESTORE_NATIVE',locationId:'asia-south1'});while(!(await api('https://firestore.googleapis.com/v1/'+op.name)).done)await new Promise(r=>setTimeout(r,2000));}
  const owners=await get('zariAccess/staff');if(!owners||!Object.keys(owners).length)throw Error('Existing authorized owner required.');
  for(const [id,email] of Object.entries(owners)){
   await patch('zariAccess/members/'+id,{email,role:'Owner'});
   await api(firestore+'/(default)/documents/admins/'+id,'PATCH',{fields:{email:{stringValue:email},role:{stringValue:'Owner'}}});
  }
  const ctx={window:{}};vm.runInNewContext(fs.readFileSync('data.js','utf8'),ctx);const d=ctx.window.ZARI_DATA;
  if(!(await get(b+'/published/initialized'))){
   const keyed=arr=>Object.fromEntries(arr.map((x,i)=>[x.id||'dish-'+i,{...x,order:i,status:'Published'}]));
   await patch(b+'/published',{products:keyed(d.products),recipes:keyed(d.recipes),finder:keyed(d.finder),profile:{brand:'ZARI',manufacturer:'Shubh Lakshmi Foods'},initialized:true});
   if(!(await get(b+'/rates')))await patch(b+'/rates',d.rates);
  }
 }
 const jobs=await get(b+'/schedule')||{};
 for(const [id,j] of Object.entries(jobs)){
  if(j.status!=='Scheduled'||!Number.isFinite(j.at)||j.at>now||!Number.isFinite(j.rate)||j.rate<=0||j.rate>100000||!/^[a-zA-Z0-9_-]+$/.test(j.product))continue;
  const previous=await get(b+'/rates/'+j.product);
  await patch(b,{['rates/'+j.product]:j.rate,['schedule/'+id+'/status']:'Completed',['rateHistory/'+id]:{product:j.product,previous:previous??0,rate:j.rate,by:j.by,at:now,reason:j.reason||'Scheduled change'},['audit/'+id]:{action:'Scheduled rate published',path:j.product,at:now,uid:'scheduler'}});
 }
 for(const [id,r] of Object.entries(await get(b+'/staffRequests')||{})){
  if(r.status!=='Requested'||!['Content Manager','Sales Manager','Analytics Viewer','Revoke'].includes(r.role))continue;
  const accounts='https://identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts';
  let user=(await api(accounts+':lookup','POST',{email:[r.email]})).users?.[0];
  if(!user && r.role!=='Revoke')user=await api(accounts,'POST',{email:r.email,password:crypto.randomBytes(40).toString('hex')});
  if(user){
   const member=await get('zariAccess/members/'+user.localId);
   if(member?.role==='Owner'){await patch(b+'/staffRequests/'+id,{status:'Owner protected'});continue;}
   await api(firestore+'/(default)/documents/admins/'+user.localId,'PATCH',{fields:{email:{stringValue:r.email},role:{stringValue:r.role}}});
   await api(db+'/zariAccess/members/'+user.localId+'.json','PUT',r.role==='Revoke'?null:{email:r.email,role:r.role});
  }
  await patch(b+'/staffRequests/'+id,{status:'Completed',completedAt:now});
 }
 const [inquiries,orders,seo]=await Promise.all([get(b+'/inquiries'),get(b+'/orders'),get(b+'/seoDraft')]);
 const daily={};
 function bucket(day){return daily[day] ||= {inquiries:0,orders:0,revenue:0,quantityKg:0};}
 for(const r of Object.values(inquiries||{}))if(Number.isFinite(r.createdAt))bucket(new Date(r.createdAt+19800000).toISOString().slice(0,10)).inquiries++;
 for(const r of Object.values(orders||{}))if(r.status==='Confirmed' && /^\d{4}-\d{2}-\d{2}$/.test(r.date)){
  const row=bucket(r.date);row.orders++;row.revenue+=r.amount;row.quantityKg+=r.quantity*({kg:1,quintal:100,tonne:1000}[r.unit]||1);
 }
 const traffic=await get(b+'/telemetry');
 for(const browser of Object.values(traffic||{}))for(const visit of Object.values(browser||{})){
  if(!Number.isFinite(visit.start)||Math.abs(visit.start)>8640000000000000-19800000)continue;
  const day=bucket(new Date(visit.start+19800000).toISOString().slice(0,10));
  day.visits=(day.visits||0)+1;
  const events=day.events||=Object.create(null);
  for(const [key,count] of Object.entries(visit.events||{}))if(Number.isFinite(count))events[key]=(events[key]||0)+count;
 }
 const earlier=await get(b+'/businessReports')||{};const changes={};
 for(const key of new Set([...Object.keys(daily),...Object.keys(earlier)]))if(JSON.stringify(daily[key])!==JSON.stringify(earlier[key]))changes[key]=daily[key]||null;
 if(Object.keys(changes).length)await patch(b+'/businessReports',changes);
 const [prefs,members,sent]=await Promise.all([get(b+'/preferences'),get('zariAccess/members'),get('zariRuntime/pushCursor')]);
 for(const [id,pref] of Object.entries(prefs||{})){
  if(!pref.push?.enabled || !pref.push.token || !['Owner','Sales Manager'].includes(members?.[id]?.role))continue;
  const last=sent?.[id]?.at||pref.push.enrolled||now,day=new Date(now+19800000).toISOString().slice(0,10);
  const fresh=Object.values(inquiries||{}).filter(x=>x.createdAt>last&&x.createdAt<=now).length;
  const due=sent?.[id]?.day===day?0:Object.values(inquiries||{}).filter(x=>x.followUp && x.followUp<=day && !['Won','Converted','Closed'].includes(x.stage)).length;
  if(fresh||due){
   const response=await fetch('https://fcm.googleapis.com/v1/projects/'+project+'/messages:send',{method:'POST',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},body:JSON.stringify({message:{token:pref.push.token,data:{zariNotice:fresh+' new inquiries · '+due+' follow-ups due'}}})});
   if(!response.ok){console.warn('Push delivery not confirmed: HTTP '+response.status);continue;}
  }
  await patch('zariRuntime/pushCursor/'+id,{at:now,day});
 }
 if(seo?.status==='Requested' && process.env.GH_TOKEN){
  require('node:child_process').execFileSync('gh',['workflow','run','firebase.yml','--ref','main'],{stdio:'inherit'});
  await patch(b+'/seoDraft',{status:'Build queued'});
 }
 console.log('Business worker completed.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
