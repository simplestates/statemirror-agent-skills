#!/usr/bin/env python3
"""Verify the exported source inventory and reject private packaging artifacts."""

from hashlib import sha256
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
manifest = ROOT / 'SOURCE-SHA256SUMS'
seen = set()
for line in manifest.read_text(encoding='ascii').splitlines():
    digest, name = line.split('  ', 1)
    path = PurePosixPath(name)
    if path.is_absolute() or '..' in path.parts or '.git' in path.parts:
        raise SystemExit(f'unsafe manifest path: {name}')
    if name in seen:
        raise SystemExit(f'duplicate manifest path: {name}')
    seen.add(name)
    target = ROOT.joinpath(*path.parts)
    if target.is_symlink() or not target.is_file():
        raise SystemExit(f'missing or non-regular exported file: {name}')
    if sha256(target.read_bytes()).hexdigest() != digest:
        raise SystemExit(f'export checksum mismatch: {name}')

for forbidden in ('plugin.json', 'assets/statemirror-icon-dark.png', 'assets/statemirror-icon-light.png', 'release/baseline/statemirror-0.1.0.zip', '.scratch'):
    if (ROOT / forbidden).exists():
        raise SystemExit(f'private or unrelated artifact present: {forbidden}')
if (ROOT / '.git').exists():
    raise SystemExit('Git history must be initialized separately from this source export')
print(f'Verified {len(seen)} source file checksums and clean-room exclusions.')
