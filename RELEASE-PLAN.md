# v0.2.0 release plan

## Candidate status

`0.2.0-rc.2` is a controlled public prerelease candidate. The public repository was created from a clean initial export. Its first CI run found a Windows-versus-POSIX line-ending mismatch in source checksum verification. After LF normalization and `.gitattributes` were added, Linux and macOS exposed a verifier assumption that Git metadata cannot be present at the source root. The verifier now has an explicit option that accepts metadata only when it resolves to the checked-out repository root. Its default still rejects Git history in a clean export. The corrected source passed Windows, Linux and macOS CI on pull request #1 and again on merge commit `24df257a92899b793318f0d7ab9c37ba2ddfb321` in workflow run [50546148098](https://github.com/simplestates/statemirror-agent-skills/actions/runs/50546148098). Canonical skill instructions, references, helper scripts and the StateMirror Core contract remain unchanged from rc.1. Stable `0.2.0` and website deployment remain unpublished.

## RC2 review and release gates

1. Review the 52-file allowlisted source export and its `SOURCE-SHA256SUMS`. Confirm the public repository scope and license.
2. Preserve the OpenAI submission-source ZIP and the owner-confirmed uploaded v0.1.0 ZIP in private release records. Neither belongs in the public skill repository.
3. Keep the public repository seeded only from the reviewed source export with a clean initial history. Require Windows, Linux and macOS CI before changes merge to `main`.
4. Anonymous public-branch preview, discovery and installation passed with GitHub CLI 2.102.0. Vercel Skills CLI 1.9.0 public-source copy, listing, current-version update check and removal passed from its cached binary. GitHub CLI forced refresh also restored a synthetic local edit. The tag-pinned GitHub CLI install remains pending until the RC tag exists. An upstream update between two public versions and npm-registry bootstrap through `npx` remain unverified. GitHub CLI has no uninstall command, so its disposable install was removed by deleting only the skill folder.
5. Complete the shared acceptance cases on every available live host and record exact agent version, surface, OS, scope, skill digest, prompts, transcripts, reference/script access and generated behavior. Keep unavailable, blocked and not-tested states explicit.
6. Resolve Codex reference/script access under normal host permissions. The current managed execution environment blocks Codex app-server initialization at state-database access. Do not broaden sandbox or execution permissions to work around this failure.
7. Source-export checks, helper regressions, archive integrity, checksum validation and deterministic skill rebuild checks passed in the Windows, Linux and macOS CI matrix. Rebuild the final release assets after any approved documentation update, verify their checksums and compare the tag-pinned install after publication.
8. Open and review the website patch against the same production-main baseline. Keep `/plugin` and its ChatGPT listing intact. Merge and deploy only after separate authorization.

## Progressively verified stable distribution

After RC2 gates pass, publish the first public candidate tag as a prerelease with checksums and the compatibility report. Test the tag anonymously from clean machines before promoting it. Stable `v0.2.0` may follow once the public install/update/removal path and all claimed runtime rows have supporting evidence, required OS CI has passed, and no skill/Core behavior changed without regression evidence.

Compatibility remains row-specific. A stable package may identify an agent as structurally compatible while its runtime behavior is unverified, but the release notes and website must preserve that distinction. Add additional hosts only after verifying their current specification, install path and actual runtime behavior. The installed skill remains guidance only and never installs or runs Core.

