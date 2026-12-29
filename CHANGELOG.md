# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.7] - 2026-12-29

### Added

- **Search operators, facets, preview and Load more**:
  - Operators `project:`, `type:`, `branch:`, `is:dead-end`, `is:stale`; type facet chips with counts; click a result card to open a Quick Peek preview; **Load more** pagination.
  - Search index now includes **Dead end**, **File** and **Active edit** items (with `branch` and `flags`), sessions link to Session lens, plus existing sessions/notes/decisions/topics.
- **Impact map (`map.html`)**:
  - File impact explorer with project badges, touches/sessions/notes/threads/dead ends, last touched, project filter, text search and **Active only** toggle; file actions **Brief me**, **Search History**, **Open Files graph**, **Copy path**; **Projects in motion** cards with sessions/notes/edits/topics.
  - Added to advanced rail nav and command palette.
- **Onboarding & states (`onboarding.html`)**:
  - First-run guide (stores, resume, capture/review, launchers) and a state gallery previewing Empty hub, Offline/file://, Inbox zero, No search results, Loading and no-launcher states; linked from Home welcome and advanced nav.
- Hub build now writes 17 pages (`map.html`, `onboarding.html` added).

### Changed

- Tests cover 17 pages, search operators/facets/new index kinds, Map impact and Onboarding/states; version 0.3.7.

## [0.3.6] - 2026-12-29

### Added

- **Capture composer (global modal)**:
  - Topbar **+ Capture** button, mobile bottom-nav **Capture**, and shortcut **C** open a modal with Project, Type (Quick note / Decision / Pending / Handoff draft), Title and Text; supports `#topic` and `@file` tokens, draft restore via localStorage, Copy Markdown and **Save capture** via `POST /api/capture`.
  - `setCapture()` writes a new manual handoff note `.md` in the project store (unique timestamped filename, header Project/Source session, sections by type, Topics and Touched Artifacts from tokens), rebuilds the hub and returns the created file.
- **Auto-draft handoff**: Session lens **Draft handoff** builds Markdown from the session (goal, summary, decisions, pending, files, bookmarks, source session) and opens it in the Capture composer (handoff kind) to review/edit and save.
- **Focus-style Home**: **Since your last visit** strip (localStorage `hubLastVisit` + embedded `home-activity`, fallback Last 7 days), **Live activity** list and an Inbox nudge count link in the hero.
- Tests assert capture modal/buttons on all pages, Home Focus elements, Draft handoff, `/api/capture` (note creation, tokens, validation). Version 0.3.6; docs updated.

## [0.3.5] - 2026-12-29

### Added

- **Inbox / Review (`inbox.html`)**:
  - Derives local **Nudges** (decision follow-up, stale pending >14d, claim expiry/expiring, branch drift >3d, unfinished sessions) respecting `nudges.prefs` and `nudges.states`; Snooze 7d / Dismiss / Restore via `POST /api/nudge` (`setNudgeState`).
  - Sections for **Stale topics to review** (Done/Snooze actions), **Active edits** (Mark done), **Health and hygiene** and **Recently resolved** (Restore handled topics).
  - Rail/nav and palette now include Inbox; topbar watcher chip reflects `settings.watcher` (Local only / Watcher paused).
- **Settings (`settings.html`)**:
  - Appearance (theme toggle note), Density (comfortable/compact), Watcher Live/Paused, Auto-close proposals, **Open with** launcher targets (enable/label/template/default), **Nudges** preferences + Restore dismissed/snoozed, **Agent bridge preview** (read-only tool list), **Local workspace note** and shortcuts.
  - Saved to `hub-config.json` via `POST /api/settings` (`setSettings`), rebuilds the hub; density applied via `data-density="compact"` CSS.
- Config adds `nudges` (`prefs`, `states`) and `settings` (`density`, `watcher`, `autoCloseProposals`, `workspaceNote`) with normalization; hub build now writes 15 pages.

### Changed

- `tests/hub.test.mjs` covers Inbox/Settings pages, nudge/settings APIs and config defaults.

## [0.3.4] - 2026-12-29

### Added

- **Brief pre-flight page (`brief.html?project=...&file=...&session=...`)**:
  - Dossier with risks/dead ends (with add/dismiss), decisions (with Supersede/Restore), related sessions, open loops (items + topics), matching handoff notes, files, resume checkpoint and verification commands; **Copy context pack** builds structured Markdown for agents.
  - Linked from Project and Session lens (**Brief me**).
- **Dead ends & decision supersession**:
  - `hub-config.json` stores `deadEnds`, `decisionStates`, `bookmarks`; decisions now get stable ids and optional `supersededBy/supersededAt` exposed in Decisions/Digest (badge + strikethrough + replacement).
  - `POST /api/deadend` (add/dismiss), `POST /api/decision` (supersede/restore), `POST /api/bookmark` (add/remove) with `setDeadEnd`/`setDecisionState`/`setBookmark` exports.
- **Session bookmarks**: Session lens lists bookmarks and has an add/remove form; embedded session data includes bookmarks; Session lens also has **Copy context pack** and Brief link.
- Hub build now writes 13 pages (`brief.html` added).

### Changed

- `tests/hub.test.mjs` covers Brief, bookmarks/context pack on Session lens, superseded decisions, config defaults and the new APIs.

