# Contributing

Thanks for taking the time to improve `handoff-notebook-context`.

## Guidelines

- Keep the repository generic: use English for code, docs, commit messages, and examples.
- Do not include project, user, machine, or customer data, and never commit secrets, tokens, or
  credentials.
- Keep scripts zero-dependency and compatible with Node.js 18+ on Windows, macOS, and Linux.
- Update `SKILL.md` when workflows change, and update `README.md` / `CHANGELOG.md` when behavior or
  installation steps change.
- Keep handoff notes and claims local; do not add generated handoffs to the repository.

## Local checks

Run the syntax checks and tests before opening a pull request:

```sh
for f in skills/handoff-notebook-context/scripts/*.mjs skills/handoff-notebook-context/scripts/lib/*.mjs skills/handoff-notebook-context/scripts/lib/hub/*.mjs; do node --check "$f"; done
node --check extras/opencode/plugins/handoff-branchguard/index.js
node tests/branchguard.test.mjs
node tests/plugin.test.mjs
node tests/retro.test.mjs
node tests/hub.test.mjs
```

The tests use temporary directories only and do not touch your real handoff store or git
configuration.

## Commit style

Use a Gitmoji, a conventional type, and an objective English title:

```text
<gitmoji> <type>: <short imperative title>
```

The body should explain new files, or follow `Before` / `After` / `Reason` for changes to existing
files.

## Pull requests

- Keep changes focused and explain the problem and the behavior change.
- Reference related issues when applicable.
- Confirm the local checks above pass.
- Mention any documentation or workflow updates included in the change.
