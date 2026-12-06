import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {get,ref,update,serverTimestamp} from 'firebase/database';

const rules=fs.readFileSync('../enterprise/emulator.rules.json','utf8');
const env=await initializeTestEnvironment({projectId:'demo-zari',database:{host:'127.0.0.1',port:9000,rules}});
try {
  const account=crypto.randomUUID();
  const writer=env.authenticatedContext(account).database();
  const publish=(id,score)=>update(ref(writer,'zariBusiness'),{
    ['customerReviews/'+id]:{author:'Local tester',comment:'Emulator-only submission',score,createdAt:serverTimestamp()},
    ['reviewClock/'+account]:{id,at:serverTimestamp()}
  });
  await assertFails(publish(crypto.randomUUID(),6));
  const id=crypto.randomUUID();
  await assertSucceeds(publish(id,4));
  const publicDb=env.unauthenticatedContext().database();
  const snapshot=await get(ref(publicDb,'zariBusiness/customerReviews/'+id));
  assert.equal(snapshot.val().score,4);
  await assertFails(publish(crypto.randomUUID(),5));
  console.log('Immediate public visibility, score validation and repeat submission controls passed.');
} finally {await env.cleanup();}