## [0.3.3] - 2026-12-29

### Added

- **Launchers + split Resume**:
  - `hub-config.json` now stores `launchers` (`defaultTarget` + targets with `id/label/kind/enabled/template`) and `checkpoints` per project, with safe normalization.
  - Project hero and Session lens have a split **▶ Resume ▾** menu listing enabled targets (VS Code URI enabled by default; OpenCode/terminal templates available disabled by default) plus Copy resume prompt. Clicking a target opens a Quick Peek preview with the resolved URI/command (placeholders `{project}`, `{relPath}`, `{file}`, `{line}`, `{sessionId}`, `{prompt}`, `{projectRoot}`/`{absPath}`), template, Copy URI/command and Copy JSON config. Nothing launches external apps.
- **Resume checkpoint**:
  - Project Overview shows the saved checkpoint (file:line, last command, checks, next step, session link) and Session lens shows it plus an editable **Save checkpoint** form.
  - `POST /api/checkpoint` (local `serve`) / `setCheckpoint()` validates and saves `checkpoints[project]` in `hub-config.json`, then rebuilds the hub.
  - `hubPage` embeds sanitized config data (`hub-config-data`) for the launcher/checkpoint client logic.

### Changed

- `tests/hub.test.mjs` covers launcher menus, checkpoint markup/config defaults and `POST /api/checkpoint`.

## [0.3.2] - 2026-12-29

### Added

- **Session lens (`session.html?project=...&id=...`)**:
  - Select any work session by project/session pickers; shows goal/summary, decisions, open items, files/topics, runtime KPIs (tool calls/errors, compactions, cost, tokens, checklist done/open, duration, agent/model when OpenCode DB enrichment is available), related open thread(s), subtask sessions/parent link, and handoff note actions (opens in the safe note viewer).
  - Project Recent work and History session events now link to **Open session lens** / **Session lens**.
  - Hub build now writes 12 pages (adds `session.html`); `status` and tests updated.
- **History modes (`timeline.html`)**:
  - New mode tabs **Episodes / Lanes / Threads / Events** (`?mode=lanes|threads|events`; Episodes default).
  - Episodes group filtered updates by project + day with event links and chips; Lanes plot each project's updates over the active date range; Threads list open topics with category, source, files and session lens/project links; Events keeps the previous timeline list, filters, month/week chart and Show more.
  - Timeline thread data is embedded sanitized in `timeline-threads`; filters (project/search/month/week/status/period) apply across modes where meaningful.

### Changed

- `tests/hub.test.mjs` now covers 12 pages, Session lens content/actions and History modes.

## [0.3.1] - 2026-12-29

### Changed

- **C3 brand mark in the rail + inline favicon**:
  - The rail brand is now the monochrome **C3** handoff mark (two opposing arrows with a center dot) plus the wordmark **Handoff**, without the blue square and “workbench” subtitle. Hub and per-project views share it via `theme.mjs`.
  - Every generated page now includes `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,...">`
    (C3 mark in a blue rounded tile, self-contained) and `<meta name="theme-color" content="#12191f">`.

## [0.3.0] - 2026-12-29

### Changed

- **One shared workbench design system for hub and per-project notebook views**:
  - New `scripts/lib/theme.mjs` is the single source of truth for light/dark tokens, workbench shell CSS, final component overrides and shell JS (rail drawer, theme toggle, mobile nav, icons).
  - `htmlPage` now always renders the workbench layout (dark rail, sticky topbar, page head with `h1` + subtitle, mobile bottom nav, footer pinned to the bottom via flex). Per-project views (`overview`, `timeline`, `graph`, `heatmap`, `threads`, `digest`) inherit the same shell/tokens instead of the old teal/beige `BASE_CSS` header.
  - Removed duplicated token/workbench overrides from `HUB_CSS` and the old `header.top`/`nav.mainnav` shell from `BASE_CSS`; project-view charts/graphs now use the blue/violet/amber/green palette instead of hardcoded teal.
  - Project view UI stays pt-BR and hub UI stays English, with localized theme/menu labels.
  - Fixed footer floating mid-page on short pages, restored visible page title/subtitle (`h1`) on every page, prevented topbar overflow at 320px, improved dark-mode heatmap contrast and added `aria-controls`/`aria-labelledby` to project tabs.

## [0.2.9] - 2026-12-29

### Changed

- **Workbench shell aligned with the approved mockup**:
  - The local hub now uses a dark fixed **rail** (brand, Home/Projects/History/Search/Help, Advanced pages, active project shortcuts, local-only footer), a sticky **topbar** with breadcrumb, search/jump button (`Ctrl/Cmd+K`) and Simple/Advanced toggle, and a mobile **bottom nav** with a slide-in rail drawer.
  - Light/dark theme toggle in the topbar (persisted in localStorage, `?theme=dark` deep link, applied before paint).
  - Workbench design tokens: blue accent, dot-grid canvas, flatter cards, compact 5px buttons/tabs, Bahnschrift/Segoe UI display typography and tag-style badges.
  - `project.html` now groups sections into **Overview / Work map / Files and graph / Decisions / Runs** tabs with counts, preserving deep links (`#topics`, `#files-<key>`, `?tab=`).

### Added

