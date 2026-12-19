# v0.2.0 release plan

## Candidate status

`0.2.0-rc.2` is a controlled public prerelease candidate. The public repository was created from a clean initial export. Its first CI run found a Windows-versus-POSIX line-ending mismatch in source checksum verification. After LF normalization and `.gitattributes` were added, Linux and macOS exposed a verifier assumption that Git metadata cannot be present at the source root. The verifier now has an explicit option that accepts metadata only when it resolves to the checked-out repository root. Its default still rejects Git history in a clean export. The updated revision must pass the full Windows, Linux and macOS matrix before the prerelease is published. Canonical skill instructions, references, helper scripts and the StateMirror Core contract remain unchanged from rc.1. Stable `0.2.0` and website deployment remain unpublished.

## RC2 review and release gates

1. Review the 52-file allowlisted source export and its `SOURCE-SHA256SUMS`. Confirm the public repository scope and license.
2. Preserve the OpenAI submission-source ZIP and the owner-confirmed uploaded v0.1.0 ZIP in private release records. Neither belongs in the public skill repository.
3. Keep the public repository seeded only from the reviewed source export with a clean initial history. Require Windows, Linux and macOS CI before changes merge to `main`.
4. Validate anonymous repository discovery, preview and installation with GitHub CLI and Vercel Skills CLI. Verify full resource copies, pinned versions, update behavior and uninstall/removal in disposable projects. Local-source updates from both installers did not refresh the installed skill during current testing.
5. Complete the shared acceptance cases on every available live host and record exact agent version, surface, OS, scope, skill digest, prompts, transcripts, reference/script access and generated behavior. Keep unavailable, blocked and not-tested states explicit.
6. Resolve Codex reference/script access under normal host permissions. The current managed execution environment blocks Codex app-server initialization at state-database access. Do not broaden sandbox or execution permissions to work around this failure.
7. Require all source-export checks, helper regressions, archive integrity, checksum validation and deterministic rebuild checks to pass. Obtain successful CI runs on Windows, Linux and macOS before the RC2 release is published.
8. Open and review the website patch against the same production-main baseline. Keep `/plugin` and its ChatGPT listing intact. Merge and deploy only after separate authorization.

## Progressively verified stable distribution

After RC2 gates pass, publish the first public candidate tag as a prerelease with checksums and the compatibility report. Test the tag anonymously from clean machines before promoting it. Stable `v0.2.0` may follow once the public install/update/removal path and all claimed runtime rows have supporting evidence, required OS CI has passed, and no skill/Core behavior changed without regression evidence.

Compatibility remains row-specific. A stable package may identify an agent as structurally compatible while its runtime behavior is unverified, but the release notes and website must preserve that distinction. Add additional hosts only after verifying their current specification, install path and actual runtime behavior. The installed skill remains guidance only and never installs or runs Core.

