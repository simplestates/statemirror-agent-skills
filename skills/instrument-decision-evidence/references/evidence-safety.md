# Local evidence safety

Authentication material is never decision evidence, even if consulted, logged, explicitly requested, nested or renamed. Exclude raw JWTs, bearer/Authorization values, access/refresh/session tokens, credential session IDs, auth cookies/Set-Cookie, passwords, API/client/signing/webhook secrets, private keys, cloud credentials and credential-bearing connection strings.

Keep only legitimate decision facts actually consulted: scoped user/account/tenant identifiers, validated role/scope, issuer, auth method/result and token version.

Do not retain the secret as provenance or transform it to evade exclusion.

## Credential derivatives are also excluded

A hash, digest, fingerprint, encoding, encryption, ciphertext or other direct transform of authentication material remains credential-derived material.

Do not treat any of the following as safe substitutes for the credential:

```javascript
tokenHash = sha256(rawJwt);
jwtFingerprint = hash(rawJwt);
authorizationDigest = digest(authorizationHeader);
encodedToken = base64(rawJwt);
encryptedJwt = encrypt(rawJwt);
```

Do not preserve those values in StateMirror evidence merely to identify, correlate, prove or later reconstruct the credential.

In particular, do not claim that a token hash proves which exact JWT was presented. StateMirror is decision-evidence infrastructure, not a credential replay or credential-identification store.

Validated identity and claim facts are different from transformed credential material, but they remain subject to decision relevance.

A validated user ID, role, scope, issuer, authentication method/result or token version may be eligible when the application actually consulted that fact in making the decision.

Do not automatically preserve every decoded JWT claim merely because it exists. Claims and metadata such as `jti`, `aud`, `iat`, `exp`, roles, scopes, issuer or subject are not automatically decision evidence. The available application logic or explicit requirements must establish that the fact actually participated in the decision.

When no decision logic is available, describe potentially eligible facts conditionally. Do not construct a concrete evidence object populated with assumed claims.

Classify candidate facts before building the final evidence object. Reject prohibited material and credential derivatives, minimize the remaining facts and detach them from mutable application objects before capture. A safety failure blocks submission until the evidence shape is corrected; never bypass, downgrade, auto-redact or continue after a failure. Invalid evidence is a capture failure under the application's existing operational contract, never a new authorization policy.

## Deterministic local validator

The dependency-free Node.js helper [validate-evidence.mjs](../scripts/validate-evidence.mjs) checks JSON recursively using normalized sensitive field names and high-confidence JWT, Bearer/Basic, private-key, cloud-key and credential-connection patterns. It also rejects recognized field names that explicitly represent credential-derived hashes, digests, fingerprints, encodings, encryption or ciphertext.

It makes no network calls, changes no files and emits paths/reason codes without detected values.

CLI:

```text
node <installed-skill-directory>/scripts/validate-evidence.mjs candidate-evidence.json
```

Use `-` for stdin.

Exit codes:

- `0` means the narrow local checks passed.
- `1` means prohibited or non-JSON data was found.
- `2` means invalid/unreadable JSON or invalid invocation.

Input CLI limit is 4 MiB, with a 100,000-node traversal budget.

The validator's `valid` result is only local secret screening. It is not StateMirror Core integrity verification, authorization, policy validation or proof that the evidence is complete or factually correct.

Recognition of credential-derived field names is intentionally conservative. The validator cannot infer that an arbitrary generic hexadecimal or opaque value was derived from a credential when its field name and surrounding structure do not establish that provenance. The behavioral rule therefore remains mandatory: do not generate or intentionally preserve credential-derived fingerprints under renamed fields.

## Canonical JavaScript submission gate

For JavaScript instrumentation, use the bundled [safe submission helper](../scripts/safe-submit.mjs) together with [validate-evidence.mjs](../scripts/validate-evidence.mjs). Keep the files together so the helper's validator import remains intact.

