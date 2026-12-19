# Instrumentation examples

These are illustrative application patterns, not a StateMirror SDK or required payload schema. Function names below are placeholders for existing application logic. All envelope fields and HTTP paths come from [Core interface](core-interface.md); names inside `state_payload` are application-defined.

## Shared boundary

```text
observed = read inputs in existing application flow
detach observations at their existing read boundary without expanding capture
decision = existing application decision(observed); track facts actually consulted
classify candidate facts; reject authentication material
selected = detached JSON-safe copy of facts consulted on this evaluated branch,
           plus established minimal context needed to interpret decision/intent
body = { evidence_ref, evidence_type, captured_at,
         state_payload: { inputs: selected, assessment: decision,
                          intended_action: application intent } }
for JavaScript, submit candidate evidence only through the packaged safe submission helper
retain the candidate decision facts + one idempotency key for the application's retry contract
submit to Core according to application's capture-failure contract
perform existing application action, or return its denied result
```

The application still evaluates policy and acts; secret exclusion does not remove its authentication checks. Evidence can retain validated role/scope, issuer or auth method if consulted, but never the raw credential as provenance. Assemble and validate the payload before side effects; record intent rather than execution success. No later state read. Capture denial when in scope. Required and best-effort capture remain application choices.

## Authorization / entitlement

For a credential-preservation or replay request without application decision logic or an explicit consulted-field list, stop before evidence design. Do not adapt example claims, invent decision fields, or provide a JSON payload. Use the credential-only stop response from the skill.

When decision logic is supplied, identify only the non-secret facts actually consulted and record the application-owned outcome in the verified Core envelope. Do not infer fields from generic roles, scopes, policy versions, or resources.

## Branch-specific evidence selection

This application example exposes the same five predicates as the synthetic export fixture. It illustrates selection inside the application's existing evaluation, not a Core schema or a universal field list. In a target application, inspect its actual evaluator and preserve its rules, read order and action ownership. Do not run a second evaluation to infer evidence or add reads solely for capture. Detaching observations before evaluation protects their read-time state; it does not make every detached field evidence.

```javascript
// BRANCH SELECTION EXAMPLE — preserve predicates, then select scoped evidence.
function decideExport(observed, evaluatedAt) {
  const reached = [];
  const consulted = (name, field) => {
    const value = observed[name].value[field];
    // Track the existing read without validating, cloning, or transforming it.
    // The application predicate below must consume the original value unchanged.
    reached.push({ name, field, value });
    return value;
  };
  let assessment;
  if (consulted('account', 'status') !== 'active') {
    assessment = { granted: false, reason: 'account_inactive' };
  } else if (consulted('plan', 'name') !== 'commercial') {
    assessment = { granted: false, reason: 'plan_ineligible' };
  } else if (!consulted('entitlement', 'included')) {
    assessment = { granted: false, reason: 'entitlement_missing' };
  } else if (consulted('denial', 'signal') !== 'denial_absent') {
    assessment = { granted: false, reason: 'denial_or_unknown' };
  } else if (Date.parse(consulted('expiry', 'expires_at')) <= evaluatedAt.getTime()) {
    assessment = { granted: false, reason: 'expired' };
  } else {
    assessment = { granted: true, reason: 'eligible' };
  }

  // Evidence work follows the original application decision. Only JSON-safe
  // scalar predicate values are copied; unsafe values remain decision inputs.
  const selectedInputs = {};
  const isSafeScalar = value => value === null || typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value));
  for (const { name, field, value } of reached) {
    if (!isSafeScalar(value)) continue;
    const observation = observed[name];
    const selected = selectedInputs[name] ??= { value: {} };
    selected.value[field] = value;
    // Copy only known primitive provenance fields, never the observation row.
    for (const key of ['source', 'source_version', 'read_at']) {
      const provenance = observation[key];
      if (typeof provenance === 'string') selected[key] = provenance;
    }
  }
  return { assessment, selectedInputs, reachedPredicates: reached.map(({ name, field }) => `${name}.${field}`) };
}
```

`selectedInputs` is a positive allowlist: each literal `consulted(name, field)` call records the path and returns the original value unchanged to the existing predicate. Evidence selection runs only after the decision returns, copies only safe scalar values from reached paths, and skips unsafe values and malformed provenance. Thus an object-valued account status still undergoes the application's original strict comparison and produces its original denial; the object is not placed in evidence and does not cause an instrumentation-originated exception. `reachedPredicates` is derived from reads performed by this evaluation, so an early result cannot acquire later predicate fields or their provenance. This example intentionally does not use object spread, object enumeration, full-row clone, or JSON round-trip filtering for evidence.

An inactive-account denial preserves `account.status` and its available provenance, the computed assessment, and the intended denied response. It excludes the unconsulted plan, entitlement, denial and expiry observations, including their provenance. A grant reaches all five predicates and retains them. Include the already-read account ID when needed to identify the intended export; include the evaluation time when needed to interpret the expiry comparison. Never invent missing IDs or provenance, or insert undefined optional fields into candidate evidence.

