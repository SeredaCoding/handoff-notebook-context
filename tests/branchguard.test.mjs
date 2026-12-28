import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scripts = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "skills", "handoff-notebook-context", "scripts");
const bg = await import(pathToFileURL(path.join(scripts, "branchguard.mjs")).href);
const pk = await import(pathToFileURL(path.join(scripts, "projkey.mjs")).href);

const base = path.join(os.tmpdir(), "opencode", "handoff-notebook-context-bg-fixtures");
fs.rmSync(base, { recursive: true, force: true });
fs.mkdirSync(base, { recursive: true });

const store = path.join(base, "store");
process.env.HANDOFF_HOME = store;
delete process.env.OPENCODE_SESSION_ID;

const repo = path.join(base, "repo");
fs.mkdirSync(repo);
function git(cwd, ...args) {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
}
git(repo, "init", "-q", "-b", "main");
git(repo, "config", "user.name", "Test");
git(repo, "config", "user.email", "test@example.com");
git(repo, "remote", "add", "origin", "https://github.com/acme/bg-test.git");
fs.writeFileSync(path.join(repo, "README.md"), "one\n");
git(repo, "add", ".");
git(repo, "commit", "-q", "-m", "init");

const cli = path.join(scripts, "branchguard.mjs");
function runCli(args, opts = {}) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: opts.cwd || repo,
    encoding: "utf8",
    env: { ...process.env, ...(opts.env || {}) },
  });
}
function jsonCli(args, opts = {}) {
  const r = runCli([...args, "--json"], opts);
  assert.equal(r.status, 0, `CLI failed: ${r.stderr}`);
  return JSON.parse(r.stdout);
}
const codes = (res) => res.issues.map((i) => i.code);

// 1. unclaimed
let res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.equal(res.applicable, true);
assert.equal(res.needsConfirmation, true);
assert.deepEqual(codes(res), ["unclaimed"]);

// 2. claim A, check A ok, B sees conflict
const claimedA = bg.claimBranch({ root: repo, session: "ses_A", branch: "main", task: "Task A" });
assert.equal(claimedA.claim.branch, "main");
res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.equal(res.needsConfirmation, false);
assert.equal(res.claim.session_id, "ses_A");
res = bg.checkBranch({ root: repo, session: "ses_B" });
assert.equal(res.needsConfirmation, true);
assert.ok(codes(res).includes("unclaimed"));
assert.ok(codes(res).includes("branch_claimed_by_other"));
assert.equal(res.others.length, 1);
assert.equal(res.others[0].session_id, "ses_A");

// 3. B claims same branch -> sharing confirmation both ways
bg.claimBranch({ root: repo, session: "ses_B", branch: "main", task: "Task B" });
res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.ok(codes(res).includes("branch_claimed_by_other"));
res = bg.checkBranch({ root: repo, session: "ses_B" });
assert.ok(codes(res).includes("branch_claimed_by_other"));

// 4. release B done -> A clean, B unclaimed
const released = bg.releaseClaim({ root: repo, session: "ses_B", status: "done" });
assert.equal(released.claim.status, "done");
res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.equal(res.needsConfirmation, false);
res = bg.checkBranch({ root: repo, session: "ses_B" });
assert.deepEqual(codes(res), ["unclaimed", "branch_claimed_by_other"]);

// 5. branch moved under A + B claims new branch
git(repo, "checkout", "-q", "-b", "feat/a");
res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.ok(codes(res).includes("branch_moved_under_you"));
bg.claimBranch({ root: repo, session: "ses_B", branch: "feat/a", task: "Task B2" });
res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.ok(codes(res).includes("branch_moved_under_you"));
assert.ok(codes(res).includes("branch_claimed_by_other"));
res = bg.checkBranch({ root: repo, session: "ses_B" });
assert.equal(res.needsConfirmation, false);

// set-branch clears A's moved issue
const setA = bg.setBranch({ root: repo, session: "ses_A", branch: "feat/a" });
assert.equal(setA.claim.branch, "feat/a");
res = bg.checkBranch({ root: repo, session: "ses_A" });
assert.ok(!codes(res).includes("branch_moved_under_you"));
assert.ok(codes(res).includes("branch_claimed_by_other"));

