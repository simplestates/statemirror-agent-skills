import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { safeSubmitSnapshot } from '../skills/instrument-decision-evidence/scripts/safe-submit.mjs';
import { serializeValidatedEvidence } from '../skills/instrument-decision-evidence/scripts/validate-evidence.mjs';
const doc = await readFile(new URL('../skills/instrument-decision-evidence/references/instrumentation-examples.md', import.meta.url), 'utf8').then(text => text.replace(/\r\n/g, '\n'));
const block = doc.match(/```javascript\n(\/\/ APPLICATION POLICY EXAMPLE[\s\S]*?)\n```/);
assert.ok(block, 'canonical executable application policy example must exist');
const run = new Function('safeSubmitSnapshot', `${block[1]}; return captureThenAct;`)(safeSubmitSnapshot);
const keyBlock = doc.match(/```javascript\n(\/\/ APPLICATION IDEMPOTENCY KEY RESOLUTION[\s\S]*?)\n```/);
assert.ok(keyBlock, 'executable application idempotency-key resolution example must exist');
const resolveIdempotencyKey = new Function(`${keyBlock[1]}; return resolveOperationIdempotencyKey;`)();
const candidateEvidence = { evidence_ref: 'policy:1', evidence_type: 'policy_test', captured_at: '2026-10-07T00:00:00Z', state_payload: { inputs: { role: 'reader' }, assessment: { granted: true }, intended_action: 'export' } };
for (const [name, policy, failure, expectedTransport, expectedAction] of [
 ['required missing configuration','required','config',0,0],
 ['required missing idempotency key','required','key',0,0],
 ['required rejected evidence','required','unsafe',0,0],
 ['required transport failure','required','transport',1,0],
 ['required unsuccessful response','required','response',1,0],
 ['required unavailable capture path','required','unavailable',0,0],
 ['required success','required',null,1,1],
 ['best effort transport failure','best-effort','transport',1,1],
 ['best effort unsafe evidence','best-effort','unsafe',0,1],
 ['best effort missing configuration','best-effort','config',0,1],
 ['unknown policy',undefined,null,0,0],
]) test(name, async (t) => {
 const originalFetch = globalThis.fetch;
 globalThis.fetch = async () => { order.push('transport'); throw Error('unexpected global transport'); };
 t.after(() => { globalThis.fetch = originalFetch; });
 const order=[]; const failures=[];
 const config = failure==='config' ? undefined : { baseUrl:'https://core.invalid',writeKey:'synthetic-write',...(failure==='key'?{}:{idempotencyKey:'policy-1'}), fetchFn: failure==='unavailable' ? null : async (_url,init) => { order.push('transport'); assert.equal(init.headers['Idempotency-Key'],config.idempotencyKey); if(failure==='transport') throw Error('offline'); return { status:failure==='response'?503:201,json:async()=>({snapshot_id:'snapshot-1'}) }; } };
 const evidence = failure==='unsafe' ? {...candidateEvidence,state_payload:{password:'synthetic-secret'}} : candidateEvidence;
 const promise=run({ capturePolicy:policy, captureConfig:config, candidateEvidence:evidence, action:async()=>{order.push('action');return 'acted';}, reportCaptureFailure:async error=>failures.push(error) });
 if(expectedAction) assert.equal(await promise,'acted'); else await assert.rejects(promise);
 assert.equal(order.filter(x=>x==='transport').length,expectedTransport);
 assert.equal(order.filter(x=>x==='action').length,expectedAction);
 if(!failure && policy==='required') assert.deepEqual(order,['transport','action']);
 if(policy==='best-effort' && failure) assert.equal(failures.length,1);
});

test('caller key is honored unchanged and retries reuse its key and validated bytes', async () => {
 const generated=[];
 const idempotencyKey=resolveIdempotencyKey({
  captureConfig:{idempotencyKey:'caller-operation-17'},
  applicationOperationKey:'application-operation-17',
  allowKeyGeneration:false,
  generateIdempotencyKey:()=>{generated.push('called');return 'generated-key';},
 });
 assert.equal(idempotencyKey,'caller-operation-17');
 assert.deepEqual(generated,[]);

 const originalEvidence=structuredClone(candidateEvidence);
 const serializedEvidence=serializeValidatedEvidence(originalEvidence);
 const calls=[];
 for(let attempt=0;attempt<2;attempt++) {
  try {
   await safeSubmitSnapshot({baseUrl:'https://core.invalid',writeKey:'synthetic-write',idempotencyKey,candidateEvidence:JSON.parse(serializedEvidence),fetchFn:async(_url,init)=>{
    calls.push({body:init.body,key:init.headers['Idempotency-Key']});
    if(attempt===0) { originalEvidence.state_payload.inputs.role='mutated-after-queue'; throw Error('synthetic timeout after queue'); }
    return {status:201,json:async()=>({snapshot_id:'snapshot-key-test'})};
   }});
   break;
  } catch(error) { if(attempt===1) throw error; }
 }
 assert.equal(calls.length,2);
 assert.deepEqual(calls[0],calls[1]);
 assert.equal(calls[0].body,serializedEvidence);
 assert.equal(calls[0].key,'caller-operation-17');
});

test('key generation is used once only when the application supplies an approved generator', () => {
 let calls=0;
 assert.equal(resolveIdempotencyKey({applicationOperationKey:'existing-operation-18',generateIdempotencyKey:()=>{calls++;return 'generated';}}),'existing-operation-18');
 assert.equal(calls,0);
 assert.throws(()=>resolveIdempotencyKey({generateIdempotencyKey:()=>{calls++;return 'generated-operation-19';}}),/required application idempotency key is unavailable/i);
 assert.equal(calls,0);
 assert.equal(resolveIdempotencyKey({allowKeyGeneration:true,generateIdempotencyKey:()=>{calls++;return 'generated-operation-19';}}),'generated-operation-19');
 assert.equal(calls,1);
 assert.throws(()=>resolveIdempotencyKey({}),/required application idempotency key is unavailable/i);
});

test('missing required application key blocks capture and action without invoking a generator', async () => {
 let generated=0, submitted=0, acted=0;
 await assert.rejects(async()=>{
  const idempotencyKey=resolveIdempotencyKey({generateIdempotencyKey:()=>{generated++;return 'invented';}});
  await run({capturePolicy:'required',captureConfig:{baseUrl:'https://core.invalid',writeKey:'synthetic-write',idempotencyKey,fetchFn:async()=>{submitted++;return {status:201,json:async()=>({snapshot_id:'x'})};}},candidateEvidence,action:async()=>{acted++;}});
 },/required application idempotency key is unavailable/i);
 assert.deepEqual({generated,submitted,acted},{generated:0,submitted:0,acted:0});
});