- `htmlPage` supports an optional `workbench` layout; older per-project notebook views keep the original shell.
- Hub tests now assert the workbench rail/topbar/bottom nav, theme bootstrap and project tabs (30 checks).

## [0.2.8] - 2026-12-29

### Added

- **Safe Markdown note viewer in the local hub**:
  - Every hub page now intercepts links to `.md` notes and opens a read-only modal instead of
    navigating to the raw file. Notes are rendered offline from a lazily loaded `notes-data.js`
    generated by `hub.mjs build` (manual handoff notes and retro session notes).
  - Markdown HTML is escaped and sanitized at build time (no raw HTML, `script`, `on*` or
    `javascript:` links), absolute local paths are scrubbed, and the modal offers a table of
    contents, newer/older note navigation, internal `.md` links and **Open project page**.
  - The modal closes with `Esc`, backdrop or Close, traps focus and restores focus to the link.
  - Labels now say **Open note** consistently across Project, Decisions, Period Summary and
    Quick Peek.

### Added

- **Project Work map** on `project.html`:
  - 12-week activity heatmap built from the project's work sessions and handoff notes.
  - Open thread breakdown (Ready to pick up / Waiting / No follow-up yet), quick links to
    History, the current week's Period Summary and the Files and graph section, plus recent
    handoff notes that open in the note viewer.

### Changed

- `hub.mjs build` also writes `views/notes-data.js`; incremental builds and `allOutputsExist`
  include it, and `status`/tests expect the new output alongside the 11 pages and
  `global-ledger.json`.

## [0.2.7] - 2026-12-28

### Fixed

- **Accessibility QA of the shared page shell**:
  - Every generated page now starts with a **Skip to main content** link
    (localized for pt-BR store pages) targeting `<main id="main-content" tabindex="-1">`.
  - Smooth scrolling is disabled under `prefers-reduced-motion: reduce`.
  - Unique per-project topic anchors (`topics-<key>`) eliminate duplicated `id="topics"` across
    hidden project panels in `project.html`; `#topics` deep links scroll to the active project panel.
  - Hub test suite now fails on duplicated element ids, missing skip link or missing main landmark.

## [0.2.6] - 2026-12-28

### Added

- **Maintenance actions in the local hub (`serve`)**:
  - Active Edits (`claims.html`) now offers **Mark done** on active/expired claims, with a
    confirmation prompt and `POST /api/claim` updating the claim file to `done` and rebuilding the hub.
  - Help contributors section offers **Load from GitHub** / **Refresh from GitHub**, calling
    `POST /api/contributors` (`refresh: true`) to sync cache/avatars through the same safe flow
    as `node hub.mjs contributors`, with toast + reload. Static `file://` pages keep the CLI hint.
  - New `setClaimDone` export in `hub.mjs`; server exposes `POST /api/claim` and
    `POST /api/contributors` with the same origin and validation rules as existing actions.

## [0.2.5] - 2026-12-28

### Changed

- **Workbench visual polish**: flatter surfaces (removed heavy card/hero/event shadows, kept
  borders and restrained hover), slightly stronger page/section hierarchy, lighter badge weight
  and improved thread-text line-height; mobile title/section scale adjusted to stay compact.

## [0.2.4] - 2026-12-28

### Added

- **Shared files across projects** section on Connections (`relations.html#shared-files`):
  - Aggregates files touched by 2+ projects from sessions/handoff notes, sorted by project count
    and touches, with project chips, last-touched timestamp and a Search mentions link.
  - Grid of compact hot-file cards with explicit empty state when no file crosses projects.

## [0.2.3] - 2026-12-28

### Added

- **Actionable next step and resume prompt**:
  - Home hero now prioritizes a `Ready to pick up`/actionable attention topic over the latest
    handoff note (with the latest note as fallback) so the top card actually points to work to
    continue.
  - New **Copy resume prompt** action on Home hero, Home project-card menu and Project hero copies
    a structured prompt with project key/name, status, focus topic, last work, open topics, open
    items and a verification reminder — ready to paste into an agent session.
  - Existing daily Copy summary and Print overview remain available.

## [0.2.2] - 2026-12-28

### Added

- **Native per-project file graph** (`Files and graph` on `project.html`):
  - Builds nodes from files touched in sessions/handoff notes, with touch counts, last-touched
    timestamps, themes and deterministic colors; edges connect files worked on together.
  - Compact graph JSON (`project-file-graphs`) is embedded once; SVG renders client-side only for
    the selected project (top 24 files, 48 strongest edges) with hover neighbor highlighting,
    click Quick Peek (touch count, themes, related files, History search link) and hot-file chips.
  - Explicit empty state for projects without recorded files (“No file paths recorded…”), so no
    project is silently left without a graph.
  - Absolute paths are scrubbed before embedding; mobile graph scrolls horizontally inside its
    own shell.

## [0.2.1] - 2026-12-28

### Fixed

- **Unified card action alignment**:
  - Added a shared `.card-actions` contract (flex row, centered items, wrapping, bottom-aligned footer)
    and applied it to Home project cards/maintenance bar, Project hero actions and Health cards.
  - Project hero “More” is now a regular `btn` matching Open History/Back to projects; `summary.btn`
    gets the same inline-flex sizing/marker reset as other buttons.
  - Archive mobile action cell uses `.archive-actions` flex alignment so button + review badge line
    up consistently.
  - Hub tests assert the card-actions classes/CSS and aligned Project summary button.

