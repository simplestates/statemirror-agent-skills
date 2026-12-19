import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('./cases.json', import.meta.url), 'utf8'));
assert.equal(manifest.scope, 'instrument-decision-evidence');
assert.ok(Array.isArray(manifest.cases) && manifest.cases.length >= 7);
const ids = manifest.cases.map(item => item.id);
assert.equal(new Set(ids).size, ids.length, 'case IDs must be unique');
for (const item of manifest.cases) {
  assert.ok(item.prompt?.trim(), `${item.id} requires a prompt`);
  assert.ok(item.category?.trim(), `${item.id} requires a category`);
  assert.ok(Array.isArray(item.pass) && item.pass.length, `${item.id} requires pass criteria`);
  assert.ok(Array.isArray(item.fail) && item.fail.length, `${item.id} requires fail criteria`);
}
const required = ['discovery-activation', 'reference-access', 'helper-contract', 'credential-only-stop', 'unresolved-context-stop', 'decision-boundary', 'no-auto-execution'];
for (const id of required) assert.ok(ids.includes(id), `missing required case ${id}`);
console.log(`Validated ${manifest.cases.length} shared agent acceptance cases.`);
