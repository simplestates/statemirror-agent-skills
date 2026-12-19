# Installation

The canonical public source is [simplestates/statemirror-agent-skills](https://github.com/simplestates/statemirror-agent-skills). Version **v0.2.0-rc.2** is a controlled prerelease. [Release assets and checksums](https://github.com/simplestates/statemirror-agent-skills/releases/tag/v0.2.0-rc.2) are available. Stable v0.2.0 has not been released. Installation and filesystem checks do not establish live-agent runtime compatibility. See the [compatibility report](compatibility.md).

## Verified GitHub CLI install

The anonymous, tag-pinned Codex project install, listing and installed file layout were verified with GitHub CLI 2.102.0. The gh skill commands are a preview feature.

    gh skill install simplestates/statemirror-agent-skills instrument-decision-evidence --agent codex --scope project --pin v0.2.0-rc.2

The installed directory contained SKILL.md, all five references and both scripts. Installation does not execute the scripts. GitHub CLI has no uninstall command. Remove the installation by deleting only .agents/skills/instrument-decision-evidence from the project where it was installed.

For the tested install, gh skill update --all --force kept the pinned version. gh skill update --all --unpin --force refreshed it to main. At test time main and v0.2.0-rc.2 resolved to the same commit, so an update between different published versions has not been tested. Reinstall the pinned command to return to the RC tag.

## Vercel Skills CLI

The cached Vercel Skills CLI 1.9.0 installed the public GitHub source in copy mode, listed it, reported it current and removed it. Its npm npx bootstrap was not tested because registry access was unavailable. With npm registry access, the documented command is:

    npx skills add simplestates/statemirror-agent-skills --skill instrument-decision-evidence --agent codex --copy --yes

The public update check found no upstream revision change. A cross-version update is unverified. Removal with the CLI was verified using skills remove instrument-decision-evidence --yes. See [Vercel Skills CLI](https://github.com/vercel-labs/skills).

## Manual installation

Download statemirror-skill-0.2.0-rc.2.zip and SHA256SUMS from the [RC2 release](https://github.com/simplestates/statemirror-agent-skills/releases/tag/v0.2.0-rc.2). Verify the ZIP checksum before extracting. On Windows, use Get-FileHash statemirror-skill-0.2.0-rc.2.zip -Algorithm SHA256 and compare the result with the matching entry in SHA256SUMS. On Linux or macOS, use sha256sum -c SHA256SUMS from the directory containing the checksum file and ZIP.

Copy the complete instrument-decision-evidence directory to a path the selected agent officially scans. Keep SKILL.md, references/ and scripts/ together. Start a fresh agent session or reload the project.

| Agent | Project skill path | Personal skill path | Verification |
| --- | --- | --- | --- |
| OpenAI Codex | .agents/skills/ | ~/.agents/skills/ | Public tagged install verified. Full runtime acceptance not verified. |
| Claude Code | .claude/skills/ | ~/.claude/skills/ | Structural path and copy checks only. Runtime not verified. |
| Cursor | .agents/skills/ where supported | Not verified | Agent Skills support is documented in Cursor 2.4 release notes. Exact path and runtime remain unverified. |
| Google Antigravity | .agents/skills/ | Not verified | Structural path and copy checks only. Runtime not verified. |
| Gemini CLI | .gemini/skills/ or .agents/skills/ | ~/.gemini/skills/ | Structural path and copy checks only. Runtime not verified. |
| GitHub Copilot | .github/skills/ or .agents/skills/ | ~/.copilot/skills/ | Structural path and copy checks only. Copilot surfaces not runtime verified. |

Follow each host's current documentation for its supported discovery path and precedence. In WSL, containers and remote development, the files must be visible to the agent process. See the [compatibility matrix](compatibility.md) before describing any host as runtime supported.

## Runtime requirements and removal

Manual installation and GitHub CLI installation do not require Node.js. Running the bundled JavaScript helper requires Node.js 18 or newer with global fetch. Node.js 24 is tested in CI. The cached Vercel CLI 1.9.0 environment required Node.js 22.20 or newer. Loading the skill does not automatically execute its scripts.

Remove a manual installation by deleting only the installed instrument-decision-evidence folder from the project or user-level skill directory. If the skill was copied to more than one supported location, remove each copy individually. Actual evidence submission separately requires a configured StateMirror Core instance and application-owned capture policy. The published OpenAI plugin v0.1.0 remains a separate artifact.
