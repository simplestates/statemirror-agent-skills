import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const skill = new URL('../skills/instrument-decision-evidence/', import.meta.url);

test('loading the bundled modules performs no submission or CLI output', () => {
  const script = `
    globalThis.fetch = () => { throw new Error('unexpected submission on import'); };
    await import(${JSON.stringify(new URL('scripts/safe-submit.mjs', skill).href)});
    await import(${JSON.stringify(new URL('scripts/validate-evidence.mjs', skill).href)});
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});
