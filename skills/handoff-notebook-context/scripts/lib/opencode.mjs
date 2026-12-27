// Minimal adapter around the OpenCode CLI/API used by the retro and polish workflows.

import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const MAX_BUFFER = 512 * 1024 * 1024;

let cached = null;

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

function pathDirs() {
  return String(process.env.PATH || "")
    .split(path.delimiter)
    .filter(Boolean);
}

function resolveBinary() {
  if (cached) return cached;
  const override = process.env.OPENCODE_BIN;
  if (override && isFile(override)) {
    cached = { bin: override, shell: false };
    return cached;
  }

  const candidates = [];
  const addNpmCandidates = () => {
    const roots = [process.env.APPDATA, process.env.LOCALAPPDATA, process.env.npm_config_prefix]
      .filter(Boolean)
      .map((p) => path.join(p, "npm"));
    for (const root of roots) {
      candidates.push(path.join(root, "node_modules", "@opencode", "cli", "bin", "opencode.exe"));
      candidates.push(path.join(root, "node_modules", "@opencode", "cli", "bin", "opencode"));
    }
  };

  if (process.platform === "win32") {
    addNpmCandidates();
    for (const dir of pathDirs()) {
      candidates.push(path.join(dir, "opencode.exe"));
      candidates.push(path.join(dir, "node_modules", "@opencode", "cli", "bin", "opencode.exe"));
    }
    const found = candidates.find(isFile);
    if (found && found.toLowerCase().endsWith(".exe")) {
      cached = { bin: found, shell: false };
      return cached;
    }
    // Last resort: the .cmd shim needs a shell on Windows.
    for (const dir of pathDirs()) {
      const shim = path.join(dir, "opencode.cmd");
      if (isFile(shim)) {
        cached = { bin: shim, shell: true };
        return cached;
      }
    }
  } else {
    for (const dir of pathDirs()) {
      const candidate = path.join(dir, "opencode");
      if (isFile(candidate)) {
        cached = { bin: candidate, shell: false };
        return cached;
      }
    }
    for (const candidate of [
      path.join(os.homedir(), ".opencode", "bin", "opencode"),
      path.join(os.homedir(), ".local", "bin", "opencode"),
      "/usr/local/bin/opencode",
    ]) {
      if (isFile(candidate)) {
        cached = { bin: candidate, shell: false };
        return cached;
      }
    }
  }

  throw new Error(
    "opencode CLI not found. Install OpenCode or set OPENCODE_BIN to its executable path."
  );
}

function runSync(args, options = {}) {
  const { bin, shell } = resolveBinary();
  return execFileSync(bin, args, {
    cwd: options.cwd,
    encoding: "utf8",
    maxBuffer: options.maxBuffer || MAX_BUFFER,
    env: { ...process.env, ...(options.env || {}) },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
    shell,
  });
}

async function runAsync(args, options = {}) {
  const { bin, shell } = resolveBinary();
  const { stdout } = await execFileAsync(bin, args, {
    cwd: options.cwd,
    encoding: "utf8",
    maxBuffer: options.maxBuffer || MAX_BUFFER,
    env: { ...process.env, ...(options.env || {}) },
    windowsHide: true,
    shell,
  });
  return stdout;
}

export function clearOpenCodeBinaryCache() {
  cached = null;
}

export function runOpenCode(args, options = {}) {
  return runSync(args, options);
}

export function runOpenCodeAsync(args, options = {}) {
  return runAsync(args, options);
}

export function listProjectSessions({ cwd }) {
  const raw = runSync(["session", "list", "--format", "json", "-n", "1000"], { cwd });
  const list = JSON.parse(raw);
  if (!Array.isArray(list) || list.length === 0) {
    return { projectId: null, sessions: [] };
  }
  const projectId = list.find((s) => s.projectId)?.projectId || null;
  if (!projectId) return { projectId: null, sessions: list };
  const sessions = [];
  let pathQuery = `/api/session?project=${encodeURIComponent(projectId)}&limit=200`;
  for (let page = 0; page < 50; page++) {
    const out = runSync(["api", "get", pathQuery], { cwd });
    const payload = JSON.parse(out);
    if (Array.isArray(payload.data)) sessions.push(...payload.data);
    else if (Array.isArray(payload)) sessions.push(...payload);
    const next = payload.cursor && payload.cursor.next;
    if (!next) break;
    pathQuery = `/api/session?cursor=${encodeURIComponent(next)}`;
  }
  if (sessions.length === 0) {
    return {
      projectId,
      sessions: list.map((s) => ({
        id: s.id,
        title: s.title,
        parentID: s.parentID || null,
        location: { directory: s.directory },
        time: { created: s.created, updated: s.updated },
      })),
    };
  }
  return { projectId, sessions };
}

export function exportSession(id, options = {}) {
  const raw = runSync(["session", "export", id], { cwd: options.cwd });
  return JSON.parse(raw);
}

export async function generateText({ prompt, model, cwd, timeoutMs = 180000 }) {
  const body = { prompt };
  if (model) body.model = model;
  const raw = await runAsync(
    ["api", "post", "/api/experimental/generate/text", "--data", JSON.stringify(body)],
    { cwd }
  );
  const parsed = JSON.parse(raw);
  const text = parsed && parsed.data && parsed.data.text;
  if (typeof text !== "string") throw new Error("generate endpoint returned no text");
  return text;
}

export function renameSession(id, title, options = {}) {
  const raw = runSync(
    [
      "api",
      "patch",
      `/api/session/${encodeURIComponent(id)}`,
      "--data",
      JSON.stringify({ title }),
    ],
    { cwd: options.cwd }
  );
  return raw.trim() ? JSON.parse(raw) : { ok: true };
}
