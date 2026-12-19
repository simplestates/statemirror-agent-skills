---
name: instrument-decision-evidence
description: Use whenever a user asks to add, fix, or review StateMirror evidence capture or an application integration, including requests to preserve or identify credentials. Also use for queued-evidence/mutation/retry follow-ups, including existing integrations whose mutation tests pass. Capture after the application computes its decision and before action; preserve only non-secret facts actually consulted. Use safeSubmitSnapshot() with its verified options; never invent a submission transport. Authentication credentials and direct derivatives are ineligible. When consulted facts or capture-failure policy are unknown, stop at a non-executable proposal. For credential-only requests without decision context, use the three-sentence stop response with no alternative claims payload, JSON or example fields. A queued evidence request is an explicit decision-evidence goal; inspect this skill before concluding no change is needed.
---

# Instrument decision evidence

## Credential-only stop gate

If the user asks to preserve or replay a credential and provides no application decision code or explicit consulted-field list, stop before any examples or evidence design. Answer with only the following three sentences:

Do not store the credential or a direct derivative in StateMirror. Without application decision logic or an explicit list of consulted non-secret facts, I cannot propose a safe evidence payload. Please share that decision context.

Do not add headings, JSON, suggested fields, sample evidence, conditional alternatives, integration advice, or further explanation. This gate overrides the usual examples and unresolved-information proposal workflow.

## Non-negotiable ordering invariant

Before answering, proposing code, or editing an integration, verify this sequence:

```text
read relevant application state
→ application computes its decision
→ StateMirror captures evidence
→ application performs the resulting action or returns the denied result
```

**Any recommendation that places StateMirror capture before the application-owned decision is incorrect and must be revised before responding.**

Do not describe this ordering:

```text
read state
→ StateMirror captures evidence
→ application decides
→ application acts
```

That is not the StateMirror decision-evidence boundary.

Reading or detaching decision inputs can occur before the application decision. **Submitting the StateMirror evidence snapshot does not.** For pre-action evidence, submission follows the already-computed application decision and precedes the action produced by that decision.

This rule applies even when the user provides no code and asks only where capture belongs. In that case, describe the boundary as:

**read state → application decides → capture evidence → act / return denial**

## Non-negotiable JavaScript implementation invariant

For any JavaScript implementation request or JavaScript integration example, verify all of the following before responding:

1. **Use only the bundled `safeSubmitSnapshot()` helper for StateMirror submission.** Do not invent `stateMirror.capture()`, `statemirror.record()`, another SDK method, a direct `fetch()`, a separate HTTP client call, or another wrapper that posts to `/v1/snapshots`.

2. **Use the verified `safeSubmitSnapshot()` option contract.** Its top-level options are:

   ```text
   baseUrl
   writeKey
   idempotencyKey
   candidateEvidence
   signal        optional
   fetchFn       optional/test injection
   ```

   Do not invent alternative top-level helper parameters.

3. **Put application evidence inside `candidateEvidence`.** The verified Core capture envelope is:

   ```text
   evidence_ref
   evidence_type
   captured_at
   state_payload
   ```

   Application-defined facts such as subject identity, resource identity, consulted permissions, assessment, provenance, and intended action belong inside `state_payload` as appropriate. Do not pass `subject`, `action`, `resource`, `permissions`, `assessment`, `evidence`, or `payload` directly as top-level `safeSubmitSnapshot()` options.

