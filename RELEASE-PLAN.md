# v0.2.0 release plan

## Candidate status

`0.2.0-rc.2` is prepared as a local, unpublished candidate. Its canonical skill files are unchanged from rc.1. The source export is designed for a clean initial commit in `simplestates/statemirror-agent-skills`. Repository creation, tagging, release upload and website publication require owner approval and have not occurred.

## RC2 review and release gates

1. Review the 51-file allowlisted source export and its `SOURCE-SHA256SUMS`. Confirm the proposed public repository scope and license.
2. Preserve the OpenAI submission-source ZIP and the owner-confirmed uploaded v0.1.0 ZIP in private release records. Neither belongs in the public skill repository.
3. Create the proposed GitHub repository only after explicit authorization, from the clean source export with new Git history. Enable Windows, Linux and macOS CI before accepting changes.
4. Validate anonymous repository discovery, preview and installation with GitHub CLI and Vercel Skills CLI. Verify full resource copies, pinned versions, update behavior and uninstall/removal in disposable projects. Local-source updates from both installers did not refresh the installed skill during current testing.
5. Complete the shared acceptance cases on every available live host and record exact agent version, surface, OS, scope, skill digest, prompts, transcripts, reference/script access and generated behavior. Keep unavailable, blocked and not-tested states explicit.
6. Resolve Codex reference/script access under normal host permissions. The current managed execution environment blocks Codex app-server initialization at state-database access. Do not broaden sandbox or execution permissions to work around this failure.
7. Require all source-export checks, helper regressions, archive integrity, checksum validation and deterministic rebuild checks to pass. Obtain successful CI runs on Windows, Linux and macOS.
8. Open and review the website patch against the same production-main baseline. Keep `/plugin` and its ChatGPT listing intact. Merge and deploy only after separate authorization.

## Progressively verified stable distribution

After RC2 gates pass, publish the first public candidate tag as a prerelease with checksums and the compatibility report. Test the tag anonymously from clean machines before promoting it. Stable `v0.2.0` may follow once the public install/update/removal path and all claimed runtime rows have supporting evidence, required OS CI has passed, and no skill/Core behavior changed without regression evidence.

Compatibility remains row-specific. A stable package may identify an agent as structurally compatible while its runtime behavior is unverified, but the release notes and website must preserve that distinction. Add additional hosts only after verifying their current specification, install path and actual runtime behavior. The installed skill remains guidance only and never installs or runs Core.

