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

Works with **OpenCode**, **Claude Code**, **Codex**, **Cursor**, and any agent that reads `SKILL.md`.

```sh
npx skills add SeredaCoding/handoff-notebook-context -g -y
```

Listed on [skills.sh](https://skills.sh/seredacoding/handoff-notebook-context) · See
[CHANGELOG.md](CHANGELOG.md) for release notes.

## Table of contents

- [Why handoff-notebook-context](#why-handoff-notebook-context)
- [Features](#features)
- [Quick start](#quick-start)
  - [Quick demo](#quick-demo)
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

The skill directory must contain `SKILL.md`, `scripts/projkey.mjs`, and `scripts/branchguard.mjs`.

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
<project-key>/
├── project.txt              # project identity + known path aliases
├── INDEX.md                 # up to 8 most recent handoffs
├── ARCHIVE.md               # optional: full list of handoffs, newest first
├── claims/                  # one branch claim JSON per session
│   └── <session>-<hash>.json
└── YYYY-MM-DD-HHMM-slug.md  # individual handoff notes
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

## Configuration

### Environment variables

| Variable | Used by | Default | Purpose |
|---|---|---|---|
| `HANDOFF_HOME` | `projkey.mjs`, `branchguard.mjs` | `~/.local/share/opencode/handoffs` | Override the handoff store root |
| `OPENCODE_SESSION_ID` | `branchguard.mjs` | — | Session id used when `--session` is omitted |
| `BRANCHGUARD_TTL_MINUTES` | `branchguard.mjs` | `1440` (24h) | Default claim expiry; overridden by `--ttl-minutes` |
| `HANDOFF_BRANCHGUARD_SCRIPT` | plugin | first existing candidate | Explicit path to `branchguard.mjs` |

The plugin resolves `branchguard.mjs` in this order: `HANDOFF_BRANCHGUARD_SCRIPT`, the plugin's own
`scripts/` directory, then the global skill directories under `~/.agents/skills`, `~/.config/opencode/skills`,
`~/.claude/skills`, and `~/.codex/skills`.

## Compatibility

| Component | Requirement |
|---|---|
| Skill (`SKILL.md` + scripts) | Any agent that reads agent skills (OpenCode, Claude Code, Codex, Cursor, and others); Node.js 18+; `git` optional (non-git directories fall back to the canonical path) |
| `/handoff` and `/resume` commands | OpenCode |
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

## Troubleshooting

| Symptom | Fix |
|---|---|
| Plugin does not appear in `/api/plugin` | Ensure `"./plugins/handoff-branchguard"` is in the `plugins` array of `opencode.json`, then run `opencode reload` or restart OpenCode. |
| Log says `branchguard.mjs not found` | Install the skill, or set `HANDOFF_BRANCHGUARD_SCRIPT` to the script path. |
| Branch guard checks the wrong repository | Run the script with `--root <dir>`, or confirm the target file path for tool hooks is under the intended repository. |
| Claim expired or branch changed manually | Run `branchguard.mjs check --json`; then `claim` or `set-branch` for the intended branch. |
| `session id required` error | Pass `--session <id>` or set `OPENCODE_SESSION_ID`. |
| No handoffs found for a project | Run `projkey.mjs get --json` to confirm the resolved key and folder; save a handoff first. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and local test commands. In short: keep the
public repository generic (English for code, docs, and examples; no project, user, machine, or
customer data), run the tests, and update `SKILL.md` when workflows change.

## License

[MIT](LICENSE)
