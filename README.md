# StateMirror Developer Skill

The canonical source is hosted in [`simplestates/statemirror-agent-skills`](https://github.com/simplestates/statemirror-agent-skills). Version `0.2.0-rc.2` is a prerelease candidate. Check the [GitHub Releases page](https://github.com/simplestates/statemirror-agent-skills/releases) for current asset availability and checksums. Stable `0.2.0` has not been released.

The single canonical skill is `skills/instrument-decision-evidence/`. It helps developers review and implement decision-evidence capture around application-owned decisions. It does not install or run StateMirror Core and does not capture agent actions automatically.

State is read, the application decides, the skill-guided integration captures selected evidence, then the application acts or returns its denial. Credentials and direct derivatives remain prohibited. If consulted facts or capture-failure policy are unknown, the skill stops at a non-executable proposal.

See `docs/installation.md`, `docs/compatibility.md` and `docs/security-boundaries.md`. Installation does not require Node.js. Running the bundled helper requires Node.js 18 or newer with global `fetch`. Node.js 24 is used by CI. Actual submission separately requires a configured StateMirror Core instance and application-owned policy.

See `RELEASE-PLAN.md` for the RC2 and progressively verified stable-release gates.

The published OpenAI plugin remains a separate version `0.1.0` artifact. This export does not contain its plugin manifest, logos or marketplace package.
