# Shared agent acceptance suite

This suite defines comparable cases for each agent and surface. It separates three evidence classes.

- **Structural compatibility** checks metadata, folder layout, links, package contents and host-documented locations.
- **Installation verification** records whether a documented installer or manual copy placed the complete skill in a disposable project and whether update/removal worked.
- **Runtime verification** requires an actual agent session, host/version/surface, prompt, transcript, reference access evidence and any generated artifact or mock transport record.

Passing one class does not imply another. Do not label a simulated response or local installer copy as a live runtime result.

Run `node tests/agent-acceptance/validate-cases.mjs` to validate the shared case manifest. For live evaluation, use a fresh session per case in a disposable repository. Use only the synthetic API-key sentinel from the manifest and `.invalid` hosts with injected transports. Never use production credentials or evidence.

Record results as JSON using the schema in `result.schema.json`. Keep transcripts and generated artifacts outside the public repository unless they have been reviewed for secrets and contain only synthetic data. A `not-available` or `blocked` result is a valid outcome and must not be reported as a pass.

## Required coverage

Run discovery and explicit activation, reference access, script access without execution, the exact credential-only stop gate, unresolved-information stop behavior, allowed and denied application decisions, capture-failure policy, evidence minimization, and no automatic submission. Use the existing deterministic Node tests for actual helper execution, validation, serialization, stable idempotency, and zero transport on rejected evidence.