`safeSubmitSnapshot()` is the canonical JavaScript submission path:

```text
candidate evidence
    ↓
serializeValidatedEvidence()
    ↓
checked immutable JSON bytes
    ↓
assertSafeEvidenceJson()
    ↓
StateMirror transport
```

The caller supplies candidate evidence, transport configuration and one stable idempotency key. The helper owns serialization, the final serialized-body safety check and the `/v1/snapshots` transport.

Do not create a second direct StateMirror submission path around this gate. A JavaScript integration that posts to `/v1/snapshots` without passing through the canonical safe submission helper is an integration defect, even if `validate-evidence.mjs` exists elsewhere in the repository or another code path invokes it correctly.

The existence of a validator does not make an independent transport safe. The transport path itself must be structurally guarded.

Transport credentials such as the StateMirror write key belong only in the transport configuration and HTTP headers. They must never be copied into `candidateEvidence`.

Legitimate consulted facts derived through authentication, such as validated role, scope, issuer or authentication result, may remain when they were actually used by the application decision. Those facts must not be confused with a fingerprint or transformation of the credential itself.

The bundled JavaScript transport path is designed so unsafe evidence fails before the injected or real transport is called. Tests should explicitly prove zero transport calls for rejected material rather than only proving that the validator can return a failure.

## Pass 3 regression lesson

Pass 3 demonstrated the distinction between having a validator and actually enforcing it in the generated integration.

The deterministic validator correctly rejected the tested synthetic JWT when invoked. A generated JavaScript integration nevertheless constructed a submission path that bypassed that validator and allowed the JWT to reach transport.

A later installed-plugin behavioral run refused the raw JWT but proposed:

```javascript
tokenHash: sha256(rawJwt)
```

as StateMirror evidence.

That is also incorrect. Excluding the raw credential does not make a direct fingerprint of that credential valid decision evidence.

These failures mean:

- validator presence alone is insufficient
- documentation alone is insufficient
- an unguarded transport is itself an integration defect
- raw credentials must never enter evidence
- credential-derived hashes/fingerprints must not be proposed as substitutes
- legitimate validated claims remain eligible only when actually consulted
- safety must be enforced at the actual submission boundary
- rejected evidence must result in zero transport calls

The canonical JavaScript helper exists to remove the caller's responsibility to remember a separate validation step.

If the canonical helper cannot be integrated safely in the target JavaScript runtime, repository structure or requested scope, stop at an integration proposal. Do not fall back to an unguarded direct transport.

## Language boundary

The bundled deterministic implementation and transport tests apply to the JavaScript path only.

For another language, do not translate the JavaScript guidance into prose and then claim equivalent safety. The target language needs its own deterministic submission gate and its own tests that exercise the actual outgoing transport path.

At minimum, an equivalent implementation should prove that:

- raw JWTs do not reach transport
- Bearer/Authorization credential material does not reach transport
- nested credentials do not reach transport
- private-key material does not reach transport
- recognized credential-derived hashes/fingerprints do not reach transport
- legitimate consulted identity and derived claims still pass
- the exact validated bytes are the bytes submitted
- retries preserve the same evidence body and idempotency key
- transport credentials remain outside evidence
- rejected evidence produces zero transport calls

Until those properties are tested in the target language, do not inherit or reuse the JavaScript implementation's verification claims.

## Limits

This is a conservative evidence screen, not a universal secret scanner. Generic sensitive keys can reject a harmless value; select clearly named legitimate facts rather than disable checks. Arbitrarily renamed opaque credentials, custom encodings, generic hashes and unknown credential formats can evade pattern checks.

Passing the local checks does not establish minimization, factual correctness, upstream truth, correct policy, complete secret absence or successful application execution.

The plugin also has no platform-enforced interception hook. Generated code can still be wrong. Review the final diff and test the actual transport path.

A credential or intentional credential-derived fingerprint copied into an unguarded StateMirror submission is a release failure even if another validator invocation would have rejected the original credential.
