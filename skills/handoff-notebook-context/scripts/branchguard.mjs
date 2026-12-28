#!/usr/bin/env node
// branchguard.mjs — cross-session branch claims for the handoff-notebook-context skill.
// Zero dependencies. Works on Windows, macOS and Linux (Node 18+).
//
// Usage:
//   node branchguard.mjs check      [--root <dir>] [--session <id>] [--json]
//   node branchguard.mjs claim      [--root <dir>] [--session <id>] --branch <name> [--task <text>] [--ttl-minutes <n>] [--json]
//   node branchguard.mjs set-branch [--root <dir>] [--session <id>] --branch <name> [--json]
//   node branchguard.mjs release    [--root <dir>] [--session <id>] [--status done|paused] [--json]
//   node branchguard.mjs list       [--root <dir>] [--json]
//
// Claims live in <project-dir>/claims/<session>.json. Each session owns one file, so two
// sessions never overwrite each other. Expired or `done` claims are ignored.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  UserError,
  ensureProject,
  normalizePathForHash,
  projectInfo,
} from "./projkey.mjs";

const DEFAULT_TTL_MINUTES = 1440;
const CLAIM_STATUSES = new Set(["active", "paused", "done"]);

function runGit(cwd, args) {
  try {
    return {
      ok: true,
      out: execFileSync("git", ["-C", cwd, ...args], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      }).trim(),
    };
  } catch (error) {
    return {
      ok: false,
      out: "",
      err: error && error.stderr ? String(error.stderr).trim() : "",
    };
  }
}

function nowMsOf(options = {}) {
  if (options.now === undefined || options.now === null) return Date.now();
  const value = options.now instanceof Date ? options.now.getTime() : new Date(options.now).getTime();
  if (!Number.isFinite(value)) throw new UserError(`invalid date: ${options.now}`, 2);
  return value;
}

function iso(ms) {
  return new Date(ms).toISOString();
}

function resolveSession(options) {
  const raw = options.session ?? process.env.OPENCODE_SESSION_ID ?? "";
  const sessionId = String(raw).trim();
  if (!sessionId) {
    throw new UserError(
      "session id required: pass --session <id> or set OPENCODE_SESSION_ID",
      2
    );
  }
  return sessionId;
}

function normalizeTtl(value) {
  if (value === undefined || value === null || value === "") {
    const env = process.env.BRANCHGUARD_TTL_MINUTES;
    if (env !== undefined && env !== "") return normalizeTtl(env);
    return DEFAULT_TTL_MINUTES;
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new UserError("--ttl-minutes must be a non-negative number", 2);
  return n;
}

function claimsDirOf(info) {
  return path.join(info.dir, "claims");
}

// One deterministic file per session id; a hash suffix prevents collisions after sanitizing.
function claimFileOf(claimsDir, sessionId) {
  const safe =
    String(sessionId)
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 72) || "session";
  const hash = createHash("sha1").update(String(sessionId)).digest("hex").slice(0, 8);
  return path.join(claimsDir, `${safe}-${hash}.json`);
}

function readJson(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeJsonAtomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n", "utf8");
  try {
    fs.renameSync(tmp, file);
  } catch {
    try {
      fs.rmSync(file, { force: true });
      fs.renameSync(tmp, file);
    } catch {
      fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
      fs.rmSync(tmp, { force: true });
    }
  }
}

function normalizeClaimRecord(raw) {
  if (!raw || typeof raw.session_id !== "string" || !raw.session_id.trim()) return null;
  return {
    session_id: raw.session_id,
    task: typeof raw.task === "string" ? raw.task : "",
    branch: typeof raw.branch === "string" ? raw.branch : "",
    worktree: typeof raw.worktree === "string" ? raw.worktree : "",
    status: CLAIM_STATUSES.has(raw.status) ? raw.status : "active",
    created_at: typeof raw.created_at === "string" ? raw.created_at : "",
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : "",
    expires_at: typeof raw.expires_at === "string" ? raw.expires_at : "",
  };
}

function expiryMsOf(claim) {
  const expires = Date.parse(claim.expires_at || "");
  if (Number.isFinite(expires)) return expires;
  const updated = Date.parse(claim.updated_at || claim.created_at || "");
  return Number.isFinite(updated) ? updated + DEFAULT_TTL_MINUTES * 60_000 : 0;
}

function isExpired(claim, atMs) {
  return expiryMsOf(claim) <= atMs;
}

function readClaimFile(file) {
  return normalizeClaimRecord(readJson(file));
}