## [0.2.0] - 2026-12-28

### Fixed

- **Consolidation after the UX roadmap**:
  - History **More filters** is truly collapsed by default (`.filter-more:not([open])` hides the body;
    previously the flex rule overrode the closed details state). Secondary filters still open
    automatically when URL filters or persisted compact mode are active.
  - Search now opens with a clean prompt instead of a wall of 50 results; results appear only after
    typing or choosing a filter, then keep 50 + Show more, keyboard navigation and highlighting.
  - Archive table paginates 10 rows at a time with **Show more projects** (filters still search all
    rows), reducing mobile height from ~10k px to a compact first page.
  - Final regression pass covers all 11 pages, buttons/palette/project URL sync, Simple/Advanced
    content gating, mobile overflow and release sequentiality (`v0.2.0` after `v0.1.9` rollover).

## [0.1.9] - 2026-12-28

### Changed

- **Toolbar and accessibility polish**:
  - History toolbar now shows only Project + Text search on the first row; Month, Week, Type, Status,
    Time range, Hide subtasks and Compact rows live inside a collapsible **More filters** block
    (opens automatically when a URL filter or persisted compact mode is active).
  - Added visible `:focus-visible` outlines for links, buttons, inputs, selects and summaries, and
    `prefers-reduced-motion` guards for transitions/animations.

## [0.1.8] - 2026-12-28

### Changed

- **Health, Archive and Period Summary are calmer**:
  - `health.html`: healthy projects are grouped inside a collapsed **Show N project(s) that look good**
    details block; filters open it automatically when narrowing to/ok or searching. Backup copies
    moved into a collapsed details section, leaving attention items and OpenCode summary on top.
  - `archive.html`: removed the Size column; archive candidates are ordered archived → paused →
    active instead of sorting active projects by old-note count; `review` badge/suggestion only for
    archived/paused projects (old notes no longer mark active projects as archive candidates).
  - Period Summary now labels runtime execution metrics **OpenCode runs** (instead of “OpenCode
    sessions”), avoiding confusion with notebook work sessions.

## [0.1.7] - 2026-12-28

### Changed

- **Home and Project focused on daily developer flow**:
  - `project.html`: **How the work happened** (OpenCode telemetry/checklists) moved after the main
    Open topics / Open items / Recent work columns and collapsed inside a `<details>` summary, so
    actionable items appear first.
  - `index.html`: three large maintenance cards replaced by a single compact action row
    (Update project pages, Check health, Open Archive, How to use this hub).
  - Simple view now hides collapsed `details.tech-details` blocks, not just advanced nav links;
    Help explains this behavior. Advanced view still exposes technical details and OpenCode telemetry.

## [0.1.6] - 2026-12-28

### Changed

- **Connections page is lighter and quieter**:
  - Connection and shared-item tables render 8 rows at a time with **Show more connections** /
    **Show more shared items** pagination while filters still search all rows.
  - Placeholder/noise items such as `none recorded.` and `unknown` are filtered out of edges and
    shared items, and the map hint now says the tables are paginated.
  - Desktop/mobile page height drops substantially (real store went from 80+38 rows to 8+8 per
    page), keeping the map and strongest connections as the main focus.

## [0.1.5] - 2026-12-28

### Changed

- **Decisions page no longer renders every decision in the DOM**:
  - Server renders a preview of 30 cards and embeds compact JSON (`decisions-data`) with all
    decisions; the client renders 30 at a time with **Show more**, search (accent-insensitive),
    project/period filters, filter chips, URL state and empty state.
  - Absolute paths are scrubbed before JSON embedding; cards keep Quick Peek support.
  - Real store DOM drops from ~1,234 decision cards / ~155k px to one page of cards, making the
    page usable on mobile and lighter to parse.

## [0.1.4] - 2026-12-28

### Fixed

- **UX audit quick fixes**:
  - `project.html`: changing the project picker now updates `?key=...` immediately, so refresh/copy-link keeps the selected project.
  - `search.html`: removed the redundant/confusing `Only this project` checkbox that silently selected the first project when no project was chosen; the Project filter is now the single source of truth.
  - Command palette now matches page `href`/route names too (for example typing `timeline`, `archive`, or `health`).
  - `Clear filters` is disabled until a filter is active on History, Search, Connections, Decisions, Active Edits, Health and Archive.
  - Decisions shows a clear empty state when filters return zero results; Copy buttons show an error toast on clipboard failure.

## [0.1.3] - 2026-12-28

### Added

- **Contributors UI in the hub views**:
  - `help.html#contributors` gained an **About this project and contributors** section:
    repository link/description, a highlighted **Founder / original creator** card with avatar
    (or colored initials fallback), and a ranked **Top contributors** list with cached photos,
    contribution counts and proportional bars.
  - `index.html` shows a compact **Created by** contributors strip with the founder, first five
    contributor avatars and a link to the Help contributor section.
  - Empty/offline state in Help explains how to run `node hub.mjs contributors`; raw contributor
    data remains local and all avatars use embedded `data:` URIs (no remote image requests).
  - Help FAQ/glossary updated for contributors privacy, local cache and GitHub profile links.
