# handoff-context

An agent skill for lightweight **cross-session context**. It keeps a project-scoped "shift
notebook": short structured handoff notes that a new session reads at the start of a task, so it
knows what earlier sessions changed without re-reading full conversation transcripts.

- **Project-isolated**: a deterministic helper derives the project folder from the git repository
  identity. The model never guesses which project it is in.
- **Cheap**: read only a small index plus the relevant note (hundreds of tokens) instead of an
  entire session transcript (tens of thousands of tokens).
- **Portable**: plain Markdown files stored outside your repositories; the helper is a
  zero-dependency Node script that works on Windows, macOS and Linux.
- **Branch-guarded**: each session records its intended branch per worktree. Another session (or
  a branch moved under you) requires confirmation before editing; an optional OpenCode plugin
  enforces it on write/edit tools and branch-changing git commands.
- **Agent-agnostic skill**: follows the open agent skills layout, so it works with any agent that
  reads `SKILL.md` skills. Optional OpenCode commands and plugin are included.

## Install

With the Skills CLI:

```sh
npx skills add SeredaCoding/handoff-context -g -y
```

Or copy `skills/handoff-context/` into your agent's global skills directory (for OpenCode:
`~/.config/opencode/skills/handoff-context/`).

Optional OpenCode commands (`/handoff` and `/resume`): copy the files from
`extras/opencode/commands/` into `~/.config/opencode/commands/`.

Optional OpenCode branch-guard plugin: copy `extras/opencode/plugins/handoff-branchguard/` into
`~/.config/opencode/plugins/handoff-branchguard/` and add its path to `plugins` in
`~/.config/opencode/opencode.json`:

```json
{
  "plugins": ["./plugins/handoff-branchguard"]
}
```

Then reload (`opencode reload`) or restart OpenCode. The plugin looks for `branchguard.mjs` in the
installed skill; keep `HANDOFF_BRANCHGUARD_SCRIPT` unset unless you need a custom path.

## Recommended rule in `AGENTS.md`

Add to your global agent instructions (for OpenCode: `~/.config/opencode/AGENTS.md`):

```md
## Cross-session context
- At the start of a substantive task, load the `handoff-context` skill and follow its Resume workflow before investigating.
- Before editing in a git repository, run `branchguard.mjs check --json`; if confirmation is needed (unclaimed branch, branch claimed by another session, branch moved under you, detached HEAD or operation in progress), stop and ask the user before editing.
- When finishing a meaningful task or milestone, follow the skill's Save workflow to write a handoff and release or pause the branch claim.
- Never scan handoffs from other projects or read whole old session transcripts by default.
```

## How it works

```
# Resolve the current project's handoff folder (read-only)
node "<skill_dir>/scripts/projkey.mjs" get --json

# Create it / register a path alias (refuses identity conflicts)
node "<skill_dir>/scripts/projkey.mjs" ensure --json

# Branch guard: check/claim/update/release this session's branch intention
node "<skill_dir>/scripts/branchguard.mjs" check --json
node "<skill_dir>/scripts/branchguard.mjs" claim --branch feature/x --task "Fix invoice rounding" --json
node "<skill_dir>/scripts/branchguard.mjs" set-branch --branch feature/x --json
node "<skill_dir>/scripts/branchguard.mjs" release --status done --json
```

Storage defaults to `~/.local/share/opencode/handoffs/<project-key>/` and can be overridden with
the `HANDOFF_HOME` environment variable. Each project folder contains:

```
<project-key>/
├── project.txt      # project identity + known path aliases
├── INDEX.md         # up to 8 most recent handoffs
├── ARCHIVE.md       # optional: full list of handoffs, newest first
├── claims/          # one branch claim JSON per session
└── YYYY-MM-DD-HHMM-slug.md
```

The project key is `<repo-name>-<8 hex of SHA-1>` where the identity comes from, in order:
`remote.origin.url` (normalized) → root commit SHA → canonical path. The same repository opened
from different path spellings (e.g. Windows and WSL) resolves to the same key, and worktrees
share the repository's key.

## Branch guard

In a shared working tree, two sessions can accidentally edit the branch that the other session
checked out. The branch guard fixes this by storing one claim per session under
`<project-key>/claims/` (branch, worktree, task, status, 24h expiry by default):

- `check` reports `unclaimed`, `branch_moved_under_you`, `branch_claimed_by_other`,
  `detached_head`, `git_operation_in_progress` and `worktree_mismatch`.
- The skill instructs the agent to stop and ask before editing when `needsConfirmation` is true.
- The optional OpenCode plugin enforces the same check before `write`/`edit`/`patch` tools and
  before branch-changing git commands (`checkout`, `switch`, `branch`, `worktree`, `merge`,
  `rebase`, `cherry-pick`, `revert`), showing a permission prompt on conflicts. After a successful
  branch change it updates the session claim and posts a notice to other sessions whose claim no
  longer matches the branch.
- Claims are scoped per worktree: two worktrees of the same repository share the project folder
  and handoffs, but do not block each other's branches. For parallel work in one repository,
  prefer `git worktree add ../<repo>-<task> -b <branch>`.

## Requirements

- Node.js 18+
- `git` (optional; non-git directories fall back to the canonical path)

## Notes

- The skill instructs the agent to never store secrets, tokens or personal data in handoffs, to
  use paths relative to the project root, and to verify the current state (`git diff`/`git log`)
  before trusting a note.
- Handoffs stay local by default and are not meant to be committed to repositories.
- The plugin only intercepts tools inside OpenCode V2. Without the plugin, branch protection is
  instruction-based (the agent runs `branchguard.mjs check`); arbitrary shell file writes outside
  the guarded commands remain best-effort.

## License

MIT — see [LICENSE](LICENSE).
