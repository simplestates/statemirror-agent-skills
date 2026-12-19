import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillRoot = resolve(root, 'skills/instrument-decision-evidence');
const skillPath = resolve(skillRoot, 'SKILL.md');
const skill = (await readFile(skillPath, 'utf8')).replace(/\r\n/g, '\n');
assert.ok(skill.startsWith('---\n'), 'SKILL.md must start with YAML frontmatter');
const close = skill.indexOf('\n---\n', 4);
assert.notEqual(close, -1, 'frontmatter must close');
const frontmatter = skill.slice(4, close);
const name = frontmatter.match(/^name:\s*([a-z0-9-]+)\s*$/m)?.[1];
const description = frontmatter.match(/^description:\s*(.+)$/m)?.[1];
assert.equal(name, 'instrument-decision-evidence');
assert.ok(name.length <= 64 && !name.startsWith('-') && !name.endsWith('-') && !name.includes('--'), 'Agent Skills name constraints must hold');
assert.ok(description && description.length <= 1024, 'Agent Skills description is required and limited to 1024 characters');
assert.equal(name, skillRoot.split(/[\\/]/).at(-1), 'skill directory must match name');

const refs = [...skill.matchAll(/\]\((references\/[^)#]+)(?:#[^)]+)?\)/g)].map(match => match[1]);
assert.ok(refs.length > 0, 'canonical skill must link to local reference files');
for (const relative of refs) {
  const target = resolve(skillRoot, relative);
  assert.ok(target.startsWith(skillRoot), `resource path escapes skill folder: ${relative}`);
  assert.ok((await stat(target)).isFile(), `missing referenced resource: ${relative}`);
}
for (const required of ['references/boundary-rules.md', 'references/core-interface.md', 'references/evidence-safety.md', 'references/instrumentation-examples.md', 'references/statemirror-architecture.md', 'scripts/safe-submit.mjs', 'scripts/validate-evidence.mjs']) {
  assert.ok((await stat(resolve(skillRoot, required))).isFile(), `missing canonical resource ${required}`);
}
assert.ok(skill.includes('Do not add headings, JSON, suggested fields, sample evidence, conditional alternatives, integration advice, or further explanation.'), 'exact credential gate restriction text is required');
const stopGate = 'Do not store the credential or a direct derivative in StateMirror. Without application decision logic or an explicit list of consulted non-secret facts, I cannot propose a safe evidence payload. Please share that decision context.';
assert.ok(skill.includes(stopGate), 'exact three-sentence credential stop response must remain present');
console.log(`Verified Agent Skills structure and ${refs.length} local reference links.`);