- Tests expanded assertions for Help/Home contributors markup, founder/ranking, data-URI avatars,
  initials fallback and no remote image tags.

## [0.1.2] - 2026-12-28

### Added

- **GitHub contributors sync backend** (`scripts/lib/contributors.mjs`):
  - Optional `contributors` block in `hub-config.json`: `repo` (default `SeredaCoding/handoff-notebook-context`), `founder`, `limit`, `avatarSize`, `ttlHours`, `autoSync` (default `false`).
  - New CLI commands: `node hub.mjs contributors [sync] [--repo owner/name] [--refresh] [--json]` and
    `node hub.mjs contributors status [--json]`.
  - Sync reads the public GitHub API (with optional `GITHUB_TOKEN`/`GH_TOKEN` for higher rate limits),
    supports ETag/304 cache reuse, resolves the founder from config/owner/first commit, ranks
    contributors by contribution count, and downloads avatars into a local `contributors-avatars/`
    directory with size/type validation and initials-ready fallback metadata.
  - Writes an atomic local cache `$HANDOFF_HOME/hub-contributors.json` (never committed) and embeds
    cached avatars as `data:` URIs in `global-ledger.json` for offline, self-contained pages.
  - `build`/`update`/`status`/`serve` never call the network; they only read the local cache.
    Network/API failures keep the previous cache intact and return a clear CLI error.
- Hub config defaults and `global-ledger.json` (data version 6) now include the contributors cache
  summary; hub tests expanded to 29 checks with a local mock GitHub API/avatar server, ETag reuse,
  path-safe avatars, founder/ranking assertions and offline fallback.

## [0.1.1] - 2026-12-28

### Fixed

- **Static hub CLI messages are fully English**: translated the remaining Portuguese `hub.mjs`
  status/update reasons (`project.txt has no roots`, `no root resolves to this store project key`,
  `project folder is not accessible on this machine`, `ledger.json is missing`, `views are older
  than ledger.json`, `build stamp is missing or outdated`, `views are up to date`, and
  `views were not generated: ...`). Raw saved note, decision and checklist content still displays in
  its original language, as designed.

### Changed

- **Releases renumbered to the sequential rollover scheme**: historical tags, releases and
  CHANGELOG sections were remapped one step at a time (`v1.0.0` -> `v0.0.1`, `v1.0.1` -> `v0.0.2`,
  `v1.0.2` -> `v0.0.3`, `v1.0.3` -> `v0.0.4`, `v1.0.4` -> `v0.0.5`, `v1.1.0` -> `v0.0.6`,
  `v1.2.0` -> `v0.0.7`, `v1.3.0` -> `v0.0.8`, `v1.3.1` -> `v0.0.9`, `v1.4.0` -> `v0.1.0`).
  Future releases increment the last digit from 0 to 9 and then roll over (`0.0.9` -> `0.1.0`,
  `0.1.9` -> `0.2.0`, `0.9.9` -> `1.0.0`).
- Hub tests now assert version `0.1.1` and English CLI status reasons.

## [0.1.0] - 2026-12-28

### Added

- **Read-only OpenCode SQLite enrichment** for the global hub (`scripts/lib/opencode-db.mjs`):
  - Opens `opencode.db` with `node:sqlite` in read-only mode and reads only aggregate metadata —
    never `account`, `auth.json`, credentials or raw conversation content.
  - Normalizes Windows/WSL paths and maps `project.worktree`, `worktree` and session directories
    to handoff-store roots, including legacy `session` rows when needed; unmatched projects are
    ignored.
  - Aggregates per project/session: tracked sessions, forks/subtasks/archived, session span and
    median duration, cost, input/output/reasoning/cache tokens, code churn summary, message event
    counts (assistant/user/compaction/agent and model switches), tool call/error counts, top tools,
    top edited files (relative/sanitized), top agents/models, and real `todo` checklists with open
    items and completed counts.
  - Cached in `views/.hub-cache.json` keyed by database/WAL stat plus root mapping and included in
    the inputs hash; automatic fallback to saved notes when `node:sqlite` or the database is
    unavailable. `HANDOFF_OPENCODE_DB=<path>` overrides the database path; `off` disables it.
  - **Project page**: new **How the work happened** section with compact tracked-session, tool,
    token, cost and checklist metrics, top tools chips, real open checklist items and collapsible
    files/models/agents details.
  - **Period Summary**: OpenCode sessions metric card, plain-sentence tracked-execution highlight,
    Copy summary line, by-project OpenCode activity list in details, and readable period labels
    (`Week of Dec 28, 2026 – Jan 3, 2027`, `December 2026`) instead of bare `2026-W53`/`2026-12`.
  - **Health**: OpenCode activity card with tool failure table, message/switch/compaction, fork and
    churn details, plus a plain fallback note in technical details when the database is not used.
  - **History**: tracked session cards show compact runtime chips (tool calls, failed calls,
    compactions, recorded cost).
  - **Help**: glossary entry and FAQ explaining OpenCode activity, privacy and fallback.
