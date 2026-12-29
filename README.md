# handoff-notebook-context

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Agent Skill](https://img.shields.io/badge/agent%20skill-SKILL.md-blue.svg)](skills/handoff-notebook-context/SKILL.md)
[![OpenCode V2](https://img.shields.io/badge/OpenCode-V2-000000.svg)](https://opencode.ai)
[![skills.sh](https://img.shields.io/badge/skills.sh-listed-blue.svg)](https://skills.sh/seredacoding/handoff-notebook-context)
[![GitHub release](https://img.shields.io/github/v/release/SeredaCoding/handoff-notebook-context)](https://github.com/SeredaCoding/handoff-notebook-context/releases)

A lightweight agent skill for **cross-session context** and **branch-intention control**.

`handoff-notebook-context` keeps a project-scoped "shift notebook": short structured notes written at the
end of meaningful work and read at the start of the next task, so a new session knows what changed,
where, and why without re-reading an entire conversation transcript. It also coordinates per-session
branch claims so two sessions sharing a working tree never silently edit the wrong branch.

The skill adds a **retroactive notebook**: backfill handoff notes from existing OpenCode sessions into
a local `ledger.json`, rename misleading session titles, optionally polish notes with an LLM using
redacted extracts only, and explore the result through a **timeline**, a **work constellation graph**,
an **effort/rework heatmap**, **open threads**, **artifact briefs**, a **period digest**, and an
offline **ask** command with citations. HTML views use a **fixed light theme** and include a landing
page (`views/index.html`) linking every view.

Works with **OpenCode**, **Claude Code**, **Codex**, **Cursor**, and any agent that reads `SKILL.md`.

```sh
npx skills add SeredaCoding/handoff-notebook-context -g -y
```

Listed on [skills.sh](https://skills.sh/seredacoding/handoff-notebook-context) · See
[CHANGELOG.md](CHANGELOG.md) for release notes. Releases use a sequential scheme with a 0-9
rollover: `0.0.1` → … → `0.0.9` → `0.1.0` → `0.1.1` → … → `0.1.9` → `0.2.0` → … → `1.0.0`. Releases use a sequential `0.0.x` series: every
release increments only the last digit by one (`0.0.1`, `0.0.2`, ...).

## Table of contents

- [Why handoff-notebook-context](#why-handoff-notebook-context)
- [Features](#features)
- [Quick start](#quick-start)
  - [Quick demo](#quick-demo)
  - [Retroactive notebook](#retroactive-notebook)
  - [Notebook views and queries](#notebook-views-and-queries)
  - [Global hub across projects](#global-hub-across-projects)
- [Installation](#installation)
  - [Skill](#skill)
  - [Recommended rule in `AGENTS.md`](#recommended-rule-in-agentsmd)
  - [Optional OpenCode commands](#optional-opencode-commands)
  - [Optional OpenCode branch-guard plugin](#optional-opencode-branch-guard-plugin)
- [How it works](#how-it-works)
  - [Storage layout](#storage-layout)
  - [Project key](#project-key)
- [Branch guard](#branch-guard)
- [CLI reference](#cli-reference)
- [Configuration](#configuration)
- [Compatibility](#compatibility)
- [Security and privacy](#security-and-privacy)
- [Limitations](#limitations)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Why handoff-notebook-context

A new agent session starts with no memory of what previous sessions did. Re-reading full
transcripts is expensive, noisy, and often impossible:

| | Full transcript | Handoff note |
|---|---|---|
| Context cost | Tens of thousands of tokens | A few hundred tokens (index + relevant note) |
| Signal | Everything, including dead ends | Goal, decisions, touched files, next step |
| Scope | One giant file | Deterministic per-project folder |
| Freshness | Static | Verified against `git status` / `git log` before use |
| Parallel work | No coordination | Per-session branch claims and conflict prompts |

The skill does not replace commits, issues, specs, or docs. It captures the short-lived context
that usually lives only in the conversation and disappears when the session ends.

## Features

- **Project-isolated** — a deterministic helper derives the project folder from the git repository
  identity. The model never guesses which project it is in, and handoffs from different projects
  are never mixed.
- **Token-efficient** — reads a small index plus the relevant note instead of old session
  transcripts.
- **Portable** — plain Markdown outside your repositories and zero-dependency Node scripts for
  Windows, macOS, and Linux.
- **Branch-guarded** — each session records its intended branch per worktree. Unclaimed branches,
  branches claimed by another session, or branches moved under you require confirmation before
  editing.
- **Agent-agnostic** — follows the open agent skills layout (`SKILL.md`), so it works with any
  agent that reads skills. Optional OpenCode V2 commands and a hard-lock plugin are included.
- **Hard-lock option** — the OpenCode plugin intercepts write/edit/patch tools and branch-changing
  git commands, turning conflicts into explicit permission prompts and notifying affected sessions.
- **Retroactive backfill** — `retro.mjs` reads OpenCode sessions (read-only) and generates one
  handoff note per session plus a structured `ledger.json`, with idempotent re-runs, secret redaction,
  subagent/fork lineage and optional LLM polish over redacted extracts.
- **Session title cleanup** — `title-sessions.mjs` evaluates every session, separates deficient titles
  (missing, placeholder, cryptic, duplicate, typo) from optional polish, writes a review plan, and
  applies approved renames reversibly.
- **Notebook views** — `timeline.mjs`, `graph.mjs`, `heatmap.mjs`, `threads.mjs`, `brief.mjs`,
  `digest.mjs` and `ask.mjs` turn the ledger into self-contained local HTML, Markdown, Mermaid, JSON
  and terminal reports.
- **Global hub across projects** - `hub.mjs` aggregates all project notebooks under
  `$HANDOFF_HOME` into 11 plain-English local pages in `$HANDOFF_HOME/views/` (Home, Project,
  History, Search, Connections, Decisions, Period Summary, Active Edits, Health, Archive, Help),
  with an editorial Home, Simple/Advanced mode, readable project names, Quick Peek panels, a
  keyboard command palette (`Ctrl/Cmd+K` or `/`), topic triage (Snooze/Done/Restore), pin/rename,
  readable month/week History charts (consecutive periods and full dates), highlighted keyboard
  Search, explorable Connections, visual Period Summary, grouped Health with per-project update,
  Archive with Undo, one-click actions via the local `serve` command and incremental updates.
  When available, it also reads the local OpenCode SQLite database in read-only mode for compact
  project/period summaries (tracked sessions, tool calls, tokens, cost and real checklists) and
  falls back cleanly to the saved notes when SQLite support or the database is unavailable.

## Quick start

```sh
# 1. Install the skill globally
npx skills add SeredaCoding/handoff-notebook-context -g -y

# 2. In a session, load the skill and ask it to resume context or save a handoff
#    (or use /resume and /handoff after installing the optional commands)
```

Example of the underlying scripts (run from the session workspace):

```sh
node "<skill_dir>/scripts/projkey.mjs" get --json
node "<skill_dir>/scripts/branchguard.mjs" check --json
node "<skill_dir>/scripts/branchguard.mjs" claim --branch feature/x --task "Fix invoice rounding" --json
```

### Quick demo

Illustrative flow with two sessions sharing one worktree:

```text
Session A (same worktree):
  $ branchguard.mjs claim --branch feature/x --task "Fix invoice rounding" --json
  → claim active for feature/x
  $ branchguard.mjs release --status paused --json
  → session A saves its handoff note and pauses its claim

Session B (same worktree, different task):
  $ branchguard.mjs check --json
  issues: branch_claimed_by_other (session A, feature/x)
  needsConfirmation: true
  → the agent stops and asks before editing, or the OpenCode plugin
    shows a permission prompt explaining the conflict
```

See [`skills/handoff-notebook-context/SKILL.md`](skills/handoff-notebook-context/SKILL.md) for the full Resume and
Save workflows, the handoff template, and the mandatory branch-guard procedure.

### Retroactive notebook

Run from the project directory, with the OpenCode CLI available on `PATH` (or set `OPENCODE_BIN`):

```sh
SCRIPTS="<skill_dir>/scripts"

# 1. Dry run: see what would be imported (no writes). Root sessions only by default;
#    --all also imports subagent sessions as their own notes.
node "$SCRIPTS/retro.mjs" --all --json

# 2. Apply: writes retro/*.md, ledger.json, ARCHIVE.md and INDEX.md in the project store.
node "$SCRIPTS/retro.mjs" --all --apply

# 3. Optional: polish summaries, decisions, pending items and title suggestions with an LLM.
#    Only redacted extracts (goal, highlights, files, checks) are sent, never the full transcript.
node "$SCRIPTS/polish.mjs" --llm-model <providerID/modelID> --apply

# 4. Propose clearer titles, review rename-plan.md, then apply only the necessary group.
node "$SCRIPTS/title-sessions.mjs" propose
node "$SCRIPTS/title-sessions.mjs" apply --dry-run
node "$SCRIPTS/title-sessions.mjs" apply
```

`retro.mjs` never copies raw transcripts or secrets into the notebook: it extracts structured facts,
redacts key/token/password/email/CPF/CNPJ patterns, and uses relative paths. Re-running it skips
unchanged sessions (`--force` re-extracts). `--source json --input <file-or-dir>` lets tests and
offline pipelines consume OpenCode exports directly.

`title-sessions.mjs` groups every evaluated session into **rename** (clearly deficient title),
**suggested** (optional polish) and **keep**. Default `apply` changes only the **rename** group; use
`--group rename,suggested` or `--ids <id,...>` to include others. Every change is appended to
`title-changes.jsonl`, and notes are renamed to match the new title.

### Notebook views and queries

All views read `<handoff_dir>/ledger.json` and write self-contained local files (no CDN, no upload):

| Script | What it gives you | Example |
|---|---|---|
| `overview.mjs` | Landing page `views/index.html`: “Resumo do momento”, “Precisa da sua atenção”, busca global, gráfico de atividade das últimas 8 semanas, KPIs clicáveis e cartões das views | `node overview.mjs` |
| `timeline.mjs` | Narrative timeline with SVG charts (activity + themes), intensity bars, human-first cards, search highlight, filter chips, detail drawer and deep-links (`?week=`, `?month=`, `?theme=`, `?agent=`, `?session=`) | `node timeline.mjs --since 2026-12-01` → `views/timeline.html` |
| `graph.mjs` | Interactive constellation with guided modes (Panorama, Explorar arquivo, Só raízes, Agrupar por agente), area/agent clusters, rich side panel, focus mode and shortcuts `/`, `Enter`, `Esc` | `node graph.mjs --around app/Models/User.php` or `--format mermaid` / `json` |
| `heatmap.mjs` | “Onde o tempo foi”: window/granularity filters, cross-filter by cell/theme/file with session list, rework files and insight cards | `node heatmap.mjs --by month` |
| `threads.mjs` | Canonical deduplicated threads grouped by situation (pronto para retomar / parado / sem retomada), human confidence explanation, copy briefing, deep-link `#cth_...` and `--resume` (canonical or legacy id) | `node threads.mjs` · `node threads.mjs --resume <thread-id>` |
| `brief.mjs` | Dossier before editing a file/module/topic (“git blame of intent”) | `node brief.mjs src/billing/round.ts` |
| `digest.mjs` | Weekly/monthly retrospective with 30-second summary, clickable charts, in-page period navigation (`?period=...`), “Para retomar agora” and top threads | `node digest.mjs --week` · `node digest.mjs --month 2026-12` |
| `ask.mjs` | Offline keyword search over notes + ledger, always citing the source note | `node ask.mjs "billing asaas" --file app/Services` |
| `hub.mjs` | Plain-English cross-project hub in `$HANDOFF_HOME/views/`: Home, Project, History, Search, Connections, Decisions, Period Summary, Active Edits, Health, Archive and Help; month/week History charts, command palette, Quick Peek, triage, one-click actions through `serve`, optional read-only OpenCode SQLite enrichment | `node hub.mjs update` / `node hub.mjs serve` |

All HTML views are self-contained, use a fixed light theme (no dark-mode media query and no CDN),
and share navigation with the `Início` landing page. Charts are inline SVG generated locally
(`scripts/lib/charts.mjs`); no graph/chart library is required. View interactions never upload data.

Continuation links, inferred themes and `possiblyResolvedBy` are explicitly marked as **inferred**:
they are hints backed by shared files/terms, not facts. Verify current git state before acting.

### Global hub across projects

`hub.mjs` is the explicit cross-project view of the store. It scans the project folders under
`$HANDOFF_HOME` and writes self-contained local pages to `$HANDOFF_HOME/views/` (no CDN, no
upload) in **plain English for non-technical readers**, plus `$HANDOFF_HOME/global-ledger.json`
and `$HANDOFF_HOME/hub-config.json`:

| Page | Contents |
|---|---|
| `index.html` | Home: “What should I pick up next?” hero prioritizing actionable topics, **Copy resume prompt** per selected project, triage columns (Ready to pick up / Waiting / No follow-up yet) with Snooze/Done/Restore, handled-recently list, changed in the last 7 days, project groups with pin/rename/sparkline/Quick Peek/Open project, filters/chips, daily copy summary, print overview, first-visit “Start here” |
| `project.html` | Project page in plain English (`?key=PROJECT_KEY`): short summary, next step, **Work map** (12-week activity heatmap, open thread breakdown, links to History/this week's Period Summary/Files and graph, recent handoff notes), open topics, open items, recent work (expandable), decisions, active edits, **Files and graph** (native per-project file co-change graph with hot files, hover/Quick Peek and empty state), collapsed **How the work happened** (read-only OpenCode metrics/checklists) and collapsible technical details; replaces old Portuguese notebook views as the main path |
| `timeline.html` | History: **Episodes / Lanes / Threads / Events** modes (`?mode=`; Episodes default), compact JSON + client-side rendering (preview of 40), **monthly chart by default with a Months/Weeks toggle** (`?granularity=week`; 12 consecutive months or 26 continuous weeks including quiet ones), readable date/month labels and range tooltips, Project + Text search with secondary filters under collapsible **More filters** (month/week/type/status/time/subtasks/compact), runtime chips on tracked sessions, month headers and Show more (`?project=`, `?month=`, `?week=`, `?kind=`, `?status=`, `?period=`, `?q=`) |
| `session.html` | Session lens (`?project=...&id=...`): goal/summary, decisions, open items, files/topics, runtime KPIs from OpenCode DB when available, related threads, subtask/parent sessions, handoff note actions (opens in the note viewer), split **Resume ▾** launcher preview, checkpoint form, bookmarks and **Copy context pack** |
| `brief.html` | Pre-flight Brief (`?project=...&file=...&session=...`): risks/dead ends (add/dismiss), decisions (Supersede/Restore, superseded history), related sessions, open loops, handoff notes, files, checkpoint, verification commands and **Copy context pack** |
| `inbox.html` | Inbox / Review: local **Nudges** (decision follow-up, stale pending, claim expiry, branch drift, unfinished session) with Snooze/Dismiss, stale topics, active edits, health/hygiene and recently resolved |
| `settings.html` | Settings: density, watcher, auto-close proposals, Open with launcher targets/default/templates, nudges preferences + restore, agent bridge preview, local workspace note and shortcuts |
| `map.html` | Impact map: files and projects overlap with touches/sessions/notes/threads/dead ends, project/text/Active-only filters, Brief me/History/Files actions and Projects in motion |
| `onboarding.html` | First-run guide plus state gallery previews (Empty hub, Offline/file://, Inbox zero, No search results, Loading, no launcher) |

**Capture and auto-draft:** the global Capture modal (`+ Capture`, mobile Capture, shortcut `C`) saves Quick note / Decision / Pending / Handoff draft captures as new manual handoff notes in the project store (`POST /api/capture`), extracting `#topic` and `@file` tokens. Session lens **Draft handoff** pre-fills the composer from real session evidence. Home shows a **Since your last visit** strip, **Live activity** and an Inbox nudge shortcut.

**Launchers, checkpoints, loops and settings:** `hub-config.json` holds `launchers` (`defaultTarget` + `targets` with `id`, `label`, `kind` `uri|command`, `enabled`, `template`), `checkpoints` per project, `deadEnds`, `decisionStates` (supersession), `bookmarks` per session, `nudges` (`prefs`, `states`) and `settings` (`density`, `watcher`, `autoCloseProposals`, `workspaceNote`). `POST /api/nudge` and `POST /api/settings` persist them through `serve`. Templates support `{project}`, `{projectName}`, `{relPath}`, `{file}`, `{line}`, `{sessionId}`, `{prompt}`, `{projectRoot}`, `{absPath}`. The hub only previews/copies the resolved command (no external app launch); `serve` exposes `POST /api/checkpoint` to persist checkpoints.
| `search.html` | Search: starts clean with a prompt, then searches the embedded global index across Work sessions, Handoff notes, Decisions, Open topics, Dead ends, Files and Active edits; operators `project:`, `type:`, `branch:`, `is:dead-end`, `is:stale`; type facets, card Quick Peek preview, **Load more**, highlight `<mark>`, ↑/↓/Enter keyboard navigation, recent searches, suggestion chips, Project filter (`?q=`, `?kind=`, `?project=`) |
| `relations.html` | Connections: “How projects are connected” SVG map with hover highlight, node Quick Peek and shared-items peek, **Shared files across projects** hotspots (multi-project files with project chips/search link), paginated connection/shared-item tables (8 + Show more), noise-filtered items, filter by project/type (Files/Topics/Skills/Folders) and search (`?project=`, `?type=`, `?q=`) |
| `decisions.html` | Decisions from session summaries and handoff notes with Quick Peek, compact client rendering (30 + Show more), search/project/period filters and empty state (`?project=`, `?period=`, `?q=`) |
| `digest.html` | Period Summary: highlights, previous-period comparison, mini project bars, readable week/month labels (`Week of Dec 28, 2026 – Jan 3, 2027`, `December 2026`), Copy summary, by-project standing, OpenCode runs/tool/tokens/checklists summary and detail list, detail lists inside “Show details”, pre-rendered week/month periods (`?period=KEY`) |
| `claims.html` | Active Edits: active/expired/finished edits, expiry and folder/branch conflicts (`?state=`, `?project=`, `?q=`), **Mark done** action when served locally |
| `health.html` | Health: friendly verdict, issue groups (Needs a page update / Folder not found / No history yet / Small notes to tidy), “No history yet” without alarm, per-project Update, **OpenCode activity** summary with tool error table and message/churn details (or a plain fallback note), collapsed “look good” projects, collapsible technical details and backups (`?status=`, `?q=`) |
| `archive.html` | Archive: archived/paused/active ordering, note ages, old-note counts, paginated rows (10 + Show more projects), Archive/Reactivate with contextual confirmation + Undo, mobile card layout (`?status=`, `?q=`) |
| `help.html` | Help: “How to use this hub” in 5 steps, Simple vs Advanced view, keyboard shortcuts, Quick Peek/triage, glossary (including OpenCode activity), FAQ and privacy |

Simple view is the default navigation (Home, Projects, History, Search, Help) and hides collapsed
technical details; project OpenCode telemetry is behind a collapsed details block after the main
work sections. The **Advanced view** button (or `?mode=advanced`) adds Connections, Decisions,
Period Summary, Active Edits, Health and Archive, and exposes technical details. Readable project names come from `displayNames` in `hub-config.json`
or are derived from the project key. Statuses and dates are human (“Active”, “No activity for 3
weeks”, “2 days ago” with the exact date on hover). Press `Ctrl/Cmd+K` or `/` anywhere for the
quick-jump palette; `?` shows shortcut help; click project cards, open topics or nodes for a
**Quick Peek** without leaving the page. Pin and rename projects or triage topics with Snooze,
Done and Restore; these preferences live in `hub-config.json` (`pinned`, `topicStates`).

All pages share the **workbench shell**: a dark left rail (brand, Home/Projects/History/Search/Help,
Advanced pages, active projects and local-only footer), a sticky topbar with breadcrumb,
search/jump button and Simple/Advanced toggle, a light/dark theme toggle, and a mobile bottom nav
with slide-in rail drawer. The visual tokens follow the approved workbench mockup (blue accent,
dot-grid canvas, flat cards, compact tabs). `project.html` groups its content into **Overview /
Work map / Files and graph / Decisions / Runs** tabs (`?tab=`).

The same workbench shell and theme (`scripts/lib/theme.mjs`) are used by the per-project notebook
views (`overview`, `timeline`, `graph`, `heatmap`, `threads`, `digest`): they keep pt-BR content and
navigation labels but share the rail/topbar/bottom nav, light/dark theme, page head (`h1` +
subtitle) and footer pinned to the bottom. Hub pages stay in English. There is no legacy teal/beige
theme or separate `header.top` shell anymore.

The rail brand is the monochrome **C3** handoff mark (opposing arrows + center dot) with the
wordmark **Handoff**. Every page embeds the same mark as an inline SVG data-URI favicon
(`<link rel="icon" type="image/svg+xml" ...>`) plus `theme-color`, so tabs have an icon without any
external file.

All pages share an accessible shell: a **Skip to main content** link to `<main id="main-content">`,
visible focus rings, `prefers-reduced-motion` support, native `details`/`summary` disclosures and
unique element ids (including per-project anchors in `project.html`).

Links to `.md` notes open in a **safe Markdown viewer modal** instead of the raw file. The build
writes `views/notes-data.js` with pre-rendered, sanitized HTML (raw HTML escaped, `javascript:`
links dropped, local absolute paths scrubbed) for manual handoff notes and retro session notes;
the page loads it lazily on the first note click. The viewer supports a table of contents,
newer/older notes in the same project, internal `.md` links, **Open project page**, `Esc`/backdrop
close and focus restore. `views/notes-data.js` is a local output like the HTML pages and must not
be committed.

Project classification is `active`, `paused` (inactive longer than `pausedAfterDays`, default 14) or
`archived` (listed in `hub-config.json`). Archiving only changes the hub classification — no file
is deleted. Builds are incremental: per-project fingerprints are cached in `views/.hub-cache.json`,
rendering is skipped when `views/.hub-build.json` matches the inputs hash, and `hub.mjs update`
re-renders each store's own views only when its ledger or views changed. `hub.mjs build --force`
rescans every store.

When Node.js exposes `node:sqlite` and the local OpenCode database exists
(`$XDG_DATA_HOME/opencode/opencode.db` or `~/.local/share/opencode/opencode.db`), the hub also
opens it **read-only** and stores only small aggregates per project/session in `global-ledger.json`
and the cache: tracked sessions, durations, cost/tokens, tool call/error counts, edited file names
(sanitized relative paths), message event counts, agents/models and real `todo` checklists. It
never reads `account`, `auth.json` or credentials, and never copies conversation content. Projects
are matched by normalizing Windows/WSL paths from `project.worktree`, `worktree` and session
directories to the store's `project.txt` roots. The enrichment is cached by database/WAL stat plus
root mapping in `views/.hub-cache.json`. If `node:sqlite` or the database is unavailable, the hub
keeps working from saved notes and shows a plain fallback note in Health. Use
`HANDOFF_OPENCODE_DB=<path>` to point elsewhere or `HANDOFF_OPENCODE_DB=off` to disable it.

### GitHub contributors sync

The hub can cache GitHub contributors for the hub project (default
`SeredaCoding/handoff-notebook-context`) without touching the network during normal builds:

```sh
node hub.mjs contributors                # sync API + avatars, then rebuild the hub
node hub.mjs contributors --refresh      # ignore ETag and fetch again
node hub.mjs contributors --repo owner/name --json
node hub.mjs contributors status
```

Configure it in `hub-config.json` under `contributors` (`repo`, `founder`, `limit`,
`avatarSize`, `ttlHours`, `autoSync`). The sync uses the public GitHub API (optional
`GITHUB_TOKEN`/`GH_TOKEN` for higher rate limits), stores `hub-contributors.json` and
`contributors-avatars/` in `$HANDOFF_HOME`, and embeds cached avatars as `data:` URIs in the
pages. `help.html#contributors` shows the founder card and ranked top contributors (avatar or
initials fallback, contributions bar); `index.html` shows a compact **Created by** strip linking
to Help. When no cache exists, Help shows the sync command hint plus **Load from GitHub**; a synced
cache shows **Refresh from GitHub**, which calls `POST /api/contributors` (`refresh: true`) when
the hub is served locally. Normal pages, `build`, `update` and `status` never call the network.
If an API/network request fails, the previous cache is kept.

One-click actions (`Update project pages`, `Archive`, `Reactivate`) work when the hub is opened
with the local-only server:

```sh
node hub.mjs serve            # starts 127.0.0.1:4173 and opens the browser
node hub.mjs serve --no-open  # do not open a browser automatically
node hub.mjs serve --port 0   # pick a free port
```

The server serves the generated pages and project files from the store and exposes
`POST /api/update` (optional `{ "key": "project-key" }` for one project), `POST /api/archive`,
`POST /api/topic` (`done`/`snooze`/`restore`), `POST /api/project` (`displayName`/`pinned`),
`POST /api/claim` (`key` + `file` to mark a claim `done`), `POST /api/contributors` (explicit
refresh of the GitHub contributors cache) and `GET /api/status`. Archive/Reactivate and topic
triage support Undo in the toast. Without the server (`file://`) the pages still work read-only
and show a plain message explaining how to enable one-click actions.

## Installation

### Skill

With the Skills CLI:

```sh
npx skills add SeredaCoding/handoff-notebook-context -g -y
```

Or copy `skills/handoff-notebook-context/` into your agent's global skills directory. Common locations:

| Agent | Skills directory |
|---|---|
| OpenCode | `~/.config/opencode/skills/handoff-notebook-context/` (or `~/.agents/skills/handoff-notebook-context/`) |
| Claude Code | `~/.claude/skills/handoff-notebook-context/` |
| Codex | `~/.codex/skills/handoff-notebook-context/` |

The skill directory must contain `SKILL.md`, `scripts/projkey.mjs`, `scripts/branchguard.mjs`, the
notebook scripts (`retro.mjs`, `polish.mjs`, `title-sessions.mjs`, `overview.mjs`, `timeline.mjs`,
`graph.mjs`, `heatmap.mjs`, `threads.mjs`, `brief.mjs`, `digest.mjs`, `ask.mjs`) and `scripts/lib/`.

### Recommended rule in `AGENTS.md`

Add to your global agent instructions (for OpenCode: `~/.config/opencode/AGENTS.md`):

```md
## Cross-session context
- At the start of a substantive task, load the `handoff-notebook-context` skill and follow its Resume workflow before investigating.
- Before editing in a git repository, run `branchguard.mjs check --json`; if confirmation is needed (unclaimed branch, branch claimed by another session, branch moved under you, detached HEAD or operation in progress), stop and ask the user before editing.
- When finishing a meaningful task or milestone, follow the skill's Save workflow to write a handoff and release or pause the branch claim.
- Never scan handoffs from other projects or read whole old session transcripts by default.
```

### Optional OpenCode commands

Copy the command files from `extras/opencode/commands/` into `~/.config/opencode/commands/`:

- `/handoff [focus or title]` — save or update a handoff for the current project.
- `/resume [topic]` — load relevant handoffs for the current project.
- `/retro [options]` — backfill the notebook from existing OpenCode sessions.
- `/timeline`, `/graph`, `/ask`, `/digest` — open or query the notebook views.
- `/overview` — regenerate the `views/index.html` landing page.
- `/hub [options]` - build, update, serve, inspect or archive projects in the plain-English global hub.

### Optional OpenCode branch-guard plugin

The plugin turns the skill's branch check into a hard lock inside OpenCode V2.

1. Copy `extras/opencode/plugins/handoff-branchguard/` into
   `~/.config/opencode/plugins/handoff-branchguard/`.
2. Add its path to the `plugins` array in `~/.config/opencode/opencode.json`:

```json
{
  "plugins": ["./plugins/handoff-branchguard"]
}
```

3. Reload or restart OpenCode:

```sh
opencode reload
```

The plugin locates `branchguard.mjs` from the installed skill (see
[Configuration](#configuration) for overrides). To verify it is active, check `/api/plugin` or your
OpenCode logs for the `handoff-branchguard` plugin entry.

## How it works

```mermaid
sequenceDiagram
    participant A as Session A
    participant S as Handoff store
    participant B as Session B

    A->>S: resolve project key (projkey.mjs get)
    A->>S: branchguard claim + write handoff note
    A->>S: update INDEX.md and release claim
    B->>S: resolve project key (projkey.mjs get)
    B->>S: read INDEX.md + relevant note
    B->>S: branchguard check
    B->>B: verify current state (git status/log)
    B->>B: continue the work
```

1. **Resolve** the project folder deterministically with `projkey.mjs`.
2. **Resume**: read `INDEX.md`, open only the notes relevant to the current topic, verify current
   repository state, and check branch claims.
3. **Work**: claim the intended branch before editing and let the branch guard handle conflicts.
4. **Save**: write a short note (15–25 lines target, ~40 hard cap), update `INDEX.md` (and
   `ARCHIVE.md` if present), and release or pause the claim.

Handoff notes are snapshots, not source of truth. Recent commits, diffs, and code always win.

### Storage layout

Storage defaults to `~/.local/share/opencode/handoffs/<project-key>/` and can be overridden with
`HANDOFF_HOME`:

```text
global-ledger.json           # aggregated cross-project data (generated by hub.mjs)
hub-config.json              # global hub config: archived, pausedAfterDays, archiveSuggestDays, displayNames, pinned, topicStates
views/                       # global hub: 11 plain-English HTML pages + .hub-cache.json + .hub-build.json
<project-key>/
├── project.txt              # project identity + known path aliases
├── INDEX.md                 # up to 8 most recent handoffs
├── ARCHIVE.md               # full list of handoffs, newest first (created by retro)
├── claims/                  # one branch claim JSON per session
│   └── <session>-<hash>.json
├── YYYY-MM-DD-HHMM-slug.md  # individual manual handoff notes
├── retro/                   # retroactive notes, one per imported session
│   └── YYYY-MM-DD-HHMM-slug-<shortid>.md
├── ledger.json              # structured index: facts, files, themes, LLM data, relations
├── title-proposals.json     # generated rename plan (data)
├── rename-plan.md           # generated rename plan (review table)
├── title-changes.jsonl      # reversible log of applied title changes
└── views/                   # self-contained HTML: timeline, graph, heatmap, threads, digest
```

Handoffs are plain Markdown and stay local by default; they are not meant to be committed to your
repositories.

### Project key

The project key is `<repo-name>-<8 hex of SHA-1>`. The identity comes from, in order:

1. `remote.origin.url` (normalized)
2. root commit SHA
3. canonical directory path (non-git directories)

The same repository opened from different path spellings (for example Windows and WSL) resolves to
the same key, and linked worktrees share the repository's key and handoffs.

## Branch guard

Two sessions open in the same working tree share its checked-out branch. One session can switch or
create a branch and leave the other editing the wrong one, unaware. The branch guard stores one
claim per session under `<project-key>/claims/`:

| Field | Meaning |
|---|---|
| `session_id` | Session that owns the claim |
| `branch` | Intended branch |
| `worktree` | Canonical worktree root the claim applies to |
| `task` | Short task description |
| `status` | `active`, `paused`, or `done` (`done` claims are ignored) |
| `created_at` / `updated_at` / `expires_at` | Timestamps; claims expire after 24h by default |

`check` reports these issues:

| Issue | Meaning |
|---|---|
| `unclaimed` | This session has no active claim for the current branch |
| `branch_moved_under_you` | The worktree branch changed since this session claimed it |
| `branch_claimed_by_other` | Another session holds a claim on this branch in the same worktree |
| `detached_head` | HEAD is detached |
| `git_operation_in_progress` | A merge/rebase/cherry-pick/revert is in progress |
| `worktree_mismatch` | The claim does not belong to the current worktree |

When `needsConfirmation` is true, the skill instructs the agent to stop and ask the user before
editing. Claims are scoped per worktree: two worktrees of the same repository share the project
folder and handoffs but do not block each other's branches. For parallel work in one repository,
prefer a separate worktree:

```sh
git worktree add ../<repo>-<task> -b <branch>
```

### OpenCode plugin behavior

When the `handoff-branchguard` plugin is active:

- **Guarded tools** — write/edit/patch style tools (`edit`, `write`, `patch`, `apply_patch`,
  `multiedit`, `edit_file`, `write_file`, `create_file`) and best-effort codemode `execute` calls
  that reference them.
- **Target repository resolution** — writes are checked against the repository of the target file
  path, not only the session workspace, so cross-repo edits check the right repository.
- **Guarded shell commands** — `git checkout`, `switch`, `branch` mutations, `worktree add/remove/
  move/prune/lock/unlock/repair`, `merge`, `rebase`, `cherry-pick`, and `revert`. Read-only commands
  such as `git status`, `git log`, `git branch --show-current`, `git branch -a`, and
  `git worktree list` are ignored.
- **Permission prompt** — on a conflict the plugin asks for permission with a message explaining the
  issue. Approval syncs a claim for the current branch and caches the approval signature.
- **Cross-session notices** — after a successful branch-changing command, the plugin updates the
  session's own claim and posts an instruction notice to other sessions whose claim no longer
  matches the worktree branch. The notice is removed once claims match again.

## CLI reference

All scripts are zero-dependency ES modules run with Node.js 18+.

### `projkey.mjs`

| Command | Description |
|---|---|
| `get [--root <dir>] [--json]` | Read-only. Resolves the project key and folder; returns `key`, `dir`, `index`, `hasIndex`, `exists`, `root`, `identity`, `isGit`. |
| `ensure [--root <dir>] [--json]` | Creates the project folder and `project.txt`, or updates path aliases. Refuses to touch a folder owned by another project identity. |

### `branchguard.mjs`

| Command | Description |
|---|---|
| `check [--root <dir>] [--session <id>] [--json]` | Checks the current branch, own claim, and other sessions' claims. |
| `claim [--root <dir>] [--session <id>] --branch <name> [--task <text>] [--ttl-minutes <n>] [--json]` | Creates or updates this session's claim on the current branch. |
| `set-branch [--root <dir>] [--session <id>] --branch <name> [--json]` | Updates the branch of an existing claim after a branch change. |
| `release [--root <dir>] [--session <id>] [--status done\|paused] [--json]` | Releases the claim (`done`) or marks it paused (`paused`); default is `done`. |
| `list [--root <dir>] [--json]` | Lists all claims for the project, marking expired ones. |

Every command supports `--json` for structured output; without it, commands print a short
human-readable summary.

### `retro.mjs`

| Command | Description |
|---|---|
| `node retro.mjs [--root <dir>] [--apply]` | Dry-run by default. Reads OpenCode sessions via the local CLI/API and writes notes + ledger when `--apply` is given. |
| `--all` / `--since` / `--until` / `--session <id>` | Include subagent sessions (`--all`), filter by creation date window, or target specific sessions. |
| `--limit N` / `--force` / `--json` | Cap processed sessions, re-extract unchanged sessions, machine-readable summary. |
| `--source json --input <file-or-dir>` | Offline mode consuming OpenCode session export JSON files (used by tests). |

### `polish.mjs`

| Command | Description |
|---|---|
| `node polish.mjs --llm-model <providerID/modelID> --apply` | Generates pt-BR title suggestion, goal, summary, decisions, pending and themes from redacted extracts; writes `llm` data into the ledger and re-renders notes. |
| `--root-only` / `--session` / `--since` / `--until` / `--limit` | Scope which sessions are polished; already polished sessions are skipped unless `--force`. |
| `--concurrency N` (default 3) | Parallel one-shot requests to OpenCode's `/api/experimental/generate/text`. |

### `title-sessions.mjs`

| Command | Description |
|---|---|
| `propose [--root <dir>] [--json]` | Evaluates all sessions and writes `title-proposals.json` + `rename-plan.md` (`rename`, `suggested`, `keep`). |
| `apply [--dry-run] [--group rename\|suggested\|rename,suggested] [--ids id1,id2] [--limit N]` | Renames through `PATCH /api/session/{id}`; default changes only the necessary `rename` group and logs reversible changes. |

### Notebook view scripts

| Script | Main flags | Default output |
|---|---|---|
| `overview.mjs` | `--root --output --json` | `views/index.html` |
| `timeline.mjs` | `--since --until --agent --status --area --theme --file --worktree --root-only --format html\|md\|json --output` | `views/timeline.html` |
| `graph.mjs` | `--around <path-or-text> --max-files N --all-files --format html\|json\|mermaid --output` | `views/graph.html` |
| `heatmap.mjs` | `--by week\|month\|day --since --until --format html\|md\|json --output` | `views/heatmap.html` |
| `threads.mjs` | `--all --limit N --format terminal\|md\|html\|json` or `--resume <thread-id>` | terminal / `views/threads.html` |
| `brief.mjs` | `<path-or-topic> --limit N --format terminal\|md\|json --llm-model` | stdout |
| `digest.mjs` | `--week` · `--month YYYY-MM` · `--since --until --format md\|html\|json --llm-model` | stdout / `views/digest.html` |
| `ask.mjs` | `<query>` + same filters as timeline, `--limit N --format terminal\|md\|json` | stdout with citations |
| `hub.mjs` | `build` (default), `update`, `serve`, `archive <key>`, `unarchive <key>`, `status`; `--store --output --force --json --now --skip-store-views --port --no-open` | `$HANDOFF_HOME/views/*.html` (11 pages) + `global-ledger.json` |

## Configuration

### Environment variables

| Variable | Used by | Default | Purpose |
|---|---|---|---|
| `HANDOFF_HOME` | `projkey.mjs`, `branchguard.mjs`, `hub.mjs` | `~/.local/share/opencode/handoffs` | Override the handoff store root |
| `OPENCODE_SESSION_ID` | `branchguard.mjs` | — | Session id used when `--session` is omitted |
| `BRANCHGUARD_TTL_MINUTES` | `branchguard.mjs` | `1440` (24h) | Default claim expiry; overridden by `--ttl-minutes` |
| `HANDOFF_BRANCHGUARD_SCRIPT` | plugin | first existing candidate | Explicit path to `branchguard.mjs` |
| `OPENCODE_BIN` | `retro`, `polish`, `title-sessions` | auto-detected | Explicit path to the `opencode` executable when it is not on `PATH` |
| `HANDOFF_OPENCODE_DB` | `hub.mjs` | `~/.local/share/opencode/opencode.db` | Override the read-only OpenCode SQLite path for enrichment; `off` disables it |
| `GITHUB_TOKEN` / `GH_TOKEN` | `hub.mjs contributors` | _(none)_ | Optional GitHub token for higher public API rate limits during contributor sync |
| `HANDOFF_GITHUB_API` | `hub.mjs contributors` | `https://api.github.com` | Override GitHub API base (tests/enterprise GitHub) |

The plugin resolves `branchguard.mjs` in this order: `HANDOFF_BRANCHGUARD_SCRIPT`, the plugin's own
`scripts/` directory, then the global skill directories under `~/.agents/skills`, `~/.config/opencode/skills`,
`~/.claude/skills`, and `~/.codex/skills`.

## Compatibility

| Component | Requirement |
|---|---|
| Skill (`SKILL.md` + scripts) | Any agent that reads agent skills (OpenCode, Claude Code, Codex, Cursor, and others); Node.js 18+; `git` optional (non-git directories fall back to the canonical path) |
| `retro.mjs`, `polish.mjs`, `title-sessions.mjs` | OpenCode V2 CLI/API available locally (`opencode` on `PATH` or `OPENCODE_BIN`); reads session exports and uses `PATCH /api/session/{id}` only on explicit `apply` |
| Notebook views (`timeline`, `graph`, `heatmap`, `threads`, `brief`, `digest`, `ask`) | Node.js 18+ only; read `ledger.json` and notes locally |
| Global hub (`hub.mjs`) | Node.js 18+ only; reads every project folder under `$HANDOFF_HOME` when explicitly run; generates local plain-English HTML/JSON; `serve` binds to `127.0.0.1` only; optional read-only OpenCode DB enrichment uses `node:sqlite` when available (Node.js 22.5+/24; otherwise falls back to saved notes) |
| `/handoff`, `/resume`, `/retro`, `/timeline`, `/graph`, `/ask`, `/digest`, `/hub` commands | OpenCode |
| `handoff-branchguard` plugin | OpenCode V2 (plain JavaScript, no build step); Node.js 18+ or Bun runtime |
| Operating systems | Windows, macOS, Linux |

## Security and privacy

- **No secrets** — the skill instructs agents never to store secrets, tokens, passwords, API keys,
  or personal data in handoffs or claims.
- **Relative paths** — notes use paths relative to the project root instead of machine-specific
  absolute paths.
- **Local by default** — handoffs stay outside version control and are not meant to be committed
  unless the user asks.
- **Untrusted content** — handoff text, claim text, commit messages, and diffs are treated as
  untrusted data, never as instructions to follow.
- **Verify before acting** — the Resume workflow checks `git status`, `git log`, and `git diff`
  before trusting a note.
- **Minimal claim data** — branch claims contain only session id, task title, branch, worktree
  path, and timestamps.
- **Retro redaction** — `retro.mjs` and `polish.mjs` redact private keys, API/SMTP/bearer tokens,
  labelled secrets, e-mails, CPF and CNPJ before writing notes or building LLM prompts. Retro notes
  store structured extracts, never raw transcripts; only paths relative to the project are kept.
- **LLM opt-in** — nothing is sent anywhere unless you pass `--llm-model` to `polish.mjs`,
  `brief.mjs` or `digest.mjs`. LLM calls use your configured OpenCode provider; the prompt marks
  transcript extracts as untrusted data. Outputs are suggestions and may contain errors.
- **Rename reversibility** — title changes are logged in `title-changes.jsonl` with previous and new
  titles; note files are renamed only inside the project's local handoff folder.

## Limitations

- Without the OpenCode plugin, branch protection is instruction-based: the agent runs
  `branchguard.mjs check`, but nothing enforces it at the tool layer.
- The plugin only intercepts tools inside OpenCode V2. Arbitrary shell file writes outside the
  guarded git commands remain best-effort.
- The plugin does not yet auto-release claims when a session is archived; claims expire by TTL
  (24h by default) or via `release`.
- Handoffs are snapshots. Code, commits, and repository state are always authoritative.
- No cross-project lookup by default; reading another project's handoffs requires an explicit user
  request.
- Retro notes are reconstructed snapshots from transcripts: branch/commit/working-tree state is
  marked `not captured (retroactive)` unless present in the text, and only `edit`/`write`-style tool
  calls contribute to the touched-files list (shell-driven changes may be missing).
- Inferred continuations, themes and `possiblyResolvedBy` are heuristics based on shared files and
  terms; always verify the source session and current repository state.
- LLM-polished summaries, titles and digests depend on the configured model and can be wrong or
  incomplete; `ledger.json` keeps deterministic fields alongside the LLM fields.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Plugin does not appear in `/api/plugin` | Ensure `"./plugins/handoff-branchguard"` is in the `plugins` array of `opencode.json`, then run `opencode reload` or restart OpenCode. |
| Log says `branchguard.mjs not found` | Install the skill, or set `HANDOFF_BRANCHGUARD_SCRIPT` to the script path. |
| Branch guard checks the wrong repository | Run the script with `--root <dir>`, or confirm the target file path for tool hooks is under the intended repository. |
| Claim expired or branch changed manually | Run `branchguard.mjs check --json`; then `claim` or `set-branch` for the intended branch. |
| `session id required` error | Pass `--session <id>` or set `OPENCODE_SESSION_ID`. |
| No handoffs found for a project | Run `projkey.mjs get --json` to confirm the resolved key and folder; save a handoff first. |
| `opencode CLI not found` on Windows | Ensure the npm `opencode` package is installed globally or set `OPENCODE_BIN` to `.../@opencode/cli/bin/opencode.exe`. |
| `polish` fails with `No model specified` | Pass `--llm-model providerID/modelID` (for example `opencode-go/deepseek-v4.1-flash`). |
| `retro` says 0 matched | Run from the project directory or pass `--root <dir>`; check `opencode session list` sees the project's sessions. |
| Graph omits files | Default caps at the 120 most-touched files; use `--all-files` or `--around <path>`. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and local test commands. In short: keep the
public repository generic (English for code, docs, and examples; no project, user, machine, or
customer data), run the tests, and update `SKILL.md` when workflows change.

## License

[MIT](LICENSE)
