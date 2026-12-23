import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scripts = path.join(REPO_ROOT, "skills", "handoff-notebook-context", "scripts");
const pluginPath = path.join(REPO_ROOT, "extras", "opencode", "plugins", "handoff-branchguard", "index.js");

const base = path.join(os.tmpdir(), "opencode", "handoff-notebook-context-plugin-fixtures");
fs.rmSync(base, { recursive: true, force: true });
fs.mkdirSync(base, { recursive: true });

const store = path.join(base, "store");
process.env.HANDOFF_HOME = store;
process.env.HANDOFF_BRANCHGUARD_SCRIPT = path.join(scripts, "branchguard.mjs");
delete process.env.OPENCODE_SESSION_ID;

const repo = path.join(base, "repo");
fs.mkdirSync(repo);
const git = (cwd, ...args) =>
  execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
git(repo, "init", "-q", "-b", "main");
git(repo, "config", "user.name", "Test");
git(repo, "config", "user.email", "test@example.com");
git(repo, "remote", "add", "origin", "https://github.com/acme/plugin-test.git");
fs.writeFileSync(path.join(repo, "README.md"), "one\n");
git(repo, "add", ".");
git(repo, "commit", "-q", "-m", "init");

const bg = await import(pathToFileURL(path.join(scripts, "branchguard.mjs")).href);

const hooks = new Map();
const registrations = [];
const assertCalls = [];
const instructionCalls = [];
const sessions = new Map();
let assertImpl = async () => {};

const ctx = {
  app: { version: "test" },
  location: { directory: repo },
  options: {},
  session: {
    get: async ({ sessionID }) => {
      const s = sessions.get(sessionID) || { title: "" };
      return { id: sessionID, title: s.title || "", location: { directory: s.directory || repo } };
    },
    instructions: {
      entry: {
        put: async (input) => instructionCalls.push({ op: "put", ...input }),
        remove: async (input) => instructionCalls.push({ op: "remove", ...input }),
      },
    },
  },
  permission: {
    assert: async (input) => {
      assertCalls.push(input);
      await assertImpl(input);
    },
    hook: async (name, cb) => {
      hooks.set(`permission.${name}`, cb);
      return { dispose: async () => {} };
    },
  },
  tool: {
    hook: async (name, cb) => {
      hooks.set(`tool.${name}`, cb);
      return { dispose: async () => {} };
    },
  },
  event: {
    subscribe: async () => {
      return {
        async *[Symbol.asyncIterator]() {
          // no events in mock
        },
      };
    },
  },
};

const plugin = (await import(pathToFileURL(pluginPath).href)).default;
assert.equal(plugin.id, "handoff-branchguard");
const cleanup = await plugin.setup(ctx);
assert.equal(typeof cleanup, "function");
const before = hooks.get("tool.execute.before");
const after = hooks.get("tool.execute.after");
assert.equal(typeof before, "function");
assert.equal(typeof after, "function");
assert.equal(typeof hooks.get("permission.evaluate"), "function");

const toolEvent = (over) => ({
  tool: "write",
  info: undefined,
  codemode: false,
  sessionID: "ses_A",
  agent: "build",
  messageID: "msg_1",
  id: "call_1",
  input: { filePath: path.join(repo, "README.md"), content: "x" },
  ...over,
});
const shellEvent = (command, sessionID = "ses_A") =>
  toolEvent({ tool: "shell", input: { command }, sessionID });

// 1. First write is unclaimed -> permission prompt; approval creates claim.
await before(toolEvent({}));
assert.equal(assertCalls.length, 1);
assert.equal(assertCalls[0].action, "branchguard");
assert.equal(assertCalls[0].sessionID, "ses_A");
assert.equal(assertCalls[0].resources[1], "main");
assert.match(assertCalls[0].metadata.prompt, /no active branch claim/i);
assert.equal(bg.checkBranch({ root: repo, session: "ses_A" }).claim.branch, "main");
// evaluation hook makes it an explicit ask
const evalEvent = { action: "branchguard", metadata: assertCalls[0].metadata, effect: "deny" };
hooks.get("permission.evaluate")(evalEvent);
assert.equal(evalEvent.effect, "ask");
assert.match(evalEvent.message, /Branch guard/);

// 2. Second write on the claimed branch does not prompt.
await before(toolEvent({ id: "call_2" }));
assert.equal(assertCalls.length, 1);

// 3. Session B cannot edit on branch claimed by A without confirmation.
assertImpl = async () => {
  throw new Error("Tool.Error: denied by user");
};
await assert.rejects(
  before(toolEvent({ sessionID: "ses_B", id: "call_3" })),
  /denied by user/
);
assert.equal(assertCalls.length, 2);
assert.match(assertCalls[1].metadata.prompt, /ses_A/);
assert.match(assertCalls[1].metadata.prompt, /claimed by another session/i);
assert.equal(bg.checkBranch({ root: repo, session: "ses_B" }).claim, null);

// 4. Read-only shell commands are never guarded, even for unclaimed sessions.
assertCalls.length = 0;
await before(shellEvent("git status", "ses_B"));
await before(shellEvent("git branch -a", "ses_B"));
await before(shellEvent("git branch --show-current", "ses_B"));
await before(shellEvent("git worktree list", "ses_B"));
await before(shellEvent("git log --oneline -5", "ses_B"));
await before(toolEvent({ tool: "read", sessionID: "ses_B", input: { filePath: "x" } }));
assert.equal(assertCalls.length, 0);