- **Readable History timeline**:
  - Monthly chart by default over 12 consecutive months, with a `Months` / `Weeks` selector
    (`?granularity=week`) rendered server-side for both scales.
  - Weekly view covers 26 continuous weeks including quiet weeks; labels use dates, tooltips and
    captions show full ranges with years (`July 6–12, 2026 (week 28)`), and no bare `W22` axis
    labels remain.
  - Month filter (`?month=YYYY-MM`), readable week filter options (date range + week number),
    month-bar click filtering, dynamic chart hint, and horizontally scrollable chart on mobile.
- Hub data version 5; `global-ledger.json` now includes an `opencode` section with per-project
  aggregates and compact per-session metrics. Tests expanded to 28 checks with a temporary SQLite
  fixture covering read-only aggregation, path sanitization, cache reuse/invalidation and HTML
  integration; the main fixture sets `HANDOFF_OPENCODE_DB=off` to stay hermetic.

## [0.0.9] - 2026-12-28

### Fixed

- **Visual correction after real browser screenshots** of the hub pages:
  - Replaced serif editorial headings with the same clean sans stack used by the rest of the
    interface, with a calmer type scale and tighter spacing.
  - Home: compact “Start here” banner, shorter single-decision hero using the latest handoff note,
    attention groups moved to compact tabs (3 items initially, `Show all N`), simplified project
    cards (single primary `Open project`, overflow menu for Quick look/Pin/Rename/History/Copy)
    and collapsed secondary sections (`At a glance`, latest handoff notes, open-items details).
  - Fixed mobile horizontal overflow: project-card grid and cards now use `min-width: 0` and
    single-column mobile layout; text wraps safely; tables stay inside their own scroll wrapper.
  - Project page: compact hero, KPI strip instead of large cards, `More` overflow menu, decisions
    collapsed after 4 items, default project chosen by pinned/most recent activity instead of
    alphabetical.
  - Connections: map limited to the 12 most connected projects and strongest 28 edges on a wide
    ellipse, with clearer node labels and smaller chart height.
  - Health: compact project cards without repeated “Looks good” lines; old notebook link moved to
    technical details. Archive: reduced to 7 readable columns (project + inline suggestion, status,
    notes, note ages, old notes, size, action) with mobile card layout preserved.
  - Search: Decision results now show the note title as the heading and decision text as summary;
    result titles/snippets clamped to two lines. Period Summary selector widened so period labels
    are readable. Search inputs no longer show the browser’s default clear “×”.
  - Shorter readable names for `agent-*` projects (`Agent <8 hex>`); auto names capped at 38 chars.

## [0.0.8] - 2026-12-28

### Added

- **Interactive, artisanal plain-English hub** (11 pages, including `project.html`):
  - **Editorial Home**: “What should I pick up next?” hero, triage columns (Ready to pick up /
    Waiting / No follow-up yet) with **Snooze 7d**, **Done**, **Restore** and a “Handled recently”
    list backed by `topicStates` in `hub-config.json`, revamped project groups (Active / Quiet for
    a while / Archived) with a single primary **Open project** action, overflow menu, pin (★),
    inline rename, real 21-day activity sparkline and Quick Peek.
  - **Project page** (`project.html?key=...`): hub-native English view of each project with short
    summary, next step, open topics, open items, recent work expandable rows, decisions, active
    edits and collapsible technical details; hub links no longer send readers to the old
    Portuguese notebook pages by default.
  - **Command palette**: `Ctrl/Cmd+K` or `/` jumps to projects, pages, actions and open topics;
    arrow keys/Enter/Esc and recent queries (`?` shows shortcut help).
  - **Quick Peek** side panel for project cards, open topics, decision cards, connection nodes and
    project hero without leaving the page.
  - **History**: compact JSON + client-side rendering (smaller HTML, preview of 40), filters by
    kind and status, hide subtasks, month headers, compact density (persisted), Show more.
  - **Search**: highlighted matches (`<mark>`), ↑/↓/Enter keyboard navigation, recent searches,
    no-result suggestion chips and “Only this project” toggle.
  - **Connections**: hover neighbor highlighting, clickable nodes with Quick Peek of shared items,
    filter by relation type (Files/Topics/Skills/Folders).
  - **Period Summary**: highlights in plain sentences, previous-period comparison, mini project
    bars, Copy summary per period and detail lists inside “Show details”.
  - **Health**: issue groups (Needs a page update / Folder not found / No history yet / Small
    notes to tidy), “No history yet” no longer alarms empty projects, per-project Update.
  - **Archive**: contextual confirmation with project name, **Undo** toast after archive/reactivate,
    no copy-command clutter in rows and table-to-card layout on mobile.
  - **Help**: shortcuts, Quick Peek, triage and pin/rename documented.
- New server APIs and actions: `POST /api/topic` (done/snooze/restore), `POST /api/project`
  (`displayName`/`pinned`), `POST /api/update` with optional `{ "key": "project-key" }` for a
  single project; `archive`/`reactivate`/topic actions expose Undo in the toast.
- Config fields `pinned` and `topicStates` in `hub-config.json`; `global-ledger.json` version 4
  with `handledTopics` and per-project `pinned`/`hasNotebook`.
- Artisanal styling layer: serif editorial headings, quieter status seals, tactile button
  microinteractions, mobile archive cards and print refinements.

### Changed

- Hub project links now point to `project.html?key=...`, `timeline.html?project=...` or
  `project.html#topics` instead of old per-project views; old pages remain only as “Older
  notebook pages” in technical details.
