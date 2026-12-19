# Installation

The canonical source repository is [`simplestates/statemirror-agent-skills`](https://github.com/simplestates/statemirror-agent-skills). Version `0.2.0-rc.2` is a controlled prerelease. Check the [Releases page](https://github.com/simplestates/statemirror-agent-skills/releases) for current asset availability and checksums. Stable `0.2.0` has not been released. Public installation status is reported separately from runtime compatibility below.

## Manual installation

Download the release archive from GitHub Releases when available, verify its SHA-256 against `SHA256SUMS`, extract it, and copy the complete `instrument-decision-evidence` folder into a host-supported location. Preserve `references/` and `scripts/`. Reload the host or open a fresh session. Manual copy requires no Node.js.

| Agent | Project path | Personal path | Runtime state |
| --- | --- | --- | --- |
| Codex | `.agents/skills` | `~/.agents/skills` | Discovery and runtime limitations are in `compatibility.md`. |
| Claude Code | `.claude/skills` | `~/.claude/skills` | Runtime not verified. |
| Cursor | `.agents/skills` via the established installer mapping | Personal path not verified from current Cursor documentation | Runtime not verified. Cursor 2.4 release notes confirm editor/CLI support. |
| Antigravity | `.agents/skills` | `~/.gemini/config/skills` or `~/.agents/skills` | Runtime not verified. |
| Gemini CLI | `.gemini/skills` or `.agents/skills` | `~/.gemini/skills` or `~/.agents/skills` | Runtime not verified. |
| GitHub Copilot | `.github/skills`, `.agents/skills` or `.claude/skills` | `~/.copilot/skills` or `~/.agents/skills` | Runtime not verified across Copilot surfaces. |

Verify exact paths with the current host documentation and matrix before installation. For WSL, containers and remote sessions, files must be visible to the agent process.

## Established installers

GitHub CLI `gh skill` is a preview installer. The pinned command below targets the public RC2 tag. Its installation status is recorded only after an anonymous installation test succeeds.

```sh
gh skill install simplestates/statemirror-agent-skills instrument-decision-evidence --agent codex --scope project --pin v0.2.0-rc.2
```

The Vercel Skills CLI supports GitHub-source installation. The command below targets the canonical skill. Its installation status is recorded only after an anonymous installation test succeeds.

```sh
npx skills add simplestates/statemirror-agent-skills --skill instrument-decision-evidence --agent codex --copy --yes
```

Neither command has been verified against this repository. Vercel CLI 1.9.0 local copy and removal passed. GitHub CLI 2.102.0 local install/list/resource access and manual removal passed. Both local-source update tests failed to refresh a modified skill. GitHub CLI supports update but has no uninstall subcommand, so remove a project installation by deleting only that skill's directory. Public-source lifecycle tests are release gates. Use commands and agent mappings confirmed by the current [GitHub CLI skill manual](https://cli.github.com/manual/gh_skill_install) and [Vercel Skills CLI documentation](https://github.com/vercel-labs/skills).

## Runtime and removal

The helper uses Node.js built-ins and global `fetch`, available in Node.js 18 or newer. Node.js 24 is tested and recommended. Running Vercel Skills CLI 1.9.0 requires Node.js 22.20 or newer. Manual installation and GitHub CLI do not require Node.js. Installing or loading the skill does not run its scripts. Remove a manual installation by deleting only the skill folder from the scope used. Installer-specific behavior may vary by version.