function loadAllClaims(info) {
  const dir = claimsDirOf(info);
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir)) {
    if (!entry.endsWith(".json") || entry.endsWith(".tmp")) continue;
    const claim = readClaimFile(path.join(dir, entry));
    if (claim) out.push(claim);
  }
  out.sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)));
  return out;
}

function normalizeWorktree(worktree) {
  if (!worktree) return "";
  return normalizePathForHash(worktree);
}

function gitState(root, isGit) {
  if (!isGit) {
    return {
      isGit: false,
      branch: null,
      detached: false,
      headSha: null,
      operations: [],
      gitDir: null,
    };
  }

  const sym = runGit(root, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
  const branch = sym.ok && sym.out ? sym.out : null;
  const head = runGit(root, ["rev-parse", "--verify", "HEAD"]);
  const headSha = head.ok && head.out ? head.out : null;
  const detached = !branch && Boolean(headSha);

  let gitDir = null;
  const absolute = runGit(root, ["rev-parse", "--absolute-git-dir"]);
  if (absolute.ok && absolute.out) {
    gitDir = absolute.out;
  } else {
    const rel = runGit(root, ["rev-parse", "--git-dir"]);
    if (rel.ok && rel.out) gitDir = path.resolve(root, rel.out);
  }

  const operations = [];
  if (gitDir) {
    const markers = [
      ["rebase-merge", "rebase"],
      ["rebase-apply", "rebase"],
      ["MERGE_HEAD", "merge"],
      ["CHERRY_PICK_HEAD", "cherry-pick"],
      ["REVERT_HEAD", "revert"],
      ["BISECT_LOG", "bisect"],
    ];
    const seen = new Set();
    for (const [marker, name] of markers) {
      if (!seen.has(name) && fs.existsSync(path.join(gitDir, marker))) {
        seen.add(name);
        operations.push(name);
      }
    }
  }

  return { isGit: true, branch, detached, headSha, operations, gitDir };
}

function publicClaim(claim) {
  if (!claim) return null;
  return {
    session_id: claim.session_id,
    task: claim.task,
    branch: claim.branch,
    worktree: claim.worktree,
    status: claim.status,
    created_at: claim.created_at,
    updated_at: claim.updated_at,
    expires_at: claim.expires_at,
  };
}

function issue(code, message, details = undefined) {
  const entry = { code, severity: "confirm", message };
  if (details !== undefined) entry.details = details;
  return entry;
}

function suggestionFor(issues) {
  const codes = new Set(issues.map((i) => i.code));
  if (codes.has("branch_claimed_by_other")) {
    return "Confirm with the user that sharing this branch is intended, or switch/create a different branch or a separate worktree before editing.";
  }
  if (codes.has("branch_moved_under_you")) {
    return "Confirm the intended branch with the user; either update this session's claim or switch back before editing.";
  }
  if (codes.has("unclaimed")) {
    return "Confirm the intended branch with the user, then claim it for this session before editing.";
  }
  if (codes.has("detached_head") || codes.has("git_operation_in_progress")) {
    return "Confirm with the user before editing a detached HEAD or a repository with an operation in progress.";
  }
  if (codes.has("worktree_mismatch")) {
    return "Confirm the worktree with the user, then update the claim for this worktree before editing.";
  }
  return "No branch confirmation needed.";
}

export function checkBranch(options = {}) {
  const root = options.root || process.cwd();
  const sessionId = resolveSession(options);
  const atMs = nowMsOf(options);
  const info = projectInfo(root);
  const claimsDir = claimsDirOf(info);
  const worktree = info.root;
  const worktreeNorm = normalizeWorktree(worktree);
  const state = gitState(info.root, info.isGit);
  const allClaims = loadAllClaims(info);

  const ownRaw = allClaims.find((c) => c.session_id === sessionId) || null;
  const ownClaim =
    ownRaw && ownRaw.status !== "done" && !isExpired(ownRaw, atMs) ? ownRaw : null;
  const activeClaims = allClaims.filter((c) => c.status !== "done" && !isExpired(c, atMs));
  const sameWorktree = activeClaims.filter(
    (c) => normalizeWorktree(c.worktree) === worktreeNorm
  );
  const others = sameWorktree
    .filter((c) => c.session_id !== sessionId)
    .map(publicClaim);

  const issues = [];
  if (!state.isGit) {
    issues.push({
      code: "not_git",
      severity: "info",
      message: "Not a git repository; branch guard does not apply.",
    });
  } else {
    if (state.detached) {
      issues.push(
        issue(
          "detached_head",
          `HEAD is detached${state.headSha ? ` at ${state.headSha.slice(0, 8)}` : ""}; no branch is checked out.`
        )
      );
    }
    if (state.operations.length) {
      issues.push(
        issue(
          "git_operation_in_progress",
          `A git operation is in progress (${state.operations.join(", ")}).`
        )
      );
    }
    if (!ownClaim) {
      issues.push(
        issue(
          "unclaimed",
          "This session has no active branch claim.",
          { stale_expired: Boolean(ownRaw && ownRaw.status !== "done" && isExpired(ownRaw, atMs)) }
        )
      );
    }
    if (ownClaim && ownClaim.branch && state.branch && ownClaim.branch !== state.branch) {
      issues.push(
        issue(
          "branch_moved_under_you",
          `This session claimed '${ownClaim.branch}', but the worktree is now on '${state.branch}'.`,
          { claimed_branch: ownClaim.branch, current_branch: state.branch }
        )
      );
    }
    if (
      ownClaim &&
      ownClaim.worktree &&
      normalizeWorktree(ownClaim.worktree) !== worktreeNorm
    ) {
      issues.push(
        issue(
          "worktree_mismatch",
          "This session's claim belongs to a different worktree.",
          { claimed_worktree: ownClaim.worktree, current_worktree: worktree }
        )
      );
    }
    if (state.branch) {
      const sameBranch = others.filter((c) => c.branch === state.branch);
      if (sameBranch.length) {
        issues.push(
          issue(
            "branch_claimed_by_other",
            `Branch '${state.branch}' in this worktree is claimed by another session (${sameBranch
              .map((c) => c.session_id)
              .join(", ")}).`,
            { branch: state.branch, claims: sameBranch }
          )
        );
      }
    }
  }

  const needsConfirmation = issues.some((i) => i.severity === "confirm");
  const signature = createHash("sha1")
    .update(
      JSON.stringify({
        v: 1,
        project: info.key,
        worktree: worktreeNorm,
        branch: state.branch || "",
        detached: state.detached,
        head: state.detached ? state.headSha || "" : "",
        operations: [...state.operations].sort(),
        ownClaim: ownClaim
          ? {
              branch: ownClaim.branch,
              status: ownClaim.status,
              worktree: normalizeWorktree(ownClaim.worktree),
            }
          : null,
        issues: issues.map((i) => i.code).sort(),
        others: others
          .map((c) => ({
            session_id: c.session_id,
            branch: c.branch,
            status: c.status,
          }))
          .sort((a, b) => `${a.session_id}|${a.branch}`.localeCompare(`${b.session_id}|${b.branch}`)),
      })
    )
    .digest("hex");

  return {
    key: info.key,
    dir: info.dir,
    claimsDir,
    sessionID: sessionId,
    isGit: state.isGit,
    applicable: state.isGit,
    worktree,
    branch: state.branch,
    detached: state.detached,
    headSha: state.headSha,
    gitOperations: state.operations,
    claim: publicClaim(ownClaim),
    expiredClaim:
      ownRaw && ownRaw.status !== "done" && isExpired(ownRaw, atMs) ? publicClaim(ownRaw) : null,
    others,
    issues,
    needsConfirmation,
    signature,
    suggestion: suggestionFor(issues),
    timestamp: iso(atMs),
  };
}

function writeClaim(info, claim) {
  const dir = claimsDirOf(info);
  fs.mkdirSync(dir, { recursive: true });
  const file = claimFileOf(dir, claim.session_id);
  writeJsonAtomic(file, claim);
  return file;
}

export function claimBranch(options = {}) {
  const root = options.root || process.cwd();
  const sessionId = resolveSession(options);
  const info = ensureProject(root);
  const state = gitState(info.root, info.isGit);
  if (!state.isGit) throw new UserError("not a git repository; branch guard does not apply", 1);

  const requested = String(options.branch || "").trim();
  const branch = requested || state.branch || "";
  if (!branch) {
    throw new UserError(
      "branch required: pass --branch <name> when HEAD is detached or no branch is checked out",
      2
    );
  }

  const dir = claimsDirOf(info);
  const file = claimFileOf(dir, sessionId);
  const existing = readClaimFile(file);
  const atMs = nowMsOf(options);
  const ttlMinutes = normalizeTtl(options.ttlMinutes);
  const status = options.status || "active";
  if (!CLAIM_STATUSES.has(status)) throw new UserError(`invalid --status: ${status}`, 2);

  const claim = {
    session_id: sessionId,
    task:
      options.task !== undefined
        ? String(options.task).trim()
        : existing && existing.task
          ? existing.task
          : "",
    branch,
    worktree: info.root,
    status,
    created_at: existing && existing.created_at ? existing.created_at : iso(atMs),
    updated_at: iso(atMs),
    expires_at: iso(atMs + ttlMinutes * 60_000),
  };

  writeClaim(info, claim);
  return { key: info.key, dir: info.dir, claimsDir: dir, file, claim: publicClaim(claim) };
}

export function setBranch(options = {}) {
  const root = options.root || process.cwd();
  const sessionId = resolveSession(options);
  const info = ensureProject(root);
  const state = gitState(info.root, info.isGit);
  if (!state.isGit) throw new UserError("not a git repository; branch guard does not apply", 1);

  const requested = String(options.branch || "").trim();
  const branch = requested || state.branch || "";
  if (!branch) {
    throw new UserError(
      "branch required: pass --branch <name> when HEAD is detached or no branch is checked out",
      2
    );
  }

  const dir = claimsDirOf(info);
  const file = claimFileOf(dir, sessionId);
  const existing = readClaimFile(file);
  const atMs = nowMsOf(options);
  const ttlMinutes = normalizeTtl(options.ttlMinutes);

  const claim = {
    session_id: sessionId,
    task:
      options.task !== undefined
        ? String(options.task).trim()
        : existing && existing.task
          ? existing.task
          : "",
    branch,
    worktree: info.root,
    status: "active",
    created_at: existing && existing.created_at ? existing.created_at : iso(atMs),
    updated_at: iso(atMs),
    expires_at: iso(atMs + ttlMinutes * 60_000),
  };

  writeClaim(info, claim);
  return {
    key: info.key,
    dir: info.dir,
    claimsDir: dir,
    file,
    claim: publicClaim(claim),
    created: !existing,
  };
}

export function releaseClaim(options = {}) {
  const root = options.root || process.cwd();
  const sessionId = resolveSession(options);
  const info = projectInfo(root);
  const status = options.status || "done";
  if (status !== "done" && status !== "paused") {
    throw new UserError("--status must be 'done' or 'paused'", 2);
  }

  const dir = claimsDirOf(info);
  const file = claimFileOf(dir, sessionId);
  const existing = readClaimFile(file);
  if (!existing) {
    return {
      key: info.key,
      dir: info.dir,
      claimsDir: dir,
      file: null,
      released: false,
      claim: null,
    };
  }

  const atMs = nowMsOf(options);
  const ttlMinutes = normalizeTtl(options.ttlMinutes);
  const claim = {
    ...existing,
    task:
      options.task !== undefined ? String(options.task).trim() : existing.task || "",
    status,
    updated_at: iso(atMs),
    expires_at:
      status === "paused"
        ? iso(atMs + ttlMinutes * 60_000)
        : existing.expires_at || iso(atMs),
  };
  writeClaim(info, claim);
  return {
    key: info.key,
    dir: info.dir,
    claimsDir: dir,
    file,
    released: true,
    claim: publicClaim(claim),
  };
}

export function listClaims(options = {}) {
  const root = options.root || process.cwd();
  const info = projectInfo(root);
  const atMs = nowMsOf(options);
  const claims = loadAllClaims(info).map((c) => ({
    ...publicClaim(c),
    expired: c.status !== "done" && isExpired(c, atMs),
  }));
  return { key: info.key, dir: info.dir, claimsDir: claimsDirOf(info), claims };
}

function parseArgs(argv) {
  const args = [...argv];
  const command = args.shift();
  const options = { root: process.cwd(), json: false };
  while (args.length) {
    const arg = args.shift();
    if (arg === "--json") {
      options.json = true;
    } else if (arg === "--root") {
      const value = args.shift();
      if (!value) throw new UserError("--root requires a directory", 2);
      options.root = value;
    } else if (arg.startsWith("--root=")) {
      options.root = arg.slice("--root=".length);
    } else if (arg === "--session") {
      const value = args.shift();
      if (!value) throw new UserError("--session requires an id", 2);
      options.session = value;
    } else if (arg.startsWith("--session=")) {
      options.session = arg.slice("--session=".length);
    } else if (arg === "--branch") {
      const value = args.shift();
      if (!value) throw new UserError("--branch requires a name", 2);
      options.branch = value;
    } else if (arg.startsWith("--branch=")) {
      options.branch = arg.slice("--branch=".length);
    } else if (arg === "--task") {
      const value = args.shift();
      if (value === undefined) throw new UserError("--task requires text", 2);
      options.task = value;
    } else if (arg.startsWith("--task=")) {
      options.task = arg.slice("--task=".length);
    } else if (arg === "--ttl-minutes") {
      const value = args.shift();
      if (!value) throw new UserError("--ttl-minutes requires a number", 2);
      options.ttlMinutes = value;
    } else if (arg.startsWith("--ttl-minutes=")) {
      options.ttlMinutes = arg.slice("--ttl-minutes=".length);
    } else if (arg === "--status") {
      const value = args.shift();
      if (!value) throw new UserError("--status requires a value", 2);
      options.status = value;
    } else if (arg.startsWith("--status=")) {
      options.status = arg.slice("--status=".length);
    } else {
      throw new UserError(`unknown argument: ${arg}`, 2);
    }
  }
  return { command, options };
}

function usage() {
  return [
    "branchguard — cross-session branch claims for handoff-notebook-context",
    "",
    "Usage:",
    "  node branchguard.mjs check      [--root <dir>] [--session <id>] [--json]",
    "  node branchguard.mjs claim      [--root <dir>] [--session <id>] --branch <name> [--task <text>] [--ttl-minutes <n>] [--json]",
    "  node branchguard.mjs set-branch [--root <dir>] [--session <id>] --branch <name> [--json]",
    "  node branchguard.mjs release    [--root <dir>] [--session <id>] [--status done|paused] [--json]",
    "  node branchguard.mjs list       [--root <dir>] [--json]",
    "",
    "Environment:",
    "  OPENCODE_SESSION_ID      Session id used when --session is omitted",
    "  BRANCHGUARD_TTL_MINUTES  Claim lifetime (default: 1440 = 24h)",
    "  HANDOFF_HOME             Override the handoff store",
    "",
  ].join("\n");
}

function printHuman(command, result) {
  if (command === "check") {
    const lines = [
      `project: ${result.key}`,
      `worktree: ${result.worktree}`,
      `branch: ${result.branch || (result.detached ? "(detached)" : "(none)")}`,
      `claim: ${result.claim ? `${result.claim.status} ${result.claim.branch}` : "(none)"}`,
    ];
    if (result.others.length) {
      lines.push(
        `other claims: ${result.others
          .map((c) => `${c.session_id} [${c.status} ${c.branch}]`)
          .join(", ")}`
      );
    }
    if (result.issues.length) {
      lines.push(`issues: ${result.issues.map((i) => i.code).join(", ")}`);
    }
    lines.push(`needs confirmation: ${result.needsConfirmation ? "yes" : "no"}`);
    lines.push(`suggestion: ${result.suggestion}`);
    return lines.join("\n") + "\n";
  }
  if (command === "list") {
    if (!result.claims.length) return "no claims\n";
    return (
      result.claims
        .map(
          (c) =>
            `${c.session_id} | ${c.status}${c.expired ? " (expired)" : ""} | ${c.branch} | ${c.worktree}${c.task ? ` | ${c.task}` : ""}`
        )
        .join("\n") + "\n"
    );
  }
  if (command === "release") {
    if (!result.released) return "no claim to release\n";
    return `${result.claim.session_id} -> ${result.claim.status}\n`;
  }
  return `${result.claim.session_id} -> ${result.claim.status} ${result.claim.branch} (${result.file})\n`;
}

function main() {
  const { command, options } = parseArgs(process.argv.slice(2));
  if (!command || command === "--help" || command === "-h" || command === "help") {
    process.stdout.write(usage());
    return;
  }

  let result;
  if (command === "check") result = checkBranch(options);
  else if (command === "claim") result = claimBranch(options);
  else if (command === "set-branch") result = setBranch(options);
  else if (command === "release") result = releaseClaim(options);
  else if (command === "list") result = listClaims(options);
  else throw new UserError(`unknown command: ${command}`, 2);

  if (options.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  else process.stdout.write(printHuman(command, result));
}

function isMainModule() {
  try {
    const entry = process.argv[1] ? fs.realpathSync(process.argv[1]) : "";
    return entry && entry === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  try {
    main();
  } catch (error) {
    const code = error && Number.isInteger(error.code) ? error.code : 1;
    process.stderr.write(`branchguard: ${error && error.message ? error.message : error}\n`);
    process.exit(code);
  }
}
