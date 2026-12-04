import {useState} from 'react';
import {change,services} from './core';
import {Alert,useAction} from './ui';
export default function Push({enabled}:{enabled:boolean}){
 const a=useAction(),[consent,C]=useState(false);
 async function toggle(){
  const {auth}=await services,user=auth.currentUser!;
  const {isSupported,getMessaging,getToken,deleteToken}=await import('firebase/messaging');
  if(!await isSupported())throw Error('Push is unavailable in this browser. In-app notifications are available.');
  const messaging=getMessaging(auth.app),path='preferences/'+user.uid+'/push';
  if(enabled){await change('Disable push','preferences',{[path]:null});await deleteToken(messaging);return;}
  if(!consent)throw Error('Choose whether to receive desktop alerts.');
  if(await Notification.requestPermission()!=='granted')throw Error('Permission was declined. In-app notifications are available.');
  const sw=await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  const token=await getToken(messaging,{serviceWorkerRegistration:sw,...(import.meta.env.VITE_FCM_VAPID_KEY?{vapidKey:import.meta.env.VITE_FCM_VAPID_KEY}:{})});
  await change('Enable push','preferences',{[path]:{token,enabled:true,enrolled:Date.now()}});
 }
 return <section className="panel pad"><h2>Desktop notifications</h2>{!enabled&&<label><input type="checkbox" checked={consent} onChange={e=>C(e.target.checked)}/> Notify this browser about new inquiries and sales follow-ups.</label>}<button disabled={a.busy||!enabled&&!consent} onClick={()=>a.run(toggle,enabled?'Push disabled.':'Browser subscription saved.')}>{enabled?'Disable push':'Enable browser notifications'}</button><Alert>{a.message}</Alert></section>
}