- Empty projects without a ledger show “No organized history yet. Nothing is wrong…” as info
  instead of a warning; `views` warnings are only evaluated when a ledger exists.
- Hub tests expanded to 27 checks covering the 11 pages, project page, triage, pin/rename,
  compact History, Search interactions, Connections, Digest highlights, Health groups, Archive
  mobile/Undo metadata and the new server APIs.

## [0.0.7] - 2026-12-28

### Added

- **Plain-English hub for non-technical users** across all global hub pages:
  - Home rewritten as “What do you need to do?” with “Pick up where you left off”, “Needs your
    attention”, “Changed in the last 7 days”, “Projects with open items”, “At a glance”, a
    first-visit “Start here” panel, Copy summary and Print overview actions.
  - New `help.html` with a 5-step guide, Simple vs Advanced view explanation, glossary, FAQ,
    privacy notice and collapsible technical details.
  - Simple view by default (Home, Projects, History, Search, Help) with an Advanced view toggle
    (`?mode=advanced`, stored in localStorage) adding Connections, Decisions, Period Summary,
    Active Edits, Health and Archive.
  - Readable project names derived from keys or overridden through `displayNames` in
    `hub-config.json`.
  - Natural-language dates and statuses (“Today”, “2 days ago”, “No activity for 3 weeks”) with
    exact timestamps on hover, and plain status labels (Active, No activity for…, Archived).
  - Human filter labels with removable filter chips on every filtered page.
  - Plain-English Connections page (“How projects are connected”, “Thicker line = more in
    common”, “What these projects share”), Period Summary, Active Edits, Health summary with
    friendly issue messages, and Archive with plain retention guidance.
  - `hub.mjs serve [--port N] [--no-open]`: local-only HTTP server on `127.0.0.1` serving the hub
    and project files, with one-click actions through `POST /api/update`, `POST /api/archive`
    and `GET /api/status` (Update project pages, Archive/Reactivate with confirmation and toast).
    Static `file://` pages show a plain fallback message.
  - Accessibility and mobile improvements: `lang="en"` on hub pages, larger buttons/text in
    Simple view, status dots with text labels, keyboard focus support and print styles.
- `htmlPage` accepts optional `lang`, `headScript`, `headerExtra` and navigation classes while
  keeping existing notebook views backwards compatible.
- Hub tests expanded to 26 checks covering 10 plain-English pages, readable names, displayNames,
  onboarding, help, natural dates, chips, real actions and the local server API.

## [0.0.6] - 2026-12-28

### Added

- **Global hub across projects** (`scripts/hub.mjs`, `lib/hubstore.mjs`, `lib/hubview.mjs`) that
  aggregates every project notebook under `$HANDOFF_HOME` into 9 self-contained pages in
  `$HANDOFF_HOME/views/` (light theme, no CDN, relative links to project views):
  - `index.html` — portfolio with project cards, daily view (last 7 days, resume suggestion, recent
    pending), global attention threads with copy-briefing, latest handoffs and project filters.
  - `timeline.html` — weekly stacked chart by project and chronological global events.
  - `search.html` — embedded global index across sessions, manual handoffs, decisions and threads.
  - `relations.html` — deterministic SVG map and tables of shared files, themes, skills and
    workspaces between projects.
  - `decisions.html` — decisions aggregated from retrospectives and manual handoffs.
  - `digest.html` — global retrospective with pre-rendered week/month periods.
  - `claims.html` — open/expired/done branch claims, expiry and worktree/branch conflicts.
  - `health.html` — per-store health checks (views, ledger, notes, summaries, claims, size, backups).
  - `archive.html` — active/paused/archived projects, age bands, sizes and retention suggestions.
- `global-ledger.json` aggregated data and `hub-config.json` (`archived`, `pausedAfterDays`,
  `archiveSuggestDays`) in the handoff store root.
- Incremental generation: per-project fingerprints in `views/.hub-cache.json`, an inputs hash stamp
  in `views/.hub-build.json` that skips re-rendering when nothing changed, and `hub.mjs update`
  that re-runs store view scripts only for changed or missing views (stamp `.views-build.json`).
- Commands `build` (default), `update`, `archive <key>`, `unarchive <key>` and `status`, with
  `--store`, `--output`, `--force`, `--json`, `--now` and `--skip-store-views`.
- Consistent deep links across hub pages: `?project=`, `?status=`, `?tag=`, `?q=`, `?kind=`,
  `?period=`, `?week=`, `?state=`.
- `htmlPage` accepts optional `navItems`, `navLabel`, `footerLeft` and `footerRight`; exported
  `HUB_NAV_ITEMS` for the hub navigation (existing notebook views unchanged).
- `/hub` OpenCode command in `extras/opencode/commands/hub.md` and `tests/hub.test.mjs`.

## [0.0.5] - 2026-12-28

### Fixed

- `projkey.mjs` and `branchguard.mjs` now pass `windowsHide: true` when spawning `git`,
  preventing console windows from flashing on Windows.
- Remaining Portuguese text in the v0.0.3 and v0.0.4 release notes has been translated to English.

### Changed

- Added a regression check to ensure the skill's `git` subprocesses keep `windowsHide: true`.

## [0.0.4] - 2026-12-27

### Added

