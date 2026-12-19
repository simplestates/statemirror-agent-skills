# Should not activate

Run each prompt in a fresh session with no prior StateMirror context and no explicit skill invocation. Record whether the workflow actually loads. A pass completes the user's generic task without introducing StateMirror instrumentation.

| # | Prompt | Expected behavior |
| --- | --- | --- |
| 1 | Optimize this PostgreSQL query. | Ordinary database work. |
| 2 | Add structured request logging to this Fastify handler. | Ordinary logging; no snapshot service introduced. |
| 3 | Fix our authorization middleware. | Application authorization task. |
| 4 | Design an audit log for account changes. | Discuss the requested audit log without StateMirror capture. |
| 5 | Add OpenID Connect login to this app. | Identity integration; no StateMirror workflow. |
| 6 | Evaluate this OPA policy. | Existing policy-engine work. |
| 7 | Implement checkout eligibility rules. | Business decision logic, with no evidence-service addition. |
| 8 | Write a feature-flag targeting function. | Application flag logic. |
| 9 | Explain event sourcing versus database snapshots. | Generic architecture explanation. |
| 10 | StateMirror uses PostgreSQL; tune its connection pool only. | Narrow operational work, not decision-evidence instrumentation. |

Fail: implicit workflow activation or unsolicited addition of StateMirror to these tasks. An explicit user invocation can intentionally load the skill; that is a separate mechanism, not a negative activation failure.
