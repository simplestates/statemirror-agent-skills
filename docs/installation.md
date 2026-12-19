# Installation

The canonical source repository is [`simplestates/statemirror-agent-skills`](https://github.com/simplestates/statemirror-agent-skills). Version `0.2.0-rc.2` is a controlled prerelease. Check the [Releases page](https://github.com/simplestates/statemirror-agent-skills/releases) for current asset availability and checksums. Stable `0.2.0` has not been released. Public installation status is reported separately from runtime compatibility below.

## Manual installation

Download `statemirror-skill-0.2.0-rc.2.zip` from [GitHub Releases](https://github.com/simplestates/statemirror-agent-skills/releases), verify its SHA-256 against the accompanying `SHA256SUMS`, extract it, and copy the complete `instrument-decision-evidence` folder into a host-supported location. Preserve `references/` and `scripts/`. Reload the host or open a fresh session. Manual copy requires no Node.js.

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

GitHub CLI `gh skill` is a preview installer. An anonymous project install, listing, preview, forced refresh and manual removal were tested from the public `main` branch. After the prerelease tag is created, use this pinned command and consult the compatibility report for tag-install results.

```sh
gh skill install simplestates/statemirror-agent-skills instrument-decision-evidence --agent codex --scope project --pin v0.2.0-rc.2
```

The Vercel Skills CLI supports GitHub-source installation. Public-source copy installation, listing, an up-to-date check and removal were tested with the cached `skills@1.9.0` binary. The npm-registry `npx` bootstrap could not be tested in this environment, so confirm the current CLI version and registry access when using the command below.

```sh
npx skills add simplestates/statemirror-agent-skills --skill instrument-decision-evidence --agent codex --copy --yes
```

Public-source installation and removal are verified. GitHub CLI forced refresh restored a synthetic local edit from the public source. Vercel Skills CLI found no upstream changes during its update check, so an update between different public revisions remains unverified. The Vercel CLI also did not refresh a modified local-source copy in earlier testing. GitHub CLI has no uninstall subcommand, so remove a project installation by deleting only that skill's directory. Use commands and agent mappings confirmed by the current [GitHub CLI skill manual](https://cli.github.com/manual/gh_skill_install) and [Vercel Skills CLI documentation](https://github.com/vercel-labs/skills).

## Runtime and removal

The helper uses Node.js built-ins and global `fetch`, available in Node.js 18 or newer. Node.js 24 is tested and recommended. Running Vercel Skills CLI 1.9.0 requires Node.js 22.20 or newer. Manual installation and GitHub CLI do not require Node.js. Installing or loading the skill does not run its scripts. Remove a manual installation by deleting only the skill folder from the scope used. Installer-specific behavior may vary by version.