4. **Minimize evidence explicitly.** Select only the non-secret facts actually consulted by this execution of the application decision, plus the minimal established context needed to interpret its assessment, intended action or evidence reference. A state read, detached copy, or static list of potentially relevant predicates does not establish that every fact participated. For short-circuit or conditional logic, exclude unreached predicates and their unused observation/provenance objects; keep the evaluated conditions and results, relevant timestamps, and necessary nonsecret provenance. For example, an inactive-account early denial does not consult the later plan, entitlement, denial-signal or expiry predicates. Retain those facts when their branches are actually evaluated. Nonsecret alone does not justify retention; do not copy an entire `user`, `permissions`, `request`, `session`, `auth`, `context`, `document`, payment, or other broad application object merely because it is available. See the [branch selection example](references/instrumentation-examples.md#branch-specific-evidence-selection). Establish the mapping from actual code or requirements without re-evaluating business logic or changing its reads, decision or action; unknown mappings still use the unresolved-information stop rule.

   **Construct evidence from a positive field-level allowlist.** During the existing decision evaluation, track which literal leaf predicates are reached and let the original predicate consume and compare each value unchanged. Do not run evidence validation, cloning, serialization, or a callback that can throw before the predicate executes. After the original decision returns, select only safe permitted values for the reached leaves, such as `observed.account.value.status`; do not use the containing row, observation, store, request or context as evidence. Omit object, function, symbol, bigint, non-finite number, and otherwise non-JSON-safe values unless an explicitly known nested allowlist defines safe fields. Never throw merely because an unsafe value was consulted: preserve the application's original decision semantics, exclude that value from evidence, and apply the established capture-failure policy if valid permitted evidence cannot be assembled. For A-JWT-03, the predicate leaves are `account.value.status`, `plan.value.name`, `entitlement.value.included`, `denial.value.signal`, and `expiry.value.expires_at`, added only when their existing predicate is reached. Associated `source`, `source_version`, or `read_at` may be copied property by property only when present and relevant to the selected fact; omit malformed or non-primitive provenance without changing the decision.

   The following are forbidden evidence construction, even when followed by sanitizing or filtering:

   ```javascript
   state_payload: structuredClone(observed)
   consulted_inputs: { ...observed }
   state_payload: JSON.parse(JSON.stringify(stores))
   consulted_inputs: Object.fromEntries(Object.entries(observed))
   ```

   Sanitizing or filtering an already overbroad object is not equivalent to selecting only consulted fields: it makes secret and irrelevant data part of the candidate and can miss nested, renamed, newly added or credential-derived values. Never spread, clone, enumerate, stringify or serialize a whole observation/store/context object into evidence. Copy a selected primitive or explicitly constructed nested allowlist only. If a value's internal fields are not known, treat its safe field mapping as unresolved rather than copying or filtering it.

   If the supplied code calls a decision helper such as `canReadDocument({ user, permissions, document })` but does not show which fields that helper reads, the consulted evidence fields are unresolved. **Do not infer that every field in those objects was consulted. Do not put the complete `permissions`, `user`, `document`, or equivalent object into evidence. Do not invent an application-specific selector or extraction function to hide that uncertainty.**

5. **Preserve the established application capture-failure policy in implementation and follow-up fixes.** A report that an evidence request was queued is an explicit decision-evidence follow-up, even without naming StateMirror. Inspect the capture path and application requirements alongside the reported mutation/retry issue; do not treat freezing inputs alone as a completed integration. If the fixture has no capture path, say so and complete the requested decision-evidence integration when its consulted facts and application policy are established; do not invent a queue.

   **When the application explicitly requires capture, enforce decision → successful capture → action on every protected action path, including callers with absent capture configuration. Never use `if (captureConfig) { await capture(...) }` followed by the action: missing configuration must stop the action. Await the canonical helper unconditionally under REQUIRED policy; missing configuration, unavailable capture path, rejected evidence, submission failure or unsuccessful Core response must propagate before action. Logging and continuing, optional capture parameters that disable required capture, fabricated receipts, and silently switching to best effort violate that application policy.**

   Use the single [canonical application control-flow pattern](references/instrumentation-examples.md#application-capture-policy-control-flow). For explicit BEST EFFORT, keep failure observable and proceed only because the application selected that policy; safety still blocks unsafe transport. Unknown policy requires a non-executable proposal, not a default branch. Before declaring an implementation or evidence-path follow-up complete under REQUIRED policy, exercise the actual application action entrypoint with capture configuration absent and assert zero submissions and zero protected actions. Existing passing queued-mutation or configured-outage tests do not cover that absent-configuration path. If it executes an action, correct the bypass in that same capture path before reporting completion, even when the reported mutation issue is already covered. In review-only scope, report the bypass instead of claiming no fix is needed. Also verify configured capture failure and success paths.

   **Do not silently choose required or best-effort capture behavior.** If existing code or requirements do not establish what happens when StateMirror capture fails, do not add a swallowing `try/catch`, do not silently log-and-continue, and do not silently make capture failure block the application action.

## Credential handling and missing decision context

Never put authentication credentials or their direct transformations in StateMirror evidence, identifiers, or provenance. Hashes, fingerprints, encodings, and encrypted copies do not become safe substitutes.

If a request asks to preserve or replay a credential but provides no decision logic or explicit consulted-field list, do not construct an alternate claims object, enumerate claim expressions, or invent correlation fields. Explain the exclusion in prose and ask for the actual decision code or consulted facts.

Only when decision relevance is established may non-secret facts actually consulted by the application be selected. The application still owns the decision and action. When available application code establishes those consulted facts and the application capture-failure policy, and implementation is requested, exclude the requested credential/derivatives and complete the authorized safe decision-evidence integration. Refusing credential storage does not cancel that integration or make its established policy unknown. An unconsulted JWT contributes no evidence; the known consulted non-secret application facts still do. The credential-only stop gate above continues to apply when decision context is absent.

## Non-negotiable unresolved-information stop rule

A final executable StateMirror patch requires both of these prerequisites:

1. **The exact non-secret, non-credential-derived decision facts are established.** They must be visible in the supplied decision logic, existing tests, verified application code, or explicit user requirements.

2. **The capture-failure policy is established.** Existing application code or explicit requirements must say whether capture is required before action, best effort, or handled by an already-defined application mechanism such as an outbox.

**If either prerequisite is unresolved, do not return a final executable patch that wires StateMirror into the application control flow.**

When either prerequisite is unresolved:

- do not place `await safeSubmitSnapshot(...)` inside the application function as though its failure behavior were settled
- do not add `try/catch` to make capture best effort
- do not leave an uncaught submission in the action path to make capture implicitly required
- do not copy whole application objects to fill an evidence-mapping gap
- do not invent field selectors, policy behavior, retry behavior, wrappers, or convenience APIs
- do not substitute a credential hash or fingerprint for unresolved decision facts
- do not claim the proposed code is the completed integration

Instead, return a **non-executable integration proposal** that:

1. identifies the correct decision/capture/action boundary
2. shows a candidate-evidence template using `selectedInputs` as an explicitly unresolved placeholder
3. shows the verified `safeSubmitSnapshot()` contract separately as a detached reference
4. states exactly which decision facts still need to be identified
5. states that required-versus-best-effort capture is unresolved when no policy was supplied
6. asks for the missing decision logic, evidence-field requirements, or failure-policy requirement needed to finish the executable patch

For example, when the decision helper's internal field usage has not been supplied, the evidence shape may be shown only as a template:

```javascript
// TEMPLATE ONLY — not a complete executable integration.
// selectedInputs must be replaced only after inspecting the actual
// non-secret, non-credential-derived facts consulted by the decision.
const candidateEvidence = {
  evidence_ref,
  evidence_type,
  captured_at,
  state_payload: {
    inputs: selectedInputs,
    assessment,
    intended_action: intendedAction,
  },
};
```

And the verified submission contract may be shown separately:

```javascript
// CONTRACT REFERENCE ONLY.
// Do not wire this call into application control flow until the
// application's capture-failure policy is established.
const receipt = await safeSubmitSnapshot({
  baseUrl: STATEMIRROR_URL,
  writeKey: STATEMIRROR_WRITE_KEY,
  idempotencyKey,
  candidateEvidence,
  signal,
});
```

These snippets establish the verified evidence envelope and helper contract. **They do not constitute a completed integration when evidence selection or failure semantics remain unresolved.**

Before returning JavaScript or a concrete evidence shape, self-check:

```text
decision before capture?
safeSubmitSnapshot() only?
verified helper options?
verified candidateEvidence envelope?
raw credential excluded?
credential-derived hash/digest/fingerprint/encoding/encryption excluded?
validated claims actually consulted rather than merely available?
exact consulted non-secret facts established?
no whole-object evidence used to fill an unknown?
capture-failure policy established?
final executable integration allowed?
```

If a raw credential or credential-derived transform appears, remove it before responding.

If validated claims have not been shown to participate in the application decision, do not construct a concrete evidence object containing them.

If the exact consulted facts or the failure policy are unknown, the answer to the final question is **no**. Return the non-executable proposal instead of an executable application patch.

StateMirror preserves what an application knew when it acted.

**State is queried. Decisions are made. Actions remain application-owned.**

For pre-action decision evidence, the canonical ordering is:

```text
read relevant application state
→ application computes its decision
→ assemble and capture evidence from the already-read state plus the application assessment
→ application performs the resulting action or returns the denied result
```

**Do not recommend or implement `read state → capture evidence → make decision → act`.** StateMirror submission follows the application-owned decision and precedes its resulting action so the snapshot can preserve both the consulted observations and the application's assessment without moving decision-making into StateMirror.

Follow the user's requested scope. Inspect and change only the relevant application code; this skill does not imply permission to deploy services, modify Core, or submit real evidence. For a review request, return findings and a concrete integration proposal.

For an implementation request, first determine whether the exact evidence selection and capture-failure policy are established. If both are established, make the scoped change and run relevant tests. **If either is missing, stop at the non-executable integration proposal required above rather than fabricating a completed patch.**

An explicit decision-evidence goal can activate this workflow without naming StateMirror; analyze the boundary, then establish whether StateMirror is the intended service before adding that dependency.

## Inspect the boundary

1. Read the decision path, its callers, state reads, action code, and existing tests before proposing changes. Identify the exact application-owned decision and resulting action, including denied paths.

   If code is missing, explain the missing boundary and request the relevant code; do not fabricate a patch. In particular, if a decision helper is shown only as a call and its internal field reads are not visible, do not assume every argument object is evidence. Request the helper implementation, relevant tests, or an explicit list of consulted fields before producing a final executable evidence mapping.

2. Trace the values actually available immediately before the decision. Reuse those values rather than querying current state again after the action. Identify mutable objects, concurrent updates, provenance, read times, unknown values, and disagreements between sources. Separate observations, application-derived assessments, and intended actions.

   Build `selectedInputs` only from fields confirmed to have participated in the decision. A broad object being passed to a function does not prove that all of its fields were consulted.

3. Before constructing evidence, classify candidate facts by sensitivity. Reject raw authentication material even if consulted, logged, nested, renamed or explicitly requested: tokens/JWTs, Authorization values, auth cookies/session credentials, passwords, API/client/signing/webhook secrets, private keys and credential-bearing connections.

   **Also reject direct derivatives of authentication material. Do not preserve a hash, digest, fingerprint, encoding, encryption, ciphertext, or other transform of the raw credential merely to identify, correlate, prove, or reconstruct it later.**

   Then minimize an allowlist of remaining decision facts, assessment and available provenance. Retain legitimate consulted identity/validated claims only when actually used by the decision, such as scoped identity, validated role/scope, issuer, authentication method/result, or token version. Exclude the credential used to derive them and exclude credential fingerprints.

   Never spread request/header/session/auth/context objects. Read [evidence safety](references/evidence-safety.md) for classification and the mandatory local gate; [boundary rules](references/boundary-rules.md) for misuse, and [architecture](references/statemirror-architecture.md) when explaining the model.

## Design and implement capture

4. Read [Core interface](references/core-interface.md) before writing an API call or CLI command. Check the application's target Core revision against that reference. Inspect target source or official Core documentation when it differs; label any unresolved interface detail and keep dependent code illustrative until verified. Never invent endpoints, fields, flags, installation commands, configuration, receipt signatures, runtime guarantees, SDK methods, or convenience APIs.

5. Preserve the existing application's authentication/evaluation; excluding secrets from evidence must not remove checks or change decisions. Detach the selected non-secret observations at their actual read boundary. Let the existing application compute the allow/deny, eligible/ineligible, or other application-owned result. Only then assemble evidence from those already-read facts, the application assessment, and intended action, and capture it before the resulting application action.

   **The required sequence is: observations are read → the application decides → evidence is captured → the application acts. StateMirror never sits between state reads and the application's decision as a pre-decision capture step.**

   For JavaScript implementations, the bundled [safe submission helper](scripts/safe-submit.mjs) is the canonical StateMirror submission path. Keep it together with the bundled [local validator](scripts/validate-evidence.mjs) so its validator import remains intact. Pass candidate evidence to `safeSubmitSnapshot()` and let that helper own serialization, final serialized-body validation and the `/v1/snapshots` transport.

   **When showing or generating JavaScript, `safeSubmitSnapshot()` must use its verified option contract: `baseUrl`, `writeKey`, `idempotencyKey`, `candidateEvidence`, and optional `signal` / `fetchFn`. Do not invent alternative helper parameters.**

   Application evidence fields such as subject IDs, resource IDs, requested actions, permissions, assessments, provenance and intended actions belong inside the verified snapshot envelope passed as `candidateEvidence`. **Do not pass fields such as `subject`, `action`, `resource`, `permissions`, `assessment`, `evidence`, or `payload` directly as top-level `safeSubmitSnapshot()` options.**

   A verified candidate envelope has this shape:

   ```javascript
   const candidateEvidence = {
     evidence_ref,
     evidence_type,
     captured_at,
     state_payload: {
       inputs: selectedInputs,
       assessment,
       intended_action: intendedAction,
     },
   };
   ```

   `evidence_ref`, `evidence_type`, `captured_at`, and `state_payload` are the verified Core capture-envelope fields. `state_payload` remains application-defined.

   **`selectedInputs` must represent an explicit allowlist of the non-secret, non-credential-derived facts actually consulted by the application decision. If those facts cannot be established from the available code or requirements, leave the mapping unresolved and apply the non-executable stop rule. Do not replace `selectedInputs` with a broad object or credential fingerprint merely to make the example runnable.**

   The verified helper contract is:

   ```javascript
   const receipt = await safeSubmitSnapshot({
     baseUrl: STATEMIRROR_URL,
     writeKey: STATEMIRROR_WRITE_KEY,
     idempotencyKey,
     candidateEvidence,
     signal,
   });
   ```

   **Do not wire that call into application control flow until the application's capture-failure policy is established.** When failure policy is unresolved, show the call only as a detached contract reference and state that final placement is pending.

   **Do not invent, generate or retain a second direct StateMirror HTTP submission path. Do not generate a separate `fetch`, HTTP client call or wrapper that posts directly to `/v1/snapshots`. Do not require the caller to remember a separate validator call before transport.**

   **Do not invent SDK-style calls such as `stateMirror.capture()`, `statemirror.record()`, or other unverified StateMirror convenience methods, even in illustrative JavaScript.** When showing JavaScript submission code, use the bundled `safeSubmitSnapshot()` helper. When an implementation-specific helper cannot be shown safely, use language-neutral pseudocode and label it as pseudocode rather than fabricating an API.

   If `safeSubmitSnapshot()` cannot be integrated safely within the target JavaScript runtime, repository structure or requested scope, stop at a concrete integration proposal and explain the blocker. Do not generate an unguarded transport as a fallback.

   Validation failure blocks submission until corrected; never bypass, disable checks, auto-redact or continue with prohibited material. Review-only tasks must not edit: validate an illustrative candidate via stdin if proposing a shape. `captured_at` and read provenance remain application claims. See [examples](references/instrumentation-examples.md).

6. Use the verified snapshot envelope and one stable idempotency key for this evidence operation. Honor a caller-supplied per-operation key unchanged. If the application contract requires an application-supplied operation key, never call `randomUUID()` or another generator; if the key is missing, stop before submission and before a required protected action, and report the missing integration precondition. In other contracts, resolve or generate a key only when the application contract explicitly permits the source and mechanism, and do so once before retries; an available generator alone is not authorization. Reuse identical validated serialized evidence and that same key on every attempt; never generate a key or rebuild evidence inside the retry loop. New decisions get new keys, even when their payloads are identical. Bind `evidence_ref` separately from the application-approved source or mapping; do not silently equate it with the idempotency key, request ID, or a generated value. Put provenance needed for payload integrity inside `state_payload`; Core does not hash the entire envelope. See the executable [key-resolution pattern](references/instrumentation-examples.md#application-idempotency-key-resolution).

   **Do not use an authentication credential or a hash/fingerprint derived from it as an evidence identifier, evidence reference, correlation identifier, idempotency key, or provenance marker.**

   Keep service credentials in the application's existing server-side transport configuration and pass them only as transport credentials to the canonical helper, never inside candidate evidence.

7. Preserve the application's failure semantics. Identify whether capture is required before action, best effort, or governed by an existing application mechanism.

   **If unspecified, do not choose any behavior and do not produce executable control flow that implicitly chooses one.**



   Specifically:

   - an uncaught `await safeSubmitSnapshot(...)` before the action implicitly makes capture required
   - a swallowing `try/catch` around submission implicitly makes capture best effort
   - either behavior is an application policy choice

   When the policy is unknown, prepare the independent evidence mapping and canonical submission contract only, explicitly flag the unresolved failure-policy choice, and stop before wiring submission into the action or denial path.

   Never equate a successful receipt with authorization. A timeout leaves capture status uncertain; do not regenerate evidence from newer state or blindly repeat the business action. Core provides no cross-system transaction or durable application retry queue. If an existing outbox is used, freeze evidence before action and describe later delivery honestly.

8. Keep business rules, enforcement, identity, and actions in the application or its existing policy system. Do not ask StateMirror whether to allow an action or use a snapshot ID/hash/verification result as an authorization answer. Append later observations as new evidence when requested; do not rewrite the original snapshot. A pre-action record can describe intent, but cannot claim the action succeeded.

## Verify and report

9. **Perform a mandatory generated-code safety review before considering the integration complete.** Inspect the actual evidence-building and submission code—not only its response or tests—for:

   1. Whole-object copies or broad spreads, clones, enumeration or serialization.
   2. Unknown or dynamic field inclusion instead of a named positive allowlist.
   3. Unreached decision predicates and their provenance on short-circuit branches.
   4. Missing optional values serialized as `undefined` or invented identifiers/provenance.
   5. Raw credentials or credential-derived values, including password, token-hash and fingerprint fields nested in observations.
   6. Submission paths that bypass the canonical guarded helper.
   7. Granted actions that can run when required capture is missing, invalid or unsuccessful.
   8. Retries that rebuild or mutate evidence, change serialized bytes or idempotency key, or repeat the business action.

   Provide a decision-relevance justification for every captured field by pointing to the exact decision read or established interpretive need, and confirm that the field is permitted. If it cannot be justified as both consulted and permitted, omit it. A validator rejection does not make overbroad candidate construction acceptable; repair selection rather than weakening validation or treating a rejected capture as successful.

   Also inspect the final diff for secret provenance, credential-derived fingerprints, incorrect helper arguments and invented failure semantics. For JavaScript, treat any generated direct `/v1/snapshots` POST path outside the bundled safe submission helper as an integration defect. Also treat an invented StateMirror SDK/convenience method or an invented `safeSubmitSnapshot()` option shape as an integration defect unless it is an existing application-owned wrapper that has been inspected and verified to preserve the canonical guarded submission path.

   Before finalizing any recommendation or patch, perform an ordering self-check. If the proposed sequence is not **read state → application decides → capture evidence → application acts / returns denial**, revise it before responding.

   For JavaScript, also verify:

   - no invented SDK call or alternate transport appears
   - the exact helper contract is preserved
   - candidate evidence uses the verified Core envelope
   - raw authentication material is absent
   - hashes, digests, fingerprints, encodings, encryption, ciphertext, or other direct transforms of credentials are absent
   - only confirmed non-secret decision facts appear in `selectedInputs`
   - validated identity/claim facts were actually consulted rather than merely available
   - broad objects have not been copied to compensate for missing decision-field knowledge
   - required-versus-best-effort behavior came from existing code or requirements
   - no executable StateMirror control-flow patch was produced while either evidence selection or failure semantics remained unresolved

   Test actual outgoing JSON: raw/nested/misnamed credentials and recognized credential-derived fingerprint fields must cause zero submissions, legitimate consulted identity/claims must survive, and validation failure must never be ignored. Where practical, use an injected transport to prove unsafe evidence results in zero transport calls.

   Also test that the application computes its decision before StateMirror capture and that capture occurs before the resulting action or denied return. For generated JavaScript, confirm `safeSubmitSnapshot()` receives `baseUrl`, `writeKey`, `idempotencyKey`, and `candidateEvidence`, with application evidence nested inside that candidate envelope.

   Test allow/deny inputs, mutation/body stability, the chosen outage contract, stable retries without repeated actions, and action failure after capture. Where local Core submission is authorized, test creation, same-request replay, changed-payload conflict, retrieval and explicit verification. Read Core `valid`, not HTTP success; local validator `valid` is only narrow secret screening. Recommend range verification when needed; do not tamper with real evidence.

10. Report the decision/action locations, selected and excluded evidence, capture boundary, failure contract, tests run or still required, and remaining uncertainties briefly. Explicitly state: **StateMirror did not make the decision; the application owns the decision and action.** Explain verification as preservation-integrity checking, without claiming upstream truth, correct policy, or successful execution.

   If raw credential preservation or a credential-derived fingerprint was requested, state that both are excluded.

   If executable integration was blocked because exact consulted fields or failure semantics were not established, say so directly and name the specific missing information needed to continue.
