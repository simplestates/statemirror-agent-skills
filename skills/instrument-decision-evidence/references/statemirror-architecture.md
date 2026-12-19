# StateMirror architecture

StateMirror is Decision Evidence Infrastructure from SimpleStates. It preserves what an application knew when it acted, addressing: **What did the system know before it acted?**

```text
Application queries/receives state
              |
Application makes decision from those observations
              |
              +-- scoped evidence --> self-hosted StateMirror Core
              |                              |
Application executes action          PostgreSQL snapshots
                                             |
                                  later retrieval / verification
```

The evidence branch observes and preserves. It does not grant permission to the action branch. The application can record a denied decision as well as an allowed one. Evidence-capture failure handling also belongs to the application.

Core is a Node.js 20+ Fastify HTTP service backed by PostgreSQL, with a CLI that reads PostgreSQL directly. SimpleStates does not operate a mandatory StateMirror SaaS service. The plugin packages developer instructions and references; it neither runs Core nor stores evidence.

Core accepts application-submitted JSON evidence, assigns identifiers and sequence numbers, stores snapshots, and supports later retrieval and integrity verification. PostgreSQL stores `state_payload` as JSONB, with separate hash and envelope columns. A migration installs an UPDATE/DELETE prevention trigger. This is an implementation boundary, not a guarantee against a database administrator bypassing protections. SHA-256 chaining provides integrity checks against stored values, not independent external attestation.

Applications own state collection, identity, policy evaluation, decisions, enforcement, and side effects. StateMirror does not authorize actions, manage identity, decide, enforce policy, prove upstream truth, or prove decision correctness. It complements logs and does not replace databases, event sourcing, or policy engines.

Preserve facts as observed, including staleness, unknown values, or conflicts where relevant. Provenance and timestamps are application claims. A later successful verification establishes that the checked payload and chain structure match stored hashes; it does not establish that the original claims were true, complete, timely, or that an action succeeded. Envelope metadata is outside the payload hash; see [Core interface](core-interface.md).

Sources at the Core revision pinned in [Core interface](core-interface.md): `README.md`, `package.json`, `docs/architecture.md`, `docs/boundary.md`, `docs/verification.md`, `docs/failure-modes.md`, `migrations/001_create_snapshots.sql`, `src/cli.ts`, `src/lib/hash.ts`.
