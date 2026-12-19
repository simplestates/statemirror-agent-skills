"""Exercise the pinned Vercel Skills CLI against a local skill source."""

import argparse
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory


NAME = 'instrument-decision-evidence'
AGENTS = ('codex', 'claude-code', 'cursor', 'antigravity', 'antigravity-cli', 'gemini-cli', 'github-copilot')


def file_map(directory):
    return {path.relative_to(directory): path.read_bytes() for path in directory.rglob('*') if path.is_file()}


def smoke(cli, source):
    with TemporaryDirectory(prefix='SM CLI ') as temporary:
        project = Path(temporary)
        env = {**os.environ, 'DISABLE_TELEMETRY': '1'}

        def run(*args):
            result = subprocess.run(
                ['node', str(cli), *args], cwd=project, env=env,
                capture_output=True, encoding='utf-8', timeout=30,
            )
            if result.returncode:
                raise RuntimeError(result.stderr or result.stdout)
            return result.stdout

        assert run('--version').strip() == '1.9.0'
        assert NAME in run('add', str(source), '--list')
        result = json.loads(run('add', str(source), '--skill', NAME, '--agent', *AGENTS, '--copy', '--yes', '--json'))
        assert len(result) == 1 and result[0]['status'] == 'installed', result
        expected = file_map(source / 'skills' / NAME)
        for parent in ('.agents', '.claude'):
            installed = project / parent / 'skills' / NAME
            assert file_map(installed) == expected, installed
            assert not installed.is_symlink()
        run('remove', NAME, '--yes')
        assert not any(project.rglob('SKILL.md')), 'The installer left a skill behind'
        print(f'Skills CLI 1.9.0 listed, copied and removed {NAME} ({len(expected)} source files)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cli', type=Path, required=True, help='Path to the installed skills/bin/cli.mjs')
    parser.add_argument('--source', type=Path, default=Path(__file__).resolve().parents[1], help='Repository or exported source directory')
    arguments = parser.parse_args()
    smoke(arguments.cli.resolve(strict=True), arguments.source.resolve(strict=True))
