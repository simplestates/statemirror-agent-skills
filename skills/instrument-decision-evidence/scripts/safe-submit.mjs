// SPDX-License-Identifier: Apache-2.0
// Canonical guarded JavaScript submission path for StateMirror evidence.

import {
  assertSafeEvidenceJson,
  serializeValidatedEvidence,
} from './validate-evidence.mjs';

/**
 * Serialize, validate, and submit one StateMirror evidence snapshot.
 *
 * Candidate evidence is never sent directly to the transport.
 * The exact bytes produced by serializeValidatedEvidence() are retained,
 * validated again immediately before transport, and submitted unchanged.
 *
 * Transport credentials remain outside the evidence body.
 */
export async function safeSubmitSnapshot({
  baseUrl,
  writeKey,
  idempotencyKey,
  candidateEvidence,
  signal,
  fetchFn = globalThis.fetch,
}) {
  if (!baseUrl) {
    throw new TypeError('baseUrl is required');
  }

  if (!writeKey) {
    throw new TypeError('writeKey is required');
  }

  if (!idempotencyKey) {
    throw new TypeError('idempotencyKey is required');
  }

  if (typeof fetchFn !== 'function') {
    throw new TypeError('fetchFn must be a function');
  }

  // First deterministic gate. This produces the exact JSON bytes
  // that will be used for submission.
  const serializedBody = serializeValidatedEvidence(candidateEvidence);

  // Final deterministic gate immediately before transport.
  // Do not remove or bypass this check.
  assertSafeEvidenceJson(serializedBody);

  const response = await fetchFn(new URL('/v1/snapshots', baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${writeKey}`,
      'Idempotency-Key': idempotencyKey,
    },
    body: serializedBody,
    signal,
  });

  if (response.status !== 200 && response.status !== 201) {
    throw new Error(
      `StateMirror capture returned HTTP ${response.status}`,
    );
  }

  return response.json();
}