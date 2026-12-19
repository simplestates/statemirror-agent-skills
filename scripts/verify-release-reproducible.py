#!/usr/bin/env python3
"""Build twice and verify byte-identical skill archives and checksums."""

from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import runpy
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
builder = runpy.run_path(str(ROOT / 'scripts' / 'build-skill-release.py'))['build']
with TemporaryDirectory(prefix='statemirror-repro-') as temp:
    first = Path(temp) / 'first'
    second = Path(temp) / 'second'
    builder(first)
    builder(second)
    a = {p.name: p.read_bytes() for p in first.iterdir()}
    b = {p.name: p.read_bytes() for p in second.iterdir()}
    assert a.keys() == b.keys(), 'release outputs differ'
    assert a == b, 'release bytes are not reproducible'
    archive_name = next(name for name in a if name.endswith('.zip'))
    with ZipFile(first / archive_name) as archive:
        assert archive.testzip() is None, 'ZIP integrity check failed'
        actual = {name: archive.read(name) for name in archive.namelist()}
    skill_root = ROOT / 'skills' / 'instrument-decision-evidence'
    expected = {
        f'instrument-decision-evidence/{path.relative_to(skill_root).as_posix()}': path.read_bytes()
        for path in skill_root.rglob('*') if path.is_file()
    }
    expected['LICENSE'] = (ROOT / 'LICENSE').read_bytes()
    assert actual == expected, 'archive contents differ from the canonical skill tree'
    sum_line = (first / 'SHA256SUMS').read_text(encoding='ascii').strip()
    digest, listed = sum_line.split('  ', 1)
    assert listed == archive_name and digest == sha256(a[archive_name]).hexdigest(), 'SHA256SUMS mismatch'
    extracted = Path(temp) / 'extracted'
    with ZipFile(first / archive_name) as archive:
        archive.extractall(extracted)
    helper_url = (extracted / 'instrument-decision-evidence' / 'scripts' / 'safe-submit.mjs').as_uri()
    validator_url = (extracted / 'instrument-decision-evidence' / 'scripts' / 'validate-evidence.mjs').as_uri()
    js_test = f"""
      import assert from 'node:assert/strict';
      const {{ safeSubmitSnapshot }} = await import({helper_url!r});
      const {{ serializeValidatedEvidence }} = await import({validator_url!r});
      const candidateEvidence = {{ evidence_ref: 'release-test:1', evidence_type: 'release_test', captured_at: '2026-01-01T00:00:00Z', state_payload: {{ decision: 'allowed' }} }};
      const expected = serializeValidatedEvidence(candidateEvidence);
      let calls = 0;
      const response = await safeSubmitSnapshot({{ baseUrl: 'https://core.invalid', writeKey: 'synthetic-write-key', idempotencyKey: 'synthetic-operation-1', candidateEvidence, fetchFn: async (url, init) => {{ calls++; assert.equal(url.href, 'https://core.invalid/v1/snapshots'); assert.equal(init.body, expected); assert.equal(init.headers['Idempotency-Key'], 'synthetic-operation-1'); return {{ status: 201, json: async () => ({{ snapshot_id: 'synthetic-receipt' }}) }}; }} }});
      assert.equal(response.snapshot_id, 'synthetic-receipt');
      await assert.rejects(() => safeSubmitSnapshot({{ baseUrl: 'https://core.invalid', writeKey: 'synthetic-write-key', idempotencyKey: 'synthetic-operation-2', candidateEvidence: {{ ...candidateEvidence, state_payload: {{ password: 'synthetic-secret' }} }}, fetchFn: async () => {{ calls++; throw new Error('unsafe transport reached'); }} }}));
      assert.equal(calls, 1, 'invalid evidence must make zero additional transport submissions');
    """
    subprocess.run(['node', '--input-type=module', '-e', js_test], check=True, capture_output=True, text=True)
    print('Extracted helper execution passed with injected transport and zero unsafe submissions.')
    for name, data in a.items():
        print(f'{name}  {sha256(data).hexdigest()}')
print('Reproducible release build verified.')
