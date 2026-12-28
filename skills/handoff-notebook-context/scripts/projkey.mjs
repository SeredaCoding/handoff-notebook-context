#!/usr/bin/env node
// projkey.mjs — deterministic per-project key/directory resolver for handoff notes.
// Zero dependencies. Works on Windows, macOS and Linux (Node 18+).
//
// Usage:
//   node projkey.mjs get [--root <dir>] [--json]
//   node projkey.mjs ensure [--root <dir>] [--json]
//
// Store location: $HANDOFF_HOME, or ~/.local/share/opencode/handoffs
// Each project gets its own folder: <store>/<repo-name>-<hash8>/

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export class UserError extends Error {
  constructor(message, code = 1) {
    super(message);
    this.name = "UserError";
    this.code = code;
  }
}

function fail(message, code = 1) {
  throw new UserError(message, code);
}

export function git(cwd, args) {
  try {
    return execFileSync("git", ["-C", cwd, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: true,
    }).trim();
  } catch {
    return "";
  }
}

export function realDir(input) {
  const resolved = path.resolve(input);
  try {
    return fs.realpathSync.native(resolved);
  } catch {
    try {
      return fs.realpathSync(resolved);
    } catch {
      return resolved;
    }
  }
}

export function normalizePathForHash(p) {
  let out = realDir(p).replace(/\\/g, "/");
  if (out.length > 1) out = out.replace(/\/+$/, "");
  if (process.platform === "win32") out = out.toLowerCase();
  return out;
}

function slugify(name) {
  const slug = String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "project";
}

// Normalize a git remote URL into a stable host/owner/repo-like identity.
function normalizeRemote(raw) {
  let url = String(raw || "").trim();
  if (!url) return "";

  // Local filesystem remotes: keep them distinguishable without pretending they are URLs.
  const looksLocal =
    /^[a-zA-Z]:[\\/]/.test(url) || // C:\...
    url.startsWith("/") ||
    url.startsWith("./") ||
    url.startsWith("../") ||
    url.startsWith("file://");
  if (looksLocal) {
    let local = url.replace(/^file:\/\//i, "");
    if (/^\/[a-zA-Z]:\//.test(local)) local = local.slice(1); // file:///C:/...
    return `path:${normalizePathForHash(local)}`;
  }

  // scp-like: git@host:owner/repo.git
  const scp = url.match(/^[^@/\s]+@([^:/\s]+):(.+)$/);
  if (scp) {
    url = `${scp[1]}/${scp[2]}`;
  } else {
    url = url.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, ""); // strip scheme
    url = url.replace(/^[^/@]+@/, ""); // strip credentials/user
  }

  url = url.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+/, "");
  url = url.replace(/\/+$/, "").replace(/\.git$/i, "");
  return url.toLowerCase();
}

function repoSegmentFromRemote(normalized) {
  if (!normalized || normalized.startsWith("path:")) return "";
  const parts = normalized.split("/").filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "";
}

export function resolveProject(startDir) {
  if (!fs.existsSync(startDir)) fail(`root directory not found: ${startDir}`);
  const start = realDir(startDir);
  const top = git(start, ["rev-parse", "--show-toplevel"]);

  if (top) {
    const root = realDir(top);
    const remoteRaw = git(root, ["config", "--get", "remote.origin.url"]);
    const normalizedRemote = normalizeRemote(remoteRaw);

    let repoName = repoSegmentFromRemote(normalizedRemote);
    if (!repoName) {
      // Stable name across worktrees: derive from the common git dir's parent when possible.
      const commonRaw = git(root, ["rev-parse", "--git-common-dir"]);
      if (commonRaw) {
        const commonDir = realDir(path.resolve(root, commonRaw));
        repoName = path.basename(commonDir) === ".git" ? path.basename(path.dirname(commonDir)) : path.basename(commonDir);
      }
      if (!repoName) repoName = path.basename(root);
    }

    let identity = "";
    if (normalizedRemote) {
      identity = `git:remote:${normalizedRemote}`;
    } else {
      const roots = git(root, ["rev-list", "--max-parents=0", "HEAD"])
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (roots.length) {
        identity = `git:root-commit:${roots[0]}`;
      }
    }
    if (!identity) identity = `path:${normalizePathForHash(root)}`;

    return {
      isGit: true,
      root,
      repoName: slugify(repoName),
      identity,
    };
  }

  return {
    isGit: false,
    root: start,
    repoName: slugify(path.basename(start)),
    identity: `path:${normalizePathForHash(start)}`,
  };
}

