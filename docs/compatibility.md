# Compatibility status

Compatibility claims are separated into structural compatibility, installer verification and live runtime verification. This report is for public prerelease `v0.2.0-rc.2`. Structural compatibility means the documented skill layout can hold the package. Installer verification means a named installer copied and listed it. Live runtime verification requires a session in the named agent that activates the skill, loads its references, safely runs the helper and follows its behavioral boundaries.

| Agent and surface | Structural compatibility | Installation verification | Live runtime verification |
| --- | --- | --- | --- |
| OpenAI Codex CLI and IDE | Project `.agents/skills` and user `~/.agents/skills` locations are documented by Codex. | Anonymous install from the public tag succeeded with GitHub CLI 2.102.0. `gh skill list` found the skill and the install contained `SKILL.md`, five references and two scripts. Pinned update was correctly skipped. An explicit `--unpin --force` refresh selected `main`, which pointed to the same commit as the tag. Removal was verified by deleting only the installed skill folder. | Full acceptance is not verified. Earlier Codex CLI 0.171.0-alpha.13 discovery and two narrow prompt checks did not establish reference or script access. CLI 0.179.0-alpha.5.1 could not initialize in the managed environment because Codex could not access its state database. |
| Claude Code | Project `.claude/skills` and user `~/.claude/skills` are documented by Claude Code. | Installer copy and path checks passed in a disposable project. No live Claude Code session was used. | Not verified. |
| Cursor | Cursor 2.4 release notes confirm Agent Skills support. Current Cursor-authored documentation for an exact install path was not available during this review. | Installer copy to `.agents/skills` was checked. This does not establish Cursor discovery. | Not verified. |
| Google Antigravity | Documented project `.agents/skills` and user paths were structurally checked. | Installer copy and path checks passed in a disposable project. | Not verified. |
| Gemini CLI | Documented `.gemini/skills` and shared `.agents/skills` locations were structurally checked. | Installer copy and path checks passed in a disposable project. | Not verified. |
| GitHub Copilot surfaces | Documented project `.github/skills`, `.agents/skills` and `.claude/skills` locations were structurally checked. | Installer copy and path checks passed. This does not verify any Copilot host. | Not verified for Copilot CLI, GitHub.com coding agent, VS Code, Visual Studio or JetBrains. |
| Cline, OpenCode, Windsurf/Cascade | Experimental layout references only. | Not verified against a public repository. | Not verified. Not advertised as supported. |

## Public installer tests

GitHub CLI 2.102.0 preview commands were tested anonymously against the public repository. The pinned RC install command succeeded. `gh skill update --all --force` left the pinned install unchanged. `gh skill update --all --unpin --force` refreshed it to `main`. Both `main` and `v0.2.0-rc.2` resolved to commit `b7aa91216805ecba44a61a31560caf647cc3d957`, so a content update between two different published versions has not been tested. GitHub CLI skill commands are a preview feature and have no uninstall subcommand. Removal was checked by deleting only the installed skill directory.

The cached Vercel Skills CLI 1.9.0 installed the public GitHub source in copy mode, listed it, reported it current and removed it. Its npm `npx` bootstrap could not be tested because the environment could not reach `registry.npmjs.org`. A cross-version public update has not been tested. Earlier local-source update probes are separate from these public-source results and do not change the findings above.

The helper was executed from the installed skill with Node.js and an injected synthetic transport. A safe synthetic payload produced the expected request. Nested credential evidence was rejected before transport. This verifies the helper and installed files in a controlled test, not execution by a coding agent. No production evidence or customer credentials were used.

## Agent Skills structure and sources

The canonical folder follows the current [Agent Skills specification](https://agentskills.io/specification). It has valid required `name` and `description` frontmatter, matching directory identity, skill-root-relative resource links and optional `references/` and `scripts/` directories. The shared acceptance cases in `tests/agent-acceptance/` are scripted scenarios. Passing those checks does not establish live runtime compatibility.

Host documentation checked for this report includes [Codex](https://developers.openai.com/codex/skills), [Claude Code](https://code.claude.com/docs/en/skills), [Cursor 2.4](https://cursor.com/changelog/2-4), [Antigravity](https://antigravity.google/docs/skills/), [Gemini CLI](https://geminicli.com/docs/cli/skills/), [GitHub Copilot](https://docs.github.com/en/copilot/concepts/customizations/agent-skills), and [GitHub CLI](https://cli.github.com/manual/gh_skill). Filesystem and installer checks do not establish agent runtime behavior.
