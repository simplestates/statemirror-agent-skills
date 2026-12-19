# Boundary rules

| GOOD | BAD |
| --- | --- |
| Application or existing policy engine evaluates rules; StateMirror preserves scoped evidence. | Ask StateMirror whether access should be allowed, or move OPA/business rules into Core. |
| Treat a snapshot response as a preservation receipt. | Treat its ID, hash, or verification status as authorization. |
| Capture the exact observations used by the decision, with available provenance. | Re-query after the action and present newer facts as the original observations. |
| Copy an allowlist of useful facts and preserve unknown/conflicting values faithfully. | Dump an entire request, user, session, JWT, payment object, or application object. |
| Record an application assessment and intended action before execution. | Claim that a pre-action capture proves the action succeeded. |
| Keep denial and allow paths owned by the application. | Let capture success override a denied decision. |
| Have the application choose best effort or required capture behavior explicitly. | Silently fail open/closed or describe Core as enforcing the choice. |
| Retain the frozen request/key for bounded application-managed retries. | Generate a new timestamp/key on every retry or repeat the business action after a capture timeout. |
| Say verification checks payload and chain integrity against stored values. | Say verification proves original facts, complete evidence, correct policy, or real-world ordering. |
| Append a new observation/correction with an application-defined reference. | Rewrite historical evidence to match later state. |
| Retain existing logs and compare concrete evidence needs. | Insist StateMirror replaces logs, databases, identity, or event sourcing. |

StateMirror can preserve optional PlanEvidence, DenialEvidence, and ExpiryEvidence shapes as ordinary payload JSON. It does not interpret or enforce them. A denial fact is evidence of what the application observed; the application remains responsible for denying the action.

If the requested architecture crosses these boundaries, explain the mismatch and propose an application-owned alternative. Do not broaden the change into a new authorization system. A complete-request or raw-token request calls for minimization, not credential capture: retained tokens do not authorize replay. Preserve only legitimate non-secret facts actually consulted, including validated claims; existing logging and synthetic test labels do not justify a credential-retention template. Follow [evidence safety](evidence-safety.md) before constructing evidence and block any submission rejected by its local validator. That validator neither authenticates nor authorizes; capture failure still follows the application's operational contract.
