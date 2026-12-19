# Changelog

## 0.2.0-rc.2

Prepared a clean-room Agent Skills source export and deterministic skill archive for controlled public prerelease distribution. Added cross-platform CI for Windows, Linux and macOS, a shared agent acceptance suite, and separate structural, installation and runtime compatibility reporting. Pinned CI actions to verified immutable commits, added Apache-2.0 attribution, and normalized exported text to LF with repository attributes so source checksums remain stable across operating systems. CI explicitly allows Git metadata only for the checked-out repository root while the default source verifier continues rejecting it in a clean export. The skill instructions, references, helper scripts and StateMirror Core contract remain unchanged from rc.1.

The published OpenAI plugin `0.1.0` remains a separate historical artifact. Stable `0.2.0` is not included in this prerelease.
