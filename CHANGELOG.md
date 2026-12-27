# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-12-27

### Added

- `retro.mjs`: backfill project-scoped handoff notes from existing OpenCode sessions (root sessions
  by default, `--all` for subagents), with `ledger.json`, `ARCHIVE.md`, `INDEX.md`, optional
  `--since`/`--until`/`--session`/`--limit`, idempotent re-runs, `--force`, and `--source json
  --input <file-or-dir>` for offline fixtures/tests.
- Secret redaction for retro/polish pipelines (private keys, API/SMTP/bearer tokens, labelled
  secrets, e-mails, CPF, CNPJ) and relative-path sanitization; notes store structured extracts, not
  raw transcripts.
- `polish.mjs`: opt-in LLM polish of goal, summary, decisions, pending items, themes, status and a
  title suggestion using redacted extracts only; resumable, concurrent and with deterministic
  fallbacks preserved in `ledger.json`.
- `title-sessions.mjs`: evaluate every session's title, group into `rename` (necessary),
  `suggested` (optional) and `keep`, write `rename-plan.md`/`title-proposals.json`, apply approved
  renames via OpenCode `PATCH /api/session/{id}` with dry-run, grouping/ids filters, reversible
  `title-changes.jsonl` log and matching note filename migration.
- `timeline.mjs`: narrative timeline by day with filters, self-contained HTML, Markdown and JSON.
- `graph.mjs`: local constellation graph of sessions, files/specs, skills, parent/fork lineage and
  inferred continuations; interactive canvas HTML, Mermaid, JSON, `--around` focused view and file
  cap/all-files options.
- `heatmap.mjs`: effort-by-topic/period heatmap plus rework files touched by 2+ root sessions.
- `threads.mjs`: open threads extracted from pending items, inferred later sessions, HTML board and
  `--resume <thread-id>` pre-flight briefing.
- `brief.mjs`: artifact/topic dossier ("git blame of intent") with past decisions, pending items and
  files before editing.
- `digest.mjs`: weekly/monthly retrospective of deliveries, decisions, open threads, rework and
  failures, with optional LLM narrative.
- `ask.mjs`: offline keyword search over notes + ledger with citations and timeline-like filters.
- Optional OpenCode commands for `/retro`, `/timeline`, `/graph`, `/ask` and `/digest`.
- Tests covering retro extraction/redaction/idempotency, title planning and all notebook views.

### Changed

- `SKILL.md` and `README.md` document the Retro workflow, Rename workflow, ledger layout and
  notebook views/queries.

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

[1.0.1]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v1.0.1
[1.0.0]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v1.0.0
