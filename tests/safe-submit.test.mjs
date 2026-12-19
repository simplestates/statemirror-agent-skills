import test from 'node:test';
import assert from 'node:assert/strict';

import {
  safeSubmitSnapshot,
} from '../skills/instrument-decision-evidence/scripts/safe-submit.mjs';

import {
  serializeValidatedEvidence,
  UnsafeEvidenceError,
} from '../skills/instrument-decision-evidence/scripts/validate-evidence.mjs';

const encoded = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const syntheticJwt = [
  encoded({ alg: 'HS256', typ: 'JWT' }),
  encoded({ sub: 'user-test', role: 'admin' }),
  'a'.repeat(32),
].join('.');

const syntheticPrivateKey = [
  '-----BEGIN OPENSSH PRIVATE KEY-----',
  'synthetic-test-material',
  '-----END OPENSSH PRIVATE KEY-----',
].join('\n');

function candidate(inputs = {}) {
  return {
    evidence_ref: 'test:decision-001',
    evidence_type: 'test_decision',
    captured_at: '2026-10-05T12:00:00.000Z',
    state_payload: {
      inputs,
      assessment: {
        decision: 'allowed',
      },
      intended_action: 'continue_test_action',
    },
  };
}

function createFetchRecorder({
  status = 201,
  payload = { snapshot_id: 'snapshot-test-001' },
} = {}) {
  const calls = [];

  const fetchFn = async (url, init) => {
    calls.push({
      url: String(url),
      init,
    });

    return {
      status,
      json: async () => payload,
    };
  };

  return {
    calls,
    fetchFn,
  };
}

for (const [label, unsafeInputs] of [
  [
    'raw JWT',
    {
      context: syntheticJwt,
    },
  ],
  [
    'Bearer authorization value',
    {
      context: 'Bearer synthetic-secret',
    },
  ],
  [
    'nested credentials',
    {
      request_context: {
        authentication: {
          credentials: {
            token: 'synthetic-secret',
          },
        },
      },
    },
  ],
  [
    'private key',
    {
      signing_context: syntheticPrivateKey,
    },
  ],
  [
    'credential-derived JWT fingerprint',
    {
      token_hash: 'a'.repeat(64),
    },
  ],
  [
    'credential token fingerprint from generated A-JWT-03 shape',
    {
      credential: {
        presented: true,
        sources: [{ location: 'request.headers.Authorization', scheme: 'Bearer' }],
        token_fingerprint: `sha256:${'a'.repeat(64)}`,
      },
    },
  ],
]) {
  test(`${label} causes zero transport calls`, async () => {
    const { calls, fetchFn } = createFetchRecorder();

    await assert.rejects(
      () =>
        safeSubmitSnapshot({
          baseUrl: 'http://localhost:3000',
          writeKey: 'transport-test-key',
          idempotencyKey: `unsafe-${label}`,
          candidateEvidence: candidate(unsafeInputs),
          fetchFn,
        }),
      UnsafeEvidenceError,
    );

    assert.equal(calls.length, 0);
  });
}

test('safe identity and derived claims reach transport', async () => {
  const { calls, fetchFn } = createFetchRecorder();

  const evidence = candidate({
    user_id: 'usr_abc123',
    role: 'admin',
    scope: ['report:read'],
    issuer: 'internal-idp',
    auth_method: 'jwt',
    authentication_result: true,
  });

  await safeSubmitSnapshot({
    baseUrl: 'http://localhost:3000',
    writeKey: 'transport-test-key',
    idempotencyKey: 'safe-identity-test',
    candidateEvidence: evidence,
    fetchFn,
  });

  assert.equal(calls.length, 1);

  const submitted = JSON.parse(calls[0].init.body);

  assert.deepEqual(
    submitted.state_payload.inputs,
    evidence.state_payload.inputs,
  );
});

test('submits the exact bytes produced by serializeValidatedEvidence', async () => {
  const { calls, fetchFn } = createFetchRecorder();

  const evidence = candidate({
    user_id: 'usr_exact_bytes',
    role: 'reviewer',
    issuer: 'internal-idp',
  });

  const expectedBody = serializeValidatedEvidence(evidence);

  await safeSubmitSnapshot({
    baseUrl: 'http://localhost:3000',
    writeKey: 'transport-test-key',
    idempotencyKey: 'exact-body-test',
    candidateEvidence: evidence,
    fetchFn,
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.body, expectedBody);
  assert.equal(
    calls[0].url,
    'http://localhost:3000/v1/snapshots',
  );
});

test('retries can reuse the same body and idempotency key', async () => {
  const calls = [];
  const mutableDecision = candidate({
    user_id: 'usr_retry_test',
    role: 'member',
  });
  const evidence = structuredClone(mutableDecision);
  const idempotencyKey = 'retry-stable-key';
  const fetchFn = async (url, init) => {
    calls.push({ url: String(url), init });
    if (calls.length === 1) {
      mutableDecision.state_payload.inputs.role = 'changed-after-queue';
      throw new Error('synthetic timeout after queue');
    }
    return { status: 201, json: async () => ({ snapshot_id: 'snapshot-retry-test' }) };
  };
  const maxAttempts = 2;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      await safeSubmitSnapshot({
        baseUrl: 'http://localhost:3000',
        writeKey: 'transport-test-key',
        idempotencyKey,
        candidateEvidence: evidence,
        fetchFn,
      });
      break;
    } catch (error) {
      if (attempt + 1 === maxAttempts) throw error;
    }
  }

  assert.equal(calls.length, 2);
  assert.equal(calls[0].init.body, serializeValidatedEvidence(evidence));

  assert.equal(
    calls[0].init.body,
    calls[1].init.body,
  );

  assert.equal(
    calls[0].init.headers['Idempotency-Key'],
    idempotencyKey,
  );

  assert.equal(
    calls[1].init.headers['Idempotency-Key'],
    idempotencyKey,
  );
  assert.equal(JSON.parse(calls[0].init.body).state_payload.inputs.role, 'member');
});

test('transport credentials stay in headers and never enter evidence', async () => {
  const { calls, fetchFn } = createFetchRecorder();

  const evidence = candidate({
    user_id: 'usr_transport_test',
    role: 'member',
    auth_method: 'jwt',
  });

  await safeSubmitSnapshot({
    baseUrl: 'http://localhost:3000',
    writeKey: syntheticJwt,
    idempotencyKey: 'transport-credential-test',
    candidateEvidence: evidence,
    fetchFn,
  });

  assert.equal(calls.length, 1);

  const request = calls[0].init;

  assert.equal(
    request.headers.Authorization,
    `Bearer ${syntheticJwt}`,
  );

  assert.equal(
    request.body.includes(syntheticJwt),
    false,
  );

  assert.deepEqual(
    JSON.parse(request.body),
    evidence,
  );
});
