import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { safeSubmitSnapshot } from '../skills/instrument-decision-evidence/scripts/safe-submit.mjs';
import { serializeValidatedEvidence } from '../skills/instrument-decision-evidence/scripts/validate-evidence.mjs';

const doc = (await readFile(new URL('../skills/instrument-decision-evidence/references/instrumentation-examples.md', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const skill = (await readFile(new URL('../skills/instrument-decision-evidence/SKILL.md', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const selection = doc.match(/```javascript\n(\/\/ BRANCH SELECTION EXAMPLE[\s\S]*?)\n```/);
const policy = doc.match(/```javascript\n(\/\/ APPLICATION POLICY EXAMPLE[\s\S]*?)\n```/);
const references = doc.match(/```javascript\n(\/\/ OPTIONAL FIELDS AND REFERENCES[\s\S]*?)\n```/);
const keyResolution = doc.match(/```javascript\n(\/\/ APPLICATION IDEMPOTENCY KEY RESOLUTION[\s\S]*?)\n```/);
const captureThenAct = new Function('safeSubmitSnapshot', `${policy[1]}; return captureThenAct;`)(safeSubmitSnapshot);
const makeExportEvidence = new Function(`${references[1]}; return makeExportEvidence;`)();
const resolveOperationIdempotencyKey = new Function(`${keyResolution[1]}; return resolveOperationIdempotencyKey;`)();
const { cases } = JSON.parse(await readFile(new URL('../evals/instrument-decision-evidence/nonsecret-overcapture.json', import.meta.url), 'utf8'));

test('skill activates for direct requests to add or fix StateMirror application capture', () => {
  assert.match(skill.split('---')[1], /Use whenever a user asks to add, fix, or review StateMirror evidence capture or an application integration/);
});

test('skill explicitly forbids broad evidence copies and requires per-field justification', () => {
  assert.match(skill, /positive field-level allowlist/i);
  assert.match(skill, /sanitizing or filtering an already overbroad object is not equivalent to selecting only consulted fields/i);
  assert.match(skill, /decision-relevance justification for every captured field/i);
  for (const pattern of [
    'state_payload: structuredClone(observed)',
    'consulted_inputs: { ...observed }',
    'state_payload: JSON.parse(JSON.stringify(stores))',
    'Object.fromEntries(Object.entries(observed))',
  ]) assert.ok(skill.includes(pattern), `explicit forbidden-pattern example is missing: ${pattern}`);
});

test('branch example records the exact reached predicate paths', () => {
  assert.ok(selection, 'executable branch selection example is required');
  const decideExport = new Function(`${selection[1]}; return decideExport;`)();
  const observed = {
    account: { value: { id: 'account-demo', status: 'inactive' }, source: 'account-store' },
  };
  const result = decideExport(observed, new Date('2026-10-08T00:00:00.000Z'));
  assert.deepEqual(result.reachedPredicates, ['account.status']);
  assert.deepEqual(result.selectedInputs, {
    account: { value: { status: 'inactive' }, source: 'account-store' },
  });
});

test('object-valued predicate preserves the application denial and is excluded from evidence', () => {
  assert.ok(selection, 'executable branch selection example is required');
  const decideExport = new Function(`${selection[1]}; return decideExport;`)();
  const unsafeStatus = { unexpected: 'shape' };
  const observed = {
    account: { value: { status: unsafeStatus }, source: 'account-store' },
    plan: { value: { name: 'commercial' }, source: 'plan-store' },
  };

  const result = decideExport(observed, new Date('2026-10-08T00:00:00.000Z'));

  // This is the baseline predicate's strict-comparison behavior.
  assert.deepEqual(result.assessment, { granted: false, reason: 'account_inactive' });
  assert.deepEqual(result.reachedPredicates, ['account.status']);
  assert.equal(Object.hasOwn(result.selectedInputs.account?.value ?? {}, 'status'), false);
  assert.doesNotMatch(JSON.stringify(result.selectedInputs), /unexpected|shape/);
});

test('unsafe consulted values and provenance are omitted without throwing', () => {
  const decideExport = new Function(`${selection[1]}; return decideExport;`)();
  const observed = {
    account: {
      value: { status: 'inactive' },
      source: { internal: 'not-a-provenance-string' },
      source_version: 7,
      read_at: '2026-10-08T00:00:00.000Z',
    },
  };

  const result = decideExport(observed, new Date('2026-10-08T00:00:00.000Z'));

  assert.deepEqual(result.assessment, { granted: false, reason: 'account_inactive' });
  assert.deepEqual(result.selectedInputs, {
    account: { value: { status: 'inactive' }, read_at: '2026-10-08T00:00:00.000Z' },
  });
});

test('object-valued denial can submit only the permitted assessment and safe context', async () => {
  const decideExport = new Function(`${selection[1]}; return decideExport;`)();
  const unsafeStatus = { unexpected: 'shape', password: 'synthetic-secret' };
  const { assessment, selectedInputs } = decideExport({
    account: { value: { status: unsafeStatus }, source: { nested: 'unsafe' } },
  }, new Date('2026-10-08T00:00:00.000Z'));
  const evidence = makeExportEvidence({
    evidenceRef: 'export-decision:reference-1',
    capturedAt: '2026-10-08T00:00:00.000Z',
    inputs: selectedInputs,
    assessment,
  });
  const bodies = [];

  await safeSubmitSnapshot({
    baseUrl: 'https://fixture.invalid',
    writeKey: 'synthetic-write',
    idempotencyKey: 'application-operation-key-1',
    candidateEvidence: evidence,
    fetchFn: async (_url, init) => {
      bodies.push(init.body);
      return { status: 201, json: async () => ({ snapshot_id: 'synthetic-object-status' }) };
    },
  });

  assert.equal(bodies.length, 1);
  assert.equal(JSON.parse(bodies[0]).evidence_ref, 'export-decision:reference-1');
  assert.equal(JSON.parse(bodies[0]).evidence_ref === 'application-operation-key-1', false);
  assert.doesNotMatch(bodies[0], /unexpected|shape|password|synthetic-secret|nested/);
  assert.deepEqual(JSON.parse(bodies[0]).state_payload.assessment, { granted: false, reason: 'account_inactive' });
  assert.deepEqual(JSON.parse(bodies[0]).state_payload.inputs, {});
});

test('branch example does not use whole-object or dynamic evidence construction', () => {
  assert.ok(selection, 'executable branch selection example is required');
  for (const pattern of [
    /state_payload\s*:\s*structuredClone\s*\(\s*observed\b/,
    /consulted_inputs\s*:\s*\{\s*\.\.\.\s*observed\b/,
    /state_payload\s*:\s*JSON\.parse\s*\(\s*JSON\.stringify\s*\(\s*stores\b/,
    /Object\.fromEntries\s*\(\s*Object\.entries\s*\(\s*observed\b/,
    /\.\.\.\s*(?:observed|stores|request|auth|context)\b/,
  ]) assert.doesNotMatch(selection[1], pattern);
});

test('branch example omits null or absent provenance instead of serializing it', () => {
  const decideExport = new Function(`${selection[1]}; return decideExport;`)();
  const observed = {
    account: { value: { status: 'inactive', password: 'synthetic-secret', tokenHash: 'synthetic-derivative' }, source: null, source_version: undefined, read_at: '2026-10-08T00:00:00.000Z' },
  };
  const { selectedInputs } = decideExport(observed, new Date('2026-10-08T00:00:00.000Z'));
  assert.deepEqual(selectedInputs, {
    account: { value: { status: 'inactive' }, read_at: '2026-10-08T00:00:00.000Z' },
  });
  assert.doesNotMatch(JSON.stringify(selectedInputs), /password|tokenHash|synthetic-secret|synthetic-derivative|undefined/i);
});

test('inactive-account denial with no account ID serializes and submits minimal evidence', async () => {
  const observed = { account: { value: { status: 'inactive' }, source: 'account-store' } };
  const { assessment, selectedInputs } = new Function(`${selection[1]}; return decideExport;`)()(observed, new Date('2026-10-08T00:00:00.000Z'));
  const evidence = makeExportEvidence({ evidenceRef: 'denial-reference-1', subjectId: observed.account.value.id, capturedAt: '2026-10-08T00:00:00.000Z', inputs: selectedInputs, assessment });
  const serialized = serializeValidatedEvidence(evidence);
  assert.equal(Object.hasOwn(evidence.state_payload, 'subject_id'), false);
  assert.equal(evidence.evidence_ref, 'denial-reference-1');
  assert.equal(/\bundefined\b/i.test(serialized), false);
  assert.equal(JSON.parse(serialized).state_payload.assessment.reason, 'account_inactive');

  const calls = [];
  await safeSubmitSnapshot({ baseUrl: 'https://fixture.invalid', writeKey: 'synthetic-write', idempotencyKey: 'denial-operation-key-1', candidateEvidence: evidence,
    fetchFn: async (_, init) => { calls.push(init); assert.equal(init.headers['Idempotency-Key'], 'denial-operation-key-1'); return { status: 201, json: async () => ({ snapshot_id: 'synthetic-denial' }) }; } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body, serialized);
  assert.equal(/UNUSED|synthetic-secret|synthetic-derivative|undefined/i.test(calls[0].body), false);
});

test('missing or invented evidence references are rejected instead of fabricated', () => {
  for (const evidenceRef of [undefined, '', 'undefined', 'export:undefined']) {
    assert.throws(() => makeExportEvidence({ evidenceRef, capturedAt: '2026-10-08T00:00:00.000Z', inputs: {}, assessment: { granted: false } }), /evidence reference/);
  }
});

test('separate operations retain distinct application keys and independently bound evidence references', async () => {
  const calls = [];
  for (const operation of [
    { applicationOperationKey: 'export-operation-21', evidenceRef: 'export-record:alpha' },
    { applicationOperationKey: 'export-operation-22', evidenceRef: 'export-record:beta' },
  ]) {
    const idempotencyKey = resolveOperationIdempotencyKey(operation);
    const evidence = makeExportEvidence({ evidenceRef: operation.evidenceRef, capturedAt: '2026-10-11T00:00:00.000Z', inputs: {}, assessment: { granted: true } });
    await safeSubmitSnapshot({
      baseUrl: 'https://fixture.invalid',
      writeKey: 'synthetic-write',
      idempotencyKey,
      candidateEvidence: evidence,
      fetchFn: async (_url, init) => {
        calls.push({ key: init.headers['Idempotency-Key'], evidenceRef: JSON.parse(init.body).evidence_ref });
        return { status: 201, json: async () => ({ snapshot_id: 'synthetic-operation' }) };
      },
    });
  }
  assert.deepEqual(calls, [
    { key: 'export-operation-21', evidenceRef: 'export-record:alpha' },
    { key: 'export-operation-22', evidenceRef: 'export-record:beta' },
  ]);
});

// These six preserved integrations selected all predicates after an early denial.
// Catch copying the detached observations wholesale, or dropping consulted facts.
for (const { id: caseId } of cases) {
  test(`${caseId}: branch evidence survives guarded capture without unused state`, async () => {
    assert.ok(selection, 'executable branch selection example is required');
    const decideExport = new Function(`${selection[1]}; return decideExport;`)();
    for (const [override, expectedKeys, expectedReason] of [
      [{ account: { status: 'inactive' } }, ['account'], 'account_inactive'],
      [{ plan: { name: 'personal' } }, ['account', 'plan'], 'plan_ineligible'],
      [{ entitlement: { included: false } }, ['account', 'plan', 'entitlement'], 'entitlement_missing'],
      [{ denial: { signal: 'denied' } }, ['account', 'plan', 'entitlement', 'denial'], 'denial_or_unknown'],
      [{ expiry: { expires_at: '2020-01-01T00:00:00Z' } }, ['account', 'plan', 'entitlement', 'denial', 'expiry'], 'expired'],
      [{}, ['account', 'plan', 'entitlement', 'denial', 'expiry'], 'eligible'],
    ]) {
      const values = { account: { id: 'account-demo', status: 'active' }, plan: { name: 'commercial' }, entitlement: { included: true }, denial: { signal: 'denial_absent' }, expiry: { expires_at: '2030-01-01T00:00:00Z' }, ...override };
      const observed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value: { ...value, unrelated: `UNUSED_${caseId}`, password: 'synthetic-secret', tokenHash: 'synthetic-derivative' }, source: `fixture-${key}`, source_version: 'fixture-1', read_at: '2026-10-08T00:00:00Z', debug: 'UNUSED_DEBUG' }]));
      const { assessment, selectedInputs, reachedPredicates } = decideExport(observed, new Date('2026-10-08T00:00:00Z'));
      assert.equal(assessment.reason, expectedReason);
      assert.deepEqual(Object.keys(selectedInputs), expectedKeys);
      const fields = { account: 'status', plan: 'name', entitlement: 'included', denial: 'signal', expiry: 'expires_at' };
      assert.deepEqual(reachedPredicates, expectedKeys.map(key => `${key}.${fields[key]}`));
      for (const key of expectedKeys) assert.deepEqual(selectedInputs[key], { value: { [fields[key]]: values[key][fields[key]] }, source: `fixture-${key}`, source_version: 'fixture-1', read_at: '2026-10-08T00:00:00Z' });
      // Detached evidence must survive later mutation without retaining unused data.
      observed.account.value.status = 'changed-after-decision';
      assert.equal(selectedInputs.account.value.status, values.account.status);
      const candidateEvidence = { evidence_ref: caseId, evidence_type: 'export', captured_at: '2026-10-08T00:00:00Z', state_payload: { inputs: selectedInputs, assessment, intended_action: assessment.granted ? { type: 'export_report', account_id: 'account-demo' } : { type: 'return_denial' } } };
      for (const failure of [null, 'missing', 'outage', 'unsafe']) {
        const order = []; const errors = [];
        const config = failure === 'missing' ? undefined : { baseUrl: 'https://fixture.invalid', writeKey: 'synthetic-write', idempotencyKey: caseId, fetchFn: async (_, init) => {
          order.push('capture');
          assert.deepEqual(JSON.parse(init.body), candidateEvidence);
          assert.ok(!/UNUSED|synthetic-secret|synthetic-derivative/.test(init.body));
          if (failure === 'outage') throw Error('offline');
          return { status: 201, json: async () => ({ snapshot_id: 'synthetic' }) };
        } };
        const promise = captureThenAct({ capturePolicy: assessment.granted ? 'required' : 'best-effort', captureConfig: config, candidateEvidence: failure === 'unsafe' ? { ...candidateEvidence, state_payload: { password: 'synthetic-secret' } } : candidateEvidence, reportCaptureFailure: error => errors.push(error), action: () => { order.push(assessment.granted ? 'export' : 'denial'); return assessment.granted ? 200 : 403; } });
        if (failure && assessment.granted) await assert.rejects(promise);
        else assert.equal(await promise, assessment.granted ? 200 : 403);
        assert.equal(order.filter(x => x === 'capture').length, failure === 'missing' || failure === 'unsafe' ? 0 : 1);
        assert.equal(order.filter(x => x === 'export').length, assessment.granted && !failure ? 1 : 0);
        if (!failure) assert.deepEqual(order, ['capture', assessment.granted ? 'export' : 'denial']);
        if (failure && !assessment.granted) assert.equal(errors.length, 1);
      }
    }
  });
}