// 5. Branch-changing shell command is guarded (unclaimed B -> prompt).
assertImpl = async () => {};
await before(shellEvent("git checkout -b feat/b", "ses_B"));
assert.equal(assertCalls.length, 1);
assert.match(assertCalls[0].metadata.prompt, /no active branch claim/i);

// 6. After a successful checkout, session A claim syncs and other sessions are notified.
bg.claimBranch({ root: repo, session: "ses_A", branch: "main", task: "main work" });
bg.claimBranch({ root: repo, session: "ses_C", branch: "main", task: "C work" });
git(repo, "checkout", "-q", "-b", "feat/a");
await after(shellEvent("git checkout -b feat/a", "ses_A").valueOf() && {
  ...shellEvent("git checkout -b feat/a", "ses_A"),
  status: "completed",
  result: {},
});
const claimA = bg.checkBranch({ root: repo, session: "ses_A" }).claim;
assert.equal(claimA.branch, "feat/a");
const noticeC = instructionCalls.find(
  (c) => c.op === "put" && c.sessionID === "ses_C" && c.key === "branchguard"
);
assert.ok(noticeC, "expected instruction notice to ses_C");
assert.match(noticeC.value, /feat\/a/);
assert.match(noticeC.value, /main/);

// 7. Now A runs `git checkout main`; after hook syncs claim to main and notifies C clearing notice (C still claims main? C claims main, branch now main -> remove notice).
instructionCalls.length = 0;
git(repo, "checkout", "-q", "main");
await after({ ...shellEvent("git checkout main", "ses_A"), status: "completed", result: {} });
assert.equal(bg.checkBranch({ root: repo, session: "ses_A" }).claim.branch, "main");
assert.ok(
  instructionCalls.some((c) => c.op === "remove" && c.sessionID === "ses_C" && c.key === "branchguard"),
  "expected notice removal when claim matches new branch"
);

// 8. Failed git command does not sync claim.
git(repo, "checkout", "-q", "-b", "feat/fail");
const claimBefore = bg.checkBranch({ root: repo, session: "ses_A" }).claim.branch;
await after({ ...shellEvent("git checkout nope", "ses_A"), status: "error", error: {} });
assert.equal(bg.checkBranch({ root: repo, session: "ses_A" }).claim.branch, claimBefore);

// 9. Codemode execute calling write/edit is guarded when unclaimed.
assertCalls.length = 0;
await before(
  toolEvent({
    tool: "execute",
    codemode: true,
    sessionID: "ses_D",
    input: { code: 'await tools.edit({ path: "README.md" });' },
  })
);
assert.equal(assertCalls.length, 1);
// execute with read-only code is not guarded
await before(
  toolEvent({ tool: "execute", codemode: true, sessionID: "ses_D", input: { code: "return 1 + 1;" } })
);
assert.equal(assertCalls.length, 1);

// 10. Non-git directory: writes are not guarded.
const plain = path.join(base, "plain");
fs.mkdirSync(plain);
sessions.set("ses_P", { directory: plain, title: "plain" });
assertCalls.length = 0;
await before(toolEvent({ sessionID: "ses_P", input: { filePath: path.join(plain, "a.txt") } }));
assert.equal(assertCalls.length, 0);

// 11. Permission rejection propagates; assert error is not swallowed.
assertImpl = async () => {
  const err = new Error("branch confirmation rejected");
  err.name = "ToolError";
  throw err;
};
await assert.rejects(
  before(toolEvent({ sessionID: "ses_E", id: "call_E" })),
  /branch confirmation rejected/
);

// 12. Cross-repo target path: write to another repo checks that repo's branch guard.
const repo2 = path.join(base, "repo2");
fs.mkdirSync(repo2);
git(repo2, "init", "-q", "-b", "main");
git(repo2, "config", "user.name", "Test");
git(repo2, "config", "user.email", "test@example.com");
git(repo2, "remote", "add", "origin", "https://github.com/acme/plugin-test-2.git");
fs.writeFileSync(path.join(repo2, "a.txt"), "a\n");
git(repo2, "add", ".");
git(repo2, "commit", "-q", "-m", "init");
bg.claimBranch({ root: repo, session: "ses_cross", branch: "main", task: "in repo" });
sessions.set("ses_cross", { directory: repo, title: "cross" });
assertCalls.length = 0;
assertImpl = async () => {};
await before(
  toolEvent({
    sessionID: "ses_cross",
    tool: "write",
    input: { path: path.join(repo2, "b.txt"), content: "b" },
  })
);
assert.equal(assertCalls.length, 1, "write to another repo must be checked against that repo");
const canonical = (p) => {
  const resolved = fs.realpathSync.native(p);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
};
assert.equal(
  canonical(assertCalls[0].resources[0]),
  canonical(repo2),
  "write to another repo must be checked against that repo"
);
assert.match(assertCalls[0].metadata.prompt, /no active branch claim/i);
// A second repo call after approval (claim created in repo2) does not prompt again.
await before(
  toolEvent({
    sessionID: "ses_cross",
    tool: "write",
    input: { path: path.join(repo2, "c.txt"), content: "c" },
  })
);
assert.equal(assertCalls.length, 1);

// 13. Non-git target path under a git session workspace is not guarded.
sessions.set("ses_files", { directory: repo, title: "files" });
assertCalls.length = 0;
await before(
  toolEvent({
    sessionID: "ses_files",
    tool: "write",
    input: { path: path.join(base, "plain", "note.txt"), content: "note" },
  })
);
assert.equal(assertCalls.length, 0);

await cleanup();
console.log("plugin tests: ALL PASSED");
console.log({
  assertCalls: assertCalls.length,
  instructionCalls: instructionCalls.length,
  hooks: [...hooks.keys()],
});