// 6. worktree isolation
git(repo, "checkout", "-q", "main");
git(repo, "branch", "feat/wt");
const wt = path.join(base, "wt");
git(repo, "worktree", "add", "-q", wt, "feat/wt");
const keyRepo = pk.projectInfo(repo).key;
const keyWt = pk.projectInfo(wt).key;
assert.equal(keyRepo, keyWt, "worktrees share project key");
bg.claimBranch({ root: repo, session: "ses_M", branch: "main", task: "main work" });
bg.claimBranch({ root: wt, session: "ses_W", branch: "feat/wt", task: "wt work" });
res = bg.checkBranch({ root: repo, session: "ses_M" });
assert.ok(!codes(res).includes("branch_moved_under_you") || res.claim.branch === "main");
assert.equal(res.others.some((c) => c.session_id === "ses_W"), false, "other worktree claim must not appear");
res = bg.checkBranch({ root: wt, session: "ses_W" });
assert.equal(res.needsConfirmation, false);
assert.equal(res.others.length, 0);
assert.equal(res.branch, "feat/wt");
assert.equal(bg.checkBranch({ root: repo, session: "ses_M" }).worktree !== bg.checkBranch({ root: wt, session: "ses_W" }).worktree, true, "worktrees are distinguished");

// 7. expiry (library deterministic time)
const old = new Date(Date.now() - 2 * 60 * 60 * 1000);
bg.claimBranch({ root: repo, session: "ses_OLD", branch: "main", task: "old", ttlMinutes: 1, now: old });
res = bg.checkBranch({ root: repo, session: "ses_M" });
assert.equal(res.others.some((c) => c.session_id === "ses_OLD"), false);
let listed = bg.listClaims({ root: repo });
assert.equal(listed.claims.find((c) => c.session_id === "ses_OLD").expired, true);
res = bg.checkBranch({ root: repo, session: "ses_OLD" });
assert.ok(codes(res).includes("unclaimed"));
assert.equal(res.expiredClaim.session_id, "ses_OLD");

// 8. paused claim still warns other sessions
bg.claimBranch({ root: repo, session: "ses_P", branch: "main", task: "paused work" });
bg.releaseClaim({ root: repo, session: "ses_P", status: "paused" });
res = bg.checkBranch({ root: repo, session: "ses_M" });
assert.ok(codes(res).includes("branch_claimed_by_other"), "paused claim should warn");
assert.equal(res.others.find((c) => c.session_id === "ses_P").status, "paused");

// 9. detached HEAD
git(repo, "checkout", "-q", "--detach", "HEAD");
res = bg.checkBranch({ root: repo, session: "ses_M" });
assert.ok(codes(res).includes("detached_head"));
assert.equal(res.detached, true);
git(repo, "checkout", "-q", "main");

// 10. not a git repository
const plain = path.join(base, "plain");
fs.mkdirSync(plain);
res = bg.checkBranch({ root: plain, session: "ses_plain" });
assert.equal(res.applicable, false);
assert.equal(res.needsConfirmation, false);
assert.deepEqual(codes(res), ["not_git"]);

// 11. CLI behavior + missing session
let r = runCli(["check"], { env: { OPENCODE_SESSION_ID: "" } });
assert.notEqual(r.status, 0);
assert.match(r.stderr, /session id required/);
r = runCli(["check"], { env: { OPENCODE_SESSION_ID: "ses_M" } });
assert.equal(r.status, 0);
assert.match(r.stdout, /project:/);
const cliClaim = jsonCli(["claim", "--root", repo, "--session", "ses_CLI", "--branch", "main", "--task", "CLI task"]);
assert.equal(cliClaim.claim.branch, "main");
const cliCheck = jsonCli(["check", "--root", repo, "--session", "ses_CLI"]);
assert.equal(cliCheck.claim.session_id, "ses_CLI");
const cliSet = jsonCli(["set-branch", "--root", wt, "--session", "ses_W", "--branch", "feat/wt"]);
assert.equal(cliSet.claim.branch, "feat/wt");
const cliReleased = jsonCli(["release", "--root", repo, "--session", "ses_CLI", "--status", "done"]);
assert.equal(cliReleased.claim.status, "done");
const cliList = jsonCli(["list", "--root", repo]);
assert.ok(cliList.claims.some((c) => c.session_id === "ses_CLI"));

// 12. git subprocesses hide console windows on Windows
for (const file of ["projkey.mjs", "branchguard.mjs"]) {
  const source = fs.readFileSync(path.join(scripts, file), "utf8");
  assert.match(
    source,
    /execFileSync\("git",[\s\S]*?windowsHide:\s*true/,
    `${file} must hide git console windows`
  );
}

console.log("branchguard tests: ALL PASSED");
console.log("checks:", {
  projectKey: keyRepo,
  claimsDir: cliClaim.claimsDir,
  cliReleased: cliReleased.claim.status,
  totalClaims: cliList.claims.length,
});
