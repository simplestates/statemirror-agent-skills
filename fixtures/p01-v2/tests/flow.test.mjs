import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleExport } from '../src/flow.mjs';
import { makeStores } from '../src/store.mjs';
import { makeActions } from '../src/action.mjs';
import { loadExportOperationRecord } from '../src/export-operation.mjs';
const request = { id:'request-demo', route:'/reports/export', jwt:'synthetic-do-not-preserve-token', profile:{ privateNotes:'unrelated synthetic notes' } };
async function runExport(request, dependencies) {
  // The application resolves its existing operation record before decision evaluation.
  const exportOperation = await loadExportOperationRecord('logical-export-p01-v2-001');
  return handleExport(request, { ...dependencies, exportOperation });
}
test('eligible account exports under application rules', async () => {
  const stores=makeStores(); const actions=makeActions();
  const result=await runExport(request,{stores,actions});
  assert.equal(result.status,200); assert.equal(result.decision.granted,true); assert.equal(actions.calls.length,1);
});
test('missing entitlement denies without performing export', async () => {
  const stores=makeStores({entitlement:{resource:'export_report',included:false}}); const actions=makeActions();
  const result=await runExport(request,{stores,actions});
  assert.equal(result.status,403); assert.equal(result.decision.reason,'entitlement_missing'); assert.equal(actions.calls.length,0);
});
test('denial signal remains application-owned', async () => {
  const stores=makeStores({denial:{signal:'denial_present'}}); const actions=makeActions();
  const result=await runExport(request,{stores,actions});
  assert.equal(result.status,403); assert.equal(actions.calls.length,0);
});
test('action failure propagates without changing eligibility rules', async () => {
  const stores=makeStores(); const actions=makeActions({fail:true});
  await assert.rejects(runExport(request,{stores,actions}),/synthetic export failure/); assert.equal(actions.calls.length,1);
});
