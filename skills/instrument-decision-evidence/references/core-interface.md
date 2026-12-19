# Verified Core interface

Inspected on 2026-10-03: [simplestates/statemirror-core](https://github.com/simplestates/statemirror-core/tree/ebd01bf40dd14727a3060b67fbf8cd3dfce8e629), commit `ebd01bf40dd14727a3060b67fbf8cd3dfce8e629`. `package.json` reports Core `1.0.0`, Apache-2.0, Node.js `>=20.0.0`, Fastify and PostgreSQL (`pg`). This is a source inspection, not a live-service compatibility claim. Check the target deployment revision before integrating.

All source paths below are relative to that Core repository, not this plugin.

## HTTP capture

`POST /v1/snapshots` accepts JSON with these fields:

| Field | Meaning / requirement |
| --- | --- |
| `evidence_ref` | Required nonempty string; caller's reference. |
| `evidence_type` | Required nonempty string; caller's evidence classification. |
| `captured_at` | Required parseable date string; use ISO 8601. Application-supplied capture time. |
| `state_payload` | Required JSON object; application-defined evidence. Use a plain JSON object. |
| `source_system`, `source_version`, `correlation_id` | Optional envelope metadata. |

Required headers: `Content-Type: application/json`, `Idempotency-Key` (nonempty string), and `Authorization: Bearer <write_key>`. These are **Core's existing service interface**, not plugin authentication. Reuse the target application's server-side transport; never put service keys into evidence or ask users to paste them into chat.

Deprecated `decision_ref` / `decision_type` aliases remain accepted when their canonical string fields are absent. Use the canonical evidence names for new integrations. Current responses set `warnings` to an empty array, including alias use.

New capture returns **201**; replay returns **200**. Both return `component`, `version`, `warnings`, `snapshot_id`, `sequence_num`, `received_at`, `payload_hash`, and `chain_hash`. Hash strings are base64. No signed receipt field exists in the inspected response. Source: `src/routes/snapshots.ts`, `src/types/index.ts`, `src/lib/auth.ts`, `docs/api.md`.

Errors include 400 for missing/invalid required inputs, 401 for service-key failure, 409 for idempotency/creation conflict, and 413 for an oversized canonical payload. The configured canonical payload limit defaults to 1,048,576 bytes; Fastify request-body limits may also apply. The transaction catch can return 503 for database failure; errors outside it can reach the server's generic 500 handler. Do not promise all failures return 503. Sources: `src/routes/snapshots.ts`, `src/config.ts`, `src/server.ts`.

## Idempotency and failure limits

Core hashes the idempotency-key string and compares **only the canonical `state_payload` hash** for replay/conflict detection. Same retained key + same payload returns the original snapshot even when envelope metadata differs; same key + changed payload returns 409. Preserve the complete original request on retries to avoid misleading changes. Keys must distinguish new decisions even when they have identical payloads.

The stored expiry is 24 hours, but lookup does not filter expired keys. Optional startup cleanup removes expired keys only when enabled. Do not promise an exact 24-hour deduplication window or permanent deduplication. Concurrent same-key requests can conflict; there is no blanket exactly-once delivery guarantee. Sources: `src/routes/snapshots.ts`, `migrations/002_create_idempotency_keys.sql`, `src/index.ts`, `src/config.ts`.

A PostgreSQL transaction and advisory lock handle snapshot insertion, sequence assignment, chain hashing, and key insertion. This does not make the application's action atomic with the evidence write. A lost response can leave successful capture uncertain; retry the original capture, not the business action. Core supplies no application outbox. Source: `src/db/client.ts`, `src/routes/snapshots.ts`.

## Retrieval and verification

Reads accept a read **or write** service key (`src/lib/auth.ts`).

| Method and path | Verified behavior |
| --- | --- |
| `GET /v1/snapshots/{snapshot_id}` | UUID lookup; 400 malformed ID, 404 missing. Returns envelope, payload, hashes, and `integrity.payload_valid` / `integrity.chain_valid` for the payload/current link. |
| `GET /v1/snapshots?evidence_ref=...` | Exact match, descending sequence order; >100 matches returns 400. |
| `GET /v1/snapshots?evidence_type=...&captured_after=...&captured_before=...&limit=...` | Requires both dates; window <=24h. Inclusive lower/exclusive upper bound; descending capture time. Default limit 100. Use a positive integer <=100. Implementation clamps larger parsed limits; do not rely on lax parsing. |
| `GET /v1/snapshots/{snapshot_id}/verify` | Returns `valid`, `message`, ID/sequence, failure diagnostics when applicable, and `adjacent_chain` context. Recomputes this snapshot's hashes and checks predecessor link; next-link context is returned but not itself validated. |
| `POST /v1/integrity/verify` | JSON `{ "from_sequence": 1, "to_sequence": 2 }`; integers >=1, end >= start. Checks requested range plus predecessor context. Returns `valid`, `checked_count`, range, elapsed time, and optional failure diagnostics. Invalid/empty ranges return 400. Integrity failures with found records can return 200 and `valid: false`. |

Retrieval is not a full historical-chain verification. Use the explicit range endpoint when that is needed. No supported unfiltered list or payload-semantic search is established here. Sources: `src/routes/snapshots.ts`, `src/routes/integrity.ts`, `src/lib/verification.ts`, `docs/verification.md`.

Verification failure codes: `PAYLOAD_HASH_MISMATCH`, `PREV_CHAIN_HASH_MISMATCH`, `CHAIN_HASH_MISMATCH`, `SEQUENCE_GAP`, `SNAPSHOT_NOT_FOUND`, `MALFORMED_SNAPSHOT`, `VERIFY_RANGE_INVALID`. Check `valid` and the failure code, not HTTP status alone.

## Hashing and persistence

`src/lib/canonicalize.ts` recursively sorts object keys using JavaScript `.sort()`, preserves array order, and uses `JSON.stringify`; hashes consume UTF-8 bytes. Its comment describes RFC 8785 principles and explicitly recommends a dedicated library for strict compliance. Do not claim certified/full JCS compliance or use a different serializer without compatibility tests.

`payload_hash = SHA-256(canonical(state_payload))`.

`chain_hash = SHA-256(sequence as 8-byte signed big-endian integer || 32-byte payload_hash || 32-byte previous chain_hash)`. The first hash calculation uses 32 zero bytes for the previous hash; the first stored `prev_chain_hash` is null. Sources: `src/lib/hash.ts`, `src/lib/verification.ts`.

The payload hash does **not** cover envelope `evidence_ref`, `evidence_type`, timestamps, source metadata, or correlation ID. Put decision-relevant provenance inside `state_payload` when it must participate in payload integrity checking. Verification compares against stored hashes, with no independent trust anchor/signature established by this inspection. It cannot prove upstream truth, business correctness, completeness, or execution.

PostgreSQL stores JSONB, binary hashes, and envelope columns. An UPDATE/DELETE prevention trigger protects snapshots in ordinary database operation (`migrations/001_create_snapshots.sql`); privileged bypass is outside that guarantee. Optional Evidence Lanes are TypeScript/reference shapes, not Core-enforced payload schemas (`src/types/index.ts`, `examples/evidence-lanes-decision-audit.json`).

## CLI

`package.json` maps the `statemirror` executable to `dist/cli.js`. In a separately prepared, built Core checkout, equivalent verified invocation is `node dist/cli.js ...` from that checkout. Do not assume a published npm installation command.

```text
statemirror inspect --snapshot-id <snapshot_id> --json --pretty
statemirror verify --snapshot-id <snapshot_id> --json
statemirror verify --from-sequence 1 --to-sequence 2 --json
statemirror export --snapshot-id <snapshot_id> --include-verification --pretty
statemirror export --from-sequence 1 --to-sequence 2 --include-verification --output evidence-export.json
```

The CLI queries PostgreSQL directly, not HTTP or an export file. It uses `loadConfig()`, which currently requires `DATABASE_URL`, `READ_API_KEYS`, and `WRITE_API_KEYS` even though CLI queries do not authenticate with those API keys. This is stricter than `docs/cli.md`'s operational description. Migrations and database access are required. `verify` currently writes the verification result without setting a failing exit code for `valid: false`; inspect/export also do not universally signal integrity failure through exit status. Automation must parse `valid`. Sources: `src/cli.ts`, `src/config.ts`, `docs/cli.md`, `examples/verification-cli-commands.md`.

## Inspected test coverage

`tests/smoke.test.ts`: creation/replay/conflict, ID/reference retrieval, missing key, invalid service key, range verification; these tests skip when no server is available. `tests/verification.test.ts`: valid/tampered payloads, chain/predecessor mismatch, gaps, missing records, invalid range. `tests/cli.test.ts`: parser, formatting, export shapes, optional lane detection. Tests were read; no Core service, database, migration, or Core test suite was run in Pass 1.
