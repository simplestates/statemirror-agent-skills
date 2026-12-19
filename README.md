# StateMirror Developer Skill

The canonical public source is [`simplestates/statemirror-agent-skills`](https://github.com/simplestates/statemirror-agent-skills). It provides decision-evidence integration guidance for AI coding agents while keeping decisions and actions application-owned.

## Release status

Version `v0.2.0-rc.2` is available as a controlled [GitHub prerelease](https://github.com/simplestates/statemirror-agent-skills/releases/tag/v0.2.0-rc.2), with release assets and SHA-256 checksums. Stable `v0.2.0` has not been released. Installation checks do not establish agent runtime compatibility.

## Install

A tagged, anonymous project installation with GitHub CLI 2.102.0 was verified for Codex. The `gh skill` commands are a preview feature.

```sh
gh skill install simplestates/statemirror-agent-skills instrument-decision-evidence --agent codex --scope project --pin v0.2.0-rc.2
```

See [installation instructions](docs/installation.md) for manual installation, checksum verification, updates, removal and tested limitations.

## What it does

The single canonical skill is `skills/instrument-decision-evidence/`. It helps developers review and implement decision-evidence capture around application-owned decisions. State is read, the application decides, selected evidence is captured, then the application acts or returns its denial.

The skill does not install or run StateMirror Core, capture agent actions automatically, or authorize application behavior. It prohibits credentials and direct derivatives. If consulted facts or capture-failure policy are unknown, it stops at a non-executable proposal. A receipt does not establish authorization or successful execution.

## Compatibility

Project paths and package structure are documented for Codex, Claude Code, Cursor, Google Antigravity, Gemini CLI and GitHub Copilot. The tagged GitHub CLI install, file layout, listing, pin behavior and removal path were checked for Codex. No live agent acceptance test has verified activation, reference loading or skill-guided responses on any of the six agents. See the [compatibility matrix](docs/compatibility.md) for separate structural, installation and runtime status.

## Requirements

Installing or loading the skill does not require Node.js. Running the bundled JavaScript submission helper requires Node.js 18 or newer with global fetch. Actual evidence submission separately requires a configured StateMirror Core instance and application-owned capture policy. Loading the skill does not automatically execute its scripts.

See [security boundaries](docs/security-boundaries.md) and the [release plan](RELEASE-PLAN.md) for safeguards and stable-release gates. The published OpenAI plugin v0.1.0 remains a separate artifact. This repository does not include its plugin manifest, logos or marketplace package.