export function storeRoot() {
  const env = process.env.HANDOFF_HOME;
  if (env && env.trim()) return path.resolve(env.trim());
  return path.join(os.homedir(), ".local", "share", "opencode", "handoffs");
}

export function projectInfo(startDir) {
  const project = resolveProject(startDir);
  const hash = createHash("sha1").update(project.identity).digest("hex").slice(0, 8);
  const key = `${project.repoName}-${hash}`;
  const store = storeRoot();
  const dir = path.join(store, key);
  const metaFile = path.join(dir, "project.txt");
  const indexPath = path.join(dir, "INDEX.md");

  let meta = null;
  if (fs.existsSync(metaFile)) {
    try {
      meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    } catch {
      fail(`cannot parse ${metaFile}; fix or remove it manually`);
    }
    if (!meta || meta.identity !== project.identity || meta.key !== key) {
      fail(
        `refusing to use ${dir}: it belongs to a different project identity ` +
          `(${meta && meta.identity ? meta.identity : "unknown"}). ` +
          `Use a different HANDOFF_HOME or remove the conflicting folder.`
      );
    }
  }

  return { ...project, key, store, dir, metaFile, indexPath, meta, exists: fs.existsSync(dir) };
}

export function ensureProject(startDir) {
  const info = projectInfo(startDir);
  fs.mkdirSync(info.dir, { recursive: true });

  const roots = new Set(Array.isArray(info.meta?.roots) ? info.meta.roots : []);
  roots.add(info.root);

  const meta = {
    key: info.key,
    identity: info.identity,
    roots: [...roots],
  };
  fs.writeFileSync(info.metaFile, JSON.stringify(meta, null, 2) + "\n", "utf8");
  return { ...info, meta, exists: true };
}

function parseArgs(argv) {
  const args = [...argv];
  const command = args.shift();
  let root = process.cwd();
  let json = false;
  while (args.length) {
    const arg = args.shift();
    if (arg === "--json") {
      json = true;
    } else if (arg === "--root") {
      const value = args.shift();
      if (!value) fail("--root requires a directory", 2);
      root = value;
    } else if (arg.startsWith("--root=")) {
      root = arg.slice("--root=".length);
    } else {
      fail(`unknown argument: ${arg}`, 2);
    }
  }
  return { command, root, json };
}

function main() {
  const { command, root, json } = parseArgs(process.argv.slice(2));

  if (!command || command === "--help" || command === "-h" || command === "help") {
    process.stdout.write(
      [
        "projkey — deterministic project key for cross-session handoffs",
        "",
        "Usage:",
        "  node projkey.mjs get    [--root <dir>] [--json]   Resolve the project's handoff folder (no writes)",
        "  node projkey.mjs ensure [--root <dir>] [--json]   Create the folder and project.txt, refusing identity conflicts",
        "",
        "Environment:",
        "  HANDOFF_HOME   Override the handoff store (default: ~/.local/share/opencode/handoffs)",
        "",
      ].join("\n")
    );
    return;
  }

  if (command !== "get" && command !== "ensure") fail(`unknown command: ${command}`, 2);

  const info = command === "ensure" ? ensureProject(root) : projectInfo(root);
  const payload = {
    key: info.key,
    dir: info.dir,
    index: info.indexPath,
    hasIndex: fs.existsSync(info.indexPath),
    exists: info.exists,
    root: info.root,
    identity: info.identity,
    isGit: info.isGit,
  };

  if (json) {
    process.stdout.write(JSON.stringify(payload, null, 2) + "\n");
  } else {
    process.stdout.write(info.dir + "\n");
  }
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
    process.stderr.write(`projkey: ${error && error.message ? error.message : error}\n`);
    process.exit(code);
  }
}
