// Smoke-test a single synthetic inquiry and remove only this run's record.
const {getAccessToken}=require('firebase-tools/lib/auth');
const {randomUUID}=require('node:crypto');
async function check(){
  const {access_token}=await getAccessToken(process.env.FIREBASE_TOKEN,[]);
  const url='https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app/zariBusiness/inquiries/'+randomUUID()+'.json';
  const admin={Authorization:'Bearer '+access_token};
  const item={name:'Deployment check',email:'test@example.invalid',company:'',region:'',quantity:'5 kg',message:'Automated deployment verification',type:'Wholesale',product:'Royal Basmati',pack:'5 kg',stage:'New',createdAt:{'.sv':'timestamp'}};
  const config=await (await fetch('https://zari-rice.web.app/__/firebase/init.json')).json();
  const authUrl='https://identitytoolkit.googleapis.com/v1/accounts:';
  const sign=await fetch(authUrl+'signUp?key='+config.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
  if(!sign.ok)throw Error('Anonymous intake sign-in failed: '+sign.status);
  const {localId,idToken}=await sign.json();
  const base=url.split('/inquiries/')[0],path='inquiries/'+url.split('/inquiries/')[1].slice(0,-5);
  const send=()=>fetch(base+'.json?auth='+encodeURIComponent(idToken),{method:'PATCH',body:JSON.stringify({[path]:item,['submissionClock/'+localId]:{'.sv':'timestamp'}})});
  const sent=await send();
  if (!sent.ok) throw Error('Customer submission failed: '+sent.status);
  try{
    if((await fetch(url)).ok)throw Error('Private inquiry is readable anonymously');
    const received=await (await fetch(url,{headers:admin})).json();
    if(received.email!==item.email || typeof received.createdAt!=='number')throw Error('Stored inquiry mismatch');
    if((await send()).ok)throw Error('Repeat submission permitted');
    console.log('Customer write, stored quote, and private read restriction verified');
  }finally{
    await fetch(base+'/submissionClock/'+localId+'.json',{method:'DELETE',headers:admin});
    await fetch(authUrl+'delete?key='+config.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken})});
    if(!(await fetch(url,{method:'DELETE',headers:admin})).ok)throw Error('Test record cleanup failed');
  }
}
check().catch(e=>{console.error(e.message);process.exitCode=1});
