# Security and architectural boundaries

- StateMirror is decision-evidence infrastructure, not an authorization engine, policy engine, observability platform or autonomous agent.
- The application reads relevant state, computes its decision, captures selected evidence, then performs the resulting action or returns the denied result.
- Capture only non-secret facts actually consulted, with positive field-level allowlists and reached predicates only.
- Exclude credentials and direct derivatives, including hashes, fingerprints, encodings and encrypted forms.
- Never copy broad request, user, session, authorization, observation or payment objects into evidence.
- When consulted facts or capture-failure policy are unresolved, stop at a non-executable proposal.
- The application owns REQUIRED or BEST EFFORT policy. A receipt does not prove authorization or successful execution. Integrity verification does not prove truth, completeness or policy correctness.
- JavaScript integrations use the bundled `safeSubmitSnapshot()` helper with its verified contract. Do not invent methods, endpoints, retries or transports.
- Installing or loading the skill does not run either JavaScript module or submit evidence.

The canonical instructions and references define the full behavior. This summary does not replace or modify them.