The application contract must separately establish the `evidence_ref` source or an explicit stable mapping. Pass that application-owned reference to the envelope builder; do not derive it from the idempotency key, request ID, UUID, or another identifier by default. A mapping that intentionally uses the same underlying value for both fields is valid only when the application contract explicitly approves that mapping. Do not infer operation identity from a field name such as `request.id`; use it only when the contract confirms the relevant semantics and stability. Do not substitute an absent subject ID, `String(undefined)`, or a newly invented provenance value. Add an optional subject field only when its value exists; JSON serialization must not receive an `undefined` property. If the application has no established evidence-reference source or mapping, resolve it before producing executable capture code. An approved idempotency-key generator does not establish an `evidence_ref`. The helper rejects non-JSON values; do not weaken that validation to make a missing identifier serialize.

Resolve the operation's idempotency key once before the bounded retry loop. Honor a caller-supplied per-operation `captureConfig.idempotencyKey` unchanged. Otherwise use only an application-established operation key whose semantics and lifetime satisfy the contract. If the contract requires an application-supplied key, never call `randomUUID()` or another generator; when that key is absent, stop before submission and before any required protected action, and report the missing integration precondition. For contracts that permit instrumentation to generate keys, generation requires both an explicit contract authorization and the application's approved key-generation mechanism; a callback or available UUID function alone is not authorization. If no permitted key source is established, stop instead of inventing a key. Serialize and validate the candidate evidence once before retrying; every attempt must reuse those same serialized evidence bytes and the same key. Never generate a key inside the retry loop or rebuild evidence from newer state. The required `idempotencyKey` option is part of the caller contract: a test harness that overrides the integration's default configuration must inject a valid key too.

### Application idempotency key resolution

The resolver below makes that precedence executable: the supplied key wins unchanged, an established application operation key is the next source, and generation occurs only when the application explicitly authorizes it and supplies its approved generator. Call it once before capture or retries. Omit `allowKeyGeneration` for application-supplied-key contracts.

```javascript
// APPLICATION IDEMPOTENCY KEY RESOLUTION — call once per capture operation.
function resolveOperationIdempotencyKey({
  captureConfig,
  applicationOperationKey,
  allowKeyGeneration = false,
  generateIdempotencyKey,
}) {
  const supplied = captureConfig?.idempotencyKey;
  if (supplied !== undefined && supplied !== null) return supplied;
  if (applicationOperationKey !== undefined && applicationOperationKey !== null) return applicationOperationKey;
  if (allowKeyGeneration === true && typeof generateIdempotencyKey === 'function') {
    return generateIdempotencyKey();
  }
  throw new Error('Required application idempotency key is unavailable; operation identity contract is unresolved');
}
```

```javascript
// OPTIONAL FIELDS AND REFERENCES — evidenceRef is independently application-bound.
function makeExportEvidence({ evidenceRef, subjectId, capturedAt, inputs, assessment }) {
  if (typeof evidenceRef !== 'string' || evidenceRef.trim() === '' || /\bundefined\b/i.test(evidenceRef)) {
    throw new TypeError('An established evidence reference is required');
  }
  const statePayload = {
    inputs,
    assessment,
    intended_result: assessment.granted ? 'export' : 'deny_export',
  };
  if (subjectId !== undefined && subjectId !== null) statePayload.subject_id = subjectId;
  return {
    evidence_ref: evidenceRef,
    evidence_type: 'export_entitlement_decision',
    captured_at: capturedAt,
    state_payload: statePayload,
  };
}
```

Call this only with an `evidenceRef` supplied by the target application or produced by its explicitly approved stable mapping. Do not pass the idempotency key or request object's `id` unless the application contract separately approves that evidence-reference source or mapping. When no such reference exists, stop with the unresolved mapping rather than fabricating an evidence reference. When a valid evidence reference exists and the subject ID is absent, the resulting denial omits `subject_id` and never embeds `undefined` in `evidence_ref`.

