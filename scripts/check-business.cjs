// Smoke-test a single synthetic inquiry and remove only this run's record.
const {getAccessToken}=require('firebase-tools/lib/auth');
const {randomUUID}=require('node:crypto');
async function check(){
  const {access_token}=await getAccessToken(process.env.FIREBASE_TOKEN,[]);
  const url='https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app/zariBusiness/inquiries/'+randomUUID()+'.json';
  const admin={Authorization:'Bearer '+access_token};
  const item={name:'Deployment check',email:'test@example.invalid',company:'',region:'',quantity:'5 kg',message:'Automated deployment verification',type:'Wholesale',product:'Royal Basmati',pack:'5 kg',stage:'New',createdAt:{'.sv':'timestamp'}};
  const sent=await fetch(url,{method:'PUT',body:JSON.stringify(item)});
  if (!sent.ok) throw Error('Customer submission failed: '+sent.status);
  try{
    if((await fetch(url)).ok)throw Error('Private inquiry is readable anonymously');
    const received=await (await fetch(url,{headers:admin})).json();
    if(received.email!==item.email || typeof received.createdAt!=='number')throw Error('Stored inquiry mismatch');
    console.log('Customer write, stored quote, and private read restriction verified');
  }finally{
    if(!(await fetch(url,{method:'DELETE',headers:admin})).ok)throw Error('Test record cleanup failed');
  }
}
check().catch(e=>{console.error(e.message);process.exitCode=1});
