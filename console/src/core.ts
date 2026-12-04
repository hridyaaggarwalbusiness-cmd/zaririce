import {initializeApp} from 'firebase/app';
import {connectAuthEmulator,getAuth,browserSessionPersistence,setPersistence,type User} from 'firebase/auth';
import {connectDatabaseEmulator,getDatabase,ref,get,update,query,orderByKey,limitToLast,serverTimestamp,onValue} from 'firebase/database';
export type Data=Record<string,any>;
export type Row=Data & {id:string};
export type Role='Owner'|'Content Manager'|'Sales Manager'|'Analytics Viewer';
export const pages=['Dashboard','Live Rice Rates','Products','Business Inquiries','Quotations','Website Editor','Analytics','Revenue Tracker','Recipes & Recommendations','Notifications','Business Settings'] as const;
export type Page=typeof pages[number];
export const permitted=(role:Role,p:Page)=>role==='Owner'||['Dashboard','Notifications'].includes(p)||(role==='Sales Manager'&&['Business Inquiries','Quotations','Revenue Tracker','Analytics'].includes(p))||(role==='Content Manager'&&['Live Rice Rates','Products','Website Editor','Recipes & Recommendations'].includes(p))||(role==='Analytics Viewer'&&p==='Analytics');
const databaseURL='https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app';
export const services=(async()=>{
 const local=import.meta.env.DEV&&import.meta.env.VITE_USE_EMULATORS==='true'&&['127.0.0.1','localhost'].includes(location.hostname);
 const config=local?{apiKey:'local-demo',projectId:'demo-zari',authDomain:'demo-zari.firebaseapp.com',databaseURL:'https://demo-zari-default-rtdb.firebaseio.com'}:await fetch('/__/firebase/init.json').then(async r=>{if(!r.ok)throw Error('Cannot load Firebase configuration.');return {...await r.json(),databaseURL}});
 const app=initializeApp(config);const auth=getAuth(app),db=getDatabase(app);
 if(local){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectDatabaseEmulator(db,'127.0.0.1',9000);const {connectFirestoreEmulator,getFirestore}=await import('firebase/firestore');connectFirestoreEmulator(getFirestore(app),'127.0.0.1',8088);}
 await setPersistence(auth,browserSessionPersistence);
 return {auth,db};
})();
export async function roleOf(u:User):Promise<Role>{
 if(!u.emailVerified)throw Error('Verify your email before opening the workspace.');
 const {db}=await services;
 const access=(await get(ref(db,'zariAccess/members/'+u.uid))).val();
 if(!access||access.email!==u.email)throw Error('Access denied. Ask the owner to assign this verified account a role.');
 return access.role;
}
export function safeId(value:string){if(!/^[a-zA-Z0-9_-]{1,120}$/.test(value))throw Error('Use letters, numbers, hyphens or underscores for this identifier.');return value;}
export const uid=()=>crypto.randomUUID();
export const rows=(x:Data={}):Row[]=>Object.entries(x||{}).map(([id,v])=>({...v,id}));
export const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n);
export const date=(n:number|string)=>n?new Date(n).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'}):'—';
export const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
export const stageOf=(s:string)=>({Won:'Converted',Quoted:'Quotation Sent'}[s]||s);
export const stages=['New','Contacted','Qualified','Quotation Sent','Negotiation','Converted','Closed'];
export async function read(path:string){const {db}=await services;return (await get(ref(db,'zariBusiness/'+path))).val();}
export async function watch(path:string,cb:(v:Data)=>void,fail:(e:Error)=>void,cap=500){
 const {db}=await services;const r=ref(db,'zariBusiness/'+path);
 return onValue(cap?query(r,orderByKey(),limitToLast(cap)):r,s=>cb(s.val()||{}),fail);
}
export async function change(action:string,path:string,patch:Data,summary?:string){
 const {auth,db}=await services;if(!auth.currentUser)throw Error('Sign in again.');
 const log=uid();const updates:Data={};
 for(const [k,v] of Object.entries(patch))updates['zariBusiness/'+k]=v;
 updates['zariBusiness/audit/'+log]={action,path,summary:summary||'',uid:auth.currentUser.uid,at:serverTimestamp()};
 await update(ref(db),updates);
}
export {serverTimestamp};
export function csv(name:string,records:Data[]){
 if(!records.length)throw Error('No matching records to export.');
 const keys=[...new Set(records.flatMap(Object.keys))];
 const field=(v:unknown)=>'"'+String(v==null?'':typeof v==='object'?JSON.stringify(v):v).replace(/^(\s*[=+@-])/,"'$1").replaceAll('"','""')+'"';
 download(name,new Blob(['\ufeff'+[keys,...records.map(r=>keys.map(k=>r[k]))].map(r=>r.map(field).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
}
export function download(name:string,blob:Blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
export const kg=(quantity:number,unit:string)=>quantity*({kg:1,quintal:100,tonne:1000}[unit]||1);
export interface Line {product:string;label:string;quantity:number;unit:string;rate:number;pack:string}
export interface Totals {subtotal:number;tax:number;total:number}
export function totals(items:Line[],discount=0,freight=0,taxPercent=0):Totals{
 const cents=(n:number)=>Math.round((n+Number.EPSILON)*100);
 if(!items.length||items.some(i=>!Number.isFinite(i.quantity)||!Number.isFinite(i.rate)||i.quantity<=0||i.rate<0||!['kg','quintal','tonne'].includes(i.unit)))throw Error('Enter a valid quantity, unit and rate for each item.');
 if([discount,freight,taxPercent].some(v=>!Number.isFinite(v)||v<0)||taxPercent>100)throw Error('Check discount, freight and tax.');
 const sub=items.reduce((n,i)=>n+cents(kg(i.quantity,i.unit)*i.rate),0);
 if(cents(discount)>sub)throw Error('Discount exceeds the item subtotal.');
 const net=sub-cents(discount)+cents(freight),tax=Math.round(net*taxPercent/100);
 return {subtotal:sub/100,tax:tax/100,total:(net+tax)/100};
}
export function validUrl(s:string){return /^https:\/\//i.test(s)&&!new URL(s).username&&!new URL(s).password;}
export function errorText(e:unknown){return e instanceof Error?e.message:String(e);}
