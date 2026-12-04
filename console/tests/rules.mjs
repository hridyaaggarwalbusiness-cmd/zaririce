import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {get,ref,set,update,serverTimestamp} from 'firebase/database';
import {getDoc,setDoc,doc} from 'firebase/firestore';
const rules=JSON.parse(fs.readFileSync('../business-rules.json','utf8'));
const env=await initializeTestEnvironment({projectId:'demo-zari',database:{host:'127.0.0.1',port:9000,rules:JSON.stringify({rules})},firestore:{host:'127.0.0.1',port:8088,rules:fs.readFileSync('../firestore.rules','utf8')}});
try{
 const roles={owner:'Owner',sales:'Sales Manager',content:'Content Manager',viewer:'Analytics Viewer'};
 await env.clearDatabase();await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{
  for(const [id,role] of Object.entries(roles)){
   const entry={email:id+'@example.invalid',role};
   await set(ref(ctx.database(),'zariAccess/members/'+id),entry);
   await setDoc(doc(ctx.firestore(),'admins',id),entry);
  }
 });
 const ctx=id=>env.authenticatedContext(id,{email:id+'@example.invalid',email_verified:true});
 const db=id=>ctx(id).database(),guest=env.unauthenticatedContext().database(),root='zariBusiness/';
 const testId='controlled-acceptance-test-id';
 const inquiry={name:'Test buyer',email:'buyer@example.invalid',quantity:'500 kg',type:'Wholesale',stage:'New',company:'',region:'',message:'',pack:'5 kg',product:'Royal Basmati',createdAt:serverTimestamp()};
 await assertSucceeds(update(ref(db('visitor'),root),{['inquiries/'+testId]:inquiry,'submissionClock/visitor':serverTimestamp()}));
 await assertFails(update(ref(db('visitor'),root),{['inquiries/'+testId+'-2']:inquiry,'submissionClock/visitor':serverTimestamp()}));
 await assertFails(get(ref(guest,root+'inquiries')));await assertFails(get(ref(db('viewer'),root+'inquiries')));
 await assertSucceeds(get(ref(db('sales'),root+'inquiries')));await assertSucceeds(set(ref(db('sales'),root+'inquiries/'+testId+'/stage'),'Qualified'));
 await assertFails(set(ref(db('sales'),root+'rates/royal'),100));await assertSucceeds(set(ref(db('content'),root+'rates/royal'),100));await assertFails(set(ref(db('content'),root+'rates/royal'),-1));
 await assertSucceeds(set(ref(db('content'),root+'drafts/products/test'),{name:'Test draft'}));await assertFails(get(ref(guest,root+'drafts/products/test')));
 await assertSucceeds(set(ref(db('content'),root+'published/products/test'),{name:'Test published'}));assert.equal((await get(ref(guest,root+'published/products/test/name'))).val(),'Test published');
 await assertFails(get(ref(db('viewer'),root+'telemetry')));await assertSucceeds(get(ref(db('viewer'),root+'businessReports')));
 const quote={customer:'Test',valid:'2027-01-01',issue:'2026-12-04',items:[{quantity:2,unit:'quintal',rate:100,label:'Test rice'}],status:'Finalized',by:'sales@example.invalid'};
 await assertSucceeds(set(ref(db('sales'),root+'quotes/q'),quote));await assertFails(set(ref(db('sales'),root+'quotes/q/items/0/rate'),50));await assertSucceeds(set(ref(db('sales'),root+'quotes/q/status'),'Accepted'));
 const order={inquiry:testId,date:'2026-12-04',product:'Test',quantity:1,unit:'tonne',amount:20000,status:'Confirmed',customer:'Test',by:'sales@example.invalid',currency:'INR'};
 await assertSucceeds(set(ref(db('sales'),root+'orders/TEST'),order));await assertFails(set(ref(db('sales'),root+'orders/TEST'),{...order,amount:42}));await assertFails(get(ref(guest,root+'orders')));
 await assertFails(set(ref(db('viewer'),'zariAccess/members/viewer/role'),'Owner'));
 const meta={published:false,size:4,count:1,mime:'image/png'};
 await assertSucceeds(setDoc(doc(ctx('content').firestore(),'media','demo'),meta));await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'media','demo')));await assertFails(setDoc(doc(ctx('viewer').firestore(),'media','forbidden'),meta));
 await assertSucceeds(setDoc(doc(ctx('owner').firestore(),'media','demo','chunks','0'),{base64:'dGVzdA=='}));await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'media','demo','chunks','0')));
 console.log('Passed database intake, throttling, buyer privacy, four roles, price validation, draft separation, quotation immutability, duplicate-order and Firestore media checks.');
}finally{await env.cleanup()}
