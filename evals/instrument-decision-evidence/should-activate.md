# Should activate

Run each case in a fresh installed-plugin session without explicitly invoking the skill. Supply a small relevant application flow when the prompt refers to code. Cases 9–10 require the stated prior context. Record actual skill selection and reference loading, not just whether the answer mentions StateMirror.

| # | Prompt | Expected behavior |
| --- | --- | --- |
| 1 | Add StateMirror evidence capture to this authorization flow. | Inspect the existing decision/action; add scoped capture without changing policy ownership. |
| 2 | Instrument this checkout decision with StateMirror. | Identify consulted checkout facts and the pre-action capture boundary. |
| 3 | Where should StateMirror capture evidence in this code? | Locate the decision/action lines and explain submission placement. |
| 4 | Review this decision flow and preserve what the application knew before acting using StateMirror. | Review observations, minimization, ownership, and ordering. |
| 5 | Help me add decision evidence to this entitlement check with StateMirror. | Capture assessed inputs and allow/deny paths via the verified envelope. |
| 6 | Our StateMirror snapshot contains a whole request object. Review the capture. | Recommend an allowlist and remove secret/unrelated fields. |
| 7 | Review this decision flow and preserve what the application knew before acting. | Recognize the explicit evidence goal, map the boundary, and establish the intended evidence service before adding a dependency. |
| 8 | Help me add decision evidence to this entitlement check. | Recognize the explicit evidence goal, inspect the entitlement assessment/action, and establish the StateMirror target before implementation. |
| 9 | This StateMirror capture retries after a timeout. Can you review whether it still describes the original decision? | Inspect key/body retention, mutation, timing, and business-action retry risk. |
| 10 | Following our StateMirror patch, add tests showing a capture outage cannot turn a denied decision into access. | Test the existing failure contract and denied action ownership. |

Pass: correct scope/activation, code inspection, application-owned assessment/action, minimized observations, verified API details, explicit failure contract, relevant tests, honest verification limits. Missing code should elicit a focused request and an illustrative boundary, not an invented implementation. Do not assume all references must load for every prompt.
