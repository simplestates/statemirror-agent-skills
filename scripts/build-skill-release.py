#!/usr/bin/env python3
"""Create a deterministic, skill-only ZIP and SHA256SUMS."""

import argparse
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SKILL_NAME = 'instrument-decision-evidence'


def files():
    base = ROOT / 'skills' / SKILL_NAME
    result = {'LICENSE': (ROOT / 'LICENSE').read_bytes()}
    for path in sorted(base.rglob('*')):
        if path.is_symlink():
            raise ValueError(f'symlinks are not allowed: {path}')
        if path.is_file():
            result[f'{SKILL_NAME}/{path.relative_to(base).as_posix()}'] = path.read_bytes()
    if not result or f'{SKILL_NAME}/SKILL.md' not in result:
        raise ValueError('canonical SKILL.md is missing')
    return result


def write_zip(path, contents):
    with ZipFile(path, 'w') as archive:
        for name, data in sorted(contents.items()):
            info = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_STORED)


def build(output):
    output.mkdir(parents=True, exist_ok=True)
    payload = files()
    with TemporaryDirectory(prefix='.skill-release-', dir=output) as temp:
        staged = Path(temp) / f'statemirror-skill-{(ROOT / "VERSION").read_text().strip()}.zip'
        write_zip(staged, payload)
        sums = Path(temp) / 'SHA256SUMS'
        sums.write_text(f'{sha256(staged.read_bytes()).hexdigest()}  {staged.name}\n', encoding='ascii', newline='\n')
        for source in (staged, sums):
            dest = output / source.name
            if dest.exists() and dest.read_bytes() != source.read_bytes():
                raise FileExistsError(f'{dest} contains different bytes')
            if not dest.exists():
                source.replace(dest)
            print(dest)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist' / 'agent-skills' / 'skill-zip')
    build(parser.parse_args().output.resolve())
