# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-23

### Added

- Project-scoped handoff store with `INDEX.md`, optional `ARCHIVE.md`, and per-project
  `project.txt` metadata.
- `projkey.mjs` helper that derives a deterministic project key from the git repository identity
  (remote URL normalized, root commit, or canonical path fallback) and manages the project folder.
- `branchguard.mjs` CLI to check, claim, update, release, and list per-session branch claims, with
  TTL expiry and structured JSON output.
- Branch-guard workflow in the skill: claim the intended branch before editing, resolve conflicts
  with the user, and release or pause the claim when saving a handoff.
- Optional OpenCode V2 plugin (`handoff-branchguard`) that guards write/edit/patch tools and
  branch-changing git commands, turns conflicts into permission prompts, and notifies sessions
  whose claims are affected.
- Optional OpenCode commands `/handoff` and `/resume`.
- Test suite covering the branch-guard CLI, the project key helper, and the OpenCode plugin.

[1.0.0]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v1.0.0