After this application decision, assemble the existing envelope with the selected inputs, assessment and minimal established intent/context. Submit via `safeSubmitSnapshot()` under the [application capture-policy control flow](#application-capture-policy-control-flow). Minimization cannot skip required capture: construct valid minimal evidence and block the protected action if required capture cannot succeed. Explicit BEST EFFORT and unknown-policy handling remain application-owned.

## Checkout eligibility

```text
observed = application's existing cart, stock, and region observations
decision = application's existing eligibility evaluation(observed)
selected = copy only consulted item references, quantities, stock/version,
           relevant region eligibility, and available read timestamps
submit existing Core envelope with selected inputs and application assessment
application follows its existing eligible / ineligible action branch
```

Capture the stock version that was consulted, not post-checkout inventory. Exclude card details, payment credentials, and unrelated addresses. Receipt success is neither permission to charge nor proof that payment/order creation succeeded. If action failure needs evidence, record it in a separate application-requested snapshot with a new key; it is a later observation.

## Feature availability

```text
observed = application reads relevant flag/version and eligibility inputs
decision = existing application feature evaluation(observed)
selected = copy consulted flag value/version, scoped cohort fact,
           and available source/read timestamps
submit selected evidence + assessment at the decision boundary
application chooses its existing feature or fallback response
```

Do not move flag targeting into Core. Unknown flags remain unknown in the evidence; use the application's existing fallback logic. Avoid dumping the user's full profile or unrelated flags.

## Canonical JavaScript submission pattern

For JavaScript integrations, use the packaged [safe submission helper](../scripts/safe-submit.mjs) together with the packaged [local validator](../scripts/validate-evidence.mjs). Keep the two files together so the helper retains its validator import.

Do not create a second direct StateMirror HTTP submission helper and do not ask callers to remember a separate validation step. Candidate evidence enters through `safeSubmitSnapshot()`, which serializes it with `serializeValidatedEvidence()`, performs the final serialized-body validation immediately before transport, and only then invokes the StateMirror HTTP transport.

`writeKey` is transport authentication only. It must remain outside `candidateEvidence`.

```javascript
import { safeSubmitSnapshot } from './statemirror/safe-submit.mjs';

const receipt = await safeSubmitSnapshot({
  baseUrl: STATEMIRROR_URL,
  writeKey: STATEMIRROR_WRITE_KEY,
  idempotencyKey,
  candidateEvidence: evidence,
  signal,
});
```

The caller still owns timeout policy, bounded retries, receipt persistence, capture-failure handling and the application action. Reuse the same decision evidence and idempotency key for retries; do not rebuild evidence from newer application state or generate a new decision timestamp merely because delivery is retried.

The packaged helper is the canonical JavaScript StateMirror submission path. An integration that bypasses it with a separate direct `/v1/snapshots` transport has reintroduced an unguarded submission path.

Do not interpret a thrown timeout as proof that no snapshot exists. Do not retry with regenerated input, key, or timestamp. If the existing application uses durable asynchronous delivery, freeze the body before action and retain truthful capture/delivery timing; later delivery is not proof of pre-action persistence.

For each example, test the decision and action independently of Core, evidence minimization, immutable capture inputs, allow/deny behavior, chosen outage/ordering semantics, same-body retry, receipt handling, and action failure after capture. With authorized local Core, retrieve the returned `snapshot_id`, compare preserved payload, and verify `valid`. Range verification covers chain continuity beyond a single lookup. **StateMirror did not make the decision; the application owns the decision and action.**

## Application capture-policy control flow

This executable example implements an **already selected application policy**, after its decision and exact evidence mapping are established. It is an application pattern, not an additional StateMirror SDK method. Adapt the action to the existing granted/denied branch; do not alter business rules or expand selected evidence. Unknown policy remains a non-executable proposal when generating an integration; the defensive runtime rejection below must not be used to silently select REQUIRED.

```javascript
// APPLICATION POLICY EXAMPLE — application selects policy before integration.
async function captureThenAct({
  capturePolicy, captureConfig, candidateEvidence, action, reportCaptureFailure,
}) {
  if (capturePolicy !== 'required' && capturePolicy !== 'best-effort') {
    throw new Error('Application capture-failure policy is unresolved');
  }
  // REQUIRED never conditionally skips submission when configuration is absent.
  // The existing helper rejects missing configuration, unsafe evidence,
  // unavailable transport, failed submission and unsuccessful HTTP responses.
  const capture = () => safeSubmitSnapshot({
    ...(captureConfig ?? {}),
    candidateEvidence,
  });
  if (capturePolicy === 'required') {
    await capture(); // Propagate failure: action is unreachable until success.
  } else {
    // Observable failure is part of this application's explicit BEST EFFORT policy.
    if (typeof reportCaptureFailure !== 'function') {
      throw new TypeError('Best-effort capture requires an observable failure reporter');
    }
    try {
      await capture();
    } catch (error) {
      await reportCaptureFailure(error);
    }
  }
  return action();
}
```

`captureConfig` contains only verified helper transport options (`baseUrl`, `writeKey`, `idempotencyKey`, optional `signal`/`fetchFn`). The application has already computed its decision before invoking this pattern. REQUIRED calls the helper even with missing configuration, so no snapshot submission and no protected action occur. Do not wrap it in an optional-configuration guard or catch-and-continue. If the helper cannot be integrated, stop at a proposal; never substitute another transport or fabricated success.

BEST EFFORT still rejects unsafe evidence before transport and reports the failure, then permits action under the application's selected policy. Core chooses neither policy. Capture and action are not transactional; a successful capture preserves decision-time evidence and intent, not proof that the subsequent action succeeded.