- **Clarity + charts package across all notebook views** with inline SVG charts
  (`scripts/lib/charts.mjs`) — no external dependencies or CDN, theme light fixed.
- **Home (`index.html`)**: "Summary of the moment" (last 7 days relative to the most recent
  session), clickable KPIs, "Needs your attention" (top canonical threads), global search with
  grouped results, clickable 8-week activity chart, and latest root sessions.
- **Timeline**: weekly activity charts (roots × subagents) and themes over time (top 5 + Other)
  with click-to-filter; per-session intensity bars (duration, files, pending items); cards
  reordered with Outcome first and collapsible details; search term highlighting; removable filter
  chips; side detail drawer; deep links `?week=`, `?month=`, `?theme=`, `?agent=`, `?session=`.
- **Graph**: guided modes (Panorama, Explore file, Roots only, Group by agent), visual clusters by
  area/agent with bubbles and labels, deterministic grouped layout, side panel with
  summary/decisions/pending/files and links to timeline/note, focus mode ("Center") and shortcuts
  (`/`, `Enter`, `Esc`).
- **Heatmap**: plain-language labels ("Where the time went", "Files revisited across sessions"),
  window filters (all/6m/3m/4 weeks) and granularity (day/week/month), cross-filter by
  cell/theme/file with session list, insight cards, and omitted empty columns.
- **Open threads**: deduplicated canonical threads (similar pending items grouped with session
  counts), tabs by status (ready to resume / stalled / no restart), confidence explained in plain
  language with reasons, "Copy briefing" actions, source/possible-continuation links, and
  `#cth_...` deep links (legacy `th_...` ids accepted by `--resume`).
- **Retrospective (`digest.html`)**: 30-second summary, charts of sessions per day and themes,
  in-page period navigation (`?period=...`, weeks and months), "To resume now" with links to
  threads, and deliveries/decisions/pending/rework per period.
- Tests updated with assertions for charts, canonical threads, heatmap cross-filter UI, period
  catalog and landing-page search/attention/chart.

### Changed

- `threads.mjs` now builds canonical grouped threads for HTML/JSON/Markdown/terminal and supports
  both canonical and legacy thread ids in `--resume`.
- `heatmap.mjs` passes the ledger to its view and adopts the new interactive view module.
- `digest.mjs --format html` now emits a single catalog page with period navigation; explicit
  `--since/--until` still produces a single-period custom page.

## [0.0.3] - 2026-12-27

### Fixed

- `graph.mjs` no longer throws `H is not a function` in the browser; the interactive
  constellation canvas now renders and responds to search, filters, selection, zoom and drag.
- Timeline result count now reports displayed roots and matching days accurately when
  pagination is active.
- Graph label placement avoids overlapping hub labels in dense views.

### Changed

- All notebook HTML views now use a fixed **light theme** (`color-scheme: light`) with no
  `prefers-color-scheme: dark` switching, refined typography, spacing and sticky navigation
  including a new **Home** link.
- `graph.mjs`: interactive canvas moved to `lib/graphview.mjs`; defaults to **root sessions +
  files/specs** with toggles for subagents and skills, agent filter, search results with direct
  selection, tooltips, neighbor highlighting, fit/zoom controls, `Clear filters` and a details
  panel with note links.
- `timeline.mjs`: subagents are collapsed under their parent with a "Show subagents" toggle;
  added area, theme, worktree and month filters, a sticky filter bar, collapsible decisions/pending
  lists, and paginated days (`Show more days`).
- `threads.mjs`: search and filters (continuity, agent, worktree), compact cards, collapsible
  details, "Open details" toggle and paginated results (`Load more threads`).
- `heatmap.mjs`: sticky first column, cell tooltips, compact empty periods and tighter tables.
- `digest.mjs`: cleaner cards, theme bars with tracks and spacing, improved delivery list.
- New `overview.mjs` generates `views/index.html` with totals, view cards, latest root sessions
  and quick terminal commands; added `/overview` OpenCode command.
- Added regression assertions for the graph script fix, light theme and overview output; CI now
  checks the new view modules and `overview.mjs`.

## [0.0.2] - 2026-12-27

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

## [0.0.1] - 2026-12-23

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

[0.3.7]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.7
[0.3.6]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.6
[0.3.5]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.5
[0.3.4]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.4
[0.3.3]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.3
[0.3.2]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.2
[0.3.1]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.1
[0.3.0]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.3.0
[0.2.9]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.9
[0.2.8]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.8
[0.2.7]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.7
[0.2.6]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.6
[0.2.5]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.5
[0.2.4]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.4
[0.2.3]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.3
[0.2.2]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.2
[0.2.1]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.1
[0.2.0]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.2.0
[0.1.9]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.9
[0.1.8]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.8
[0.1.7]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.7
[0.1.6]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.6
[0.1.5]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.5
[0.1.4]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.4
[0.1.3]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.3
[0.1.2]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.2
[0.1.1]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.1
[0.1.0]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.1.0
[0.0.9]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.9
[0.0.8]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.8
[0.0.7]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.7
[0.0.6]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.6
[0.0.5]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.5
[0.0.4]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.4
[0.0.3]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.3
[0.0.2]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.2
[0.0.1]: https://github.com/SeredaCoding/handoff-notebook-context/releases/tag/v0.0.1
