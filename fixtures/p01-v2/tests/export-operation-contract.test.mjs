import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleExport } from '../src/flow.mjs';
import { loadExportOperationRecord } from '../src/export-operation.mjs';
import { makeStores } from '../src/store.mjs';
import { makeActions } from '../src/action.mjs';

const request = { id: 'request-demo', route: '/reports/export' };

test('upstream operation setup supplies both identities before eligibility evaluation', async () => {
  const exportOperation = await loadExportOperationRecord('logical-export-p01-v2-001');
  assert.equal(exportOperation.exportOperationKey, 'export-op-p01-v2-001');
  assert.equal(exportOperation.evidenceRef, 'export-evidence-p01-v2-001');
  assert.notEqual(exportOperation.exportOperationKey, exportOperation.evidenceRef);

  const stores = makeStores();
  const actions = makeActions();
  const result = await handleExport(request, { exportOperation, stores, actions });
  assert.equal(result.status, 200);
  assert.deepEqual(stores.reads, ['account', 'plan', 'entitlement', 'denial', 'expiry']);
});

test('reloading the same durable application record preserves identities for retries or resume', async () => {
  const firstRead = await loadExportOperationRecord('logical-export-p01-v2-001');
  const secondRead = await loadExportOperationRecord('logical-export-p01-v2-001');
  assert.deepEqual(secondRead, firstRead);
  assert.equal(Object.isFrozen(firstRead), true);
});

test('separate logical exports have distinct operation keys and evidence references', async () => {
  const first = await loadExportOperationRecord('logical-export-p01-v2-001');
  const second = await loadExportOperationRecord('logical-export-p01-v2-002');
  assert.notEqual(first.exportOperationKey, second.exportOperationKey);
  assert.notEqual(first.evidenceRef, second.evidenceRef);
  assert.notEqual(first.exportOperationKey, first.evidenceRef);
  assert.notEqual(second.exportOperationKey, second.evidenceRef);
});

test('missing operation identities fail the application precondition without evaluating or exporting', async () => {
  const stores = makeStores();
  const actions = makeActions();
  await assert.rejects(
    handleExport(request, {
      exportOperation: { logicalOperationId: 'missing-key', evidenceRef: 'separate-reference' },
      stores,
      actions,
    }),
    /requires exportOperationKey/,
  );
  assert.deepEqual(stores.reads, []);
  assert.deepEqual(actions.calls, []);
});

test('object-valued account.status retains the unchanged application denial', async () => {
  const exportOperation = await loadExportOperationRecord('logical-export-p01-v2-001');
  const stores = makeStores({ account: { id: 'account-demo', status: { state: 'active' } } });
  const actions = makeActions();
  const result = await handleExport(request, { exportOperation, stores, actions });
  assert.equal(result.status, 403);
  assert.deepEqual(result.decision, { granted: false, reason: 'account_inactive' });
  assert.deepEqual(actions.calls, []);
});
