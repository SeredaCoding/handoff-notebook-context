// handoff-branchguard — OpenCode V2 plugin for cross-session branch claims.
//
// It loads the branchguard module from the installed handoff-notebook-context skill and:
// - requires confirmation before edit/write/patch tools when the session has no claim,
//   its claim moved to another branch, or another session claims the current branch;
// - requires confirmation before branch-changing git commands (checkout/switch/branch/...);
// - syncs this session's claim after a successful branch change and notifies other
//   sessions whose claim no longer matches the worktree branch;
// - turns the `branchguard` permission assertion into an explicit user prompt.
//
// Plain JavaScript (no build step) for OpenCode V2. Works with Node 18+ / Bun.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PLUGIN_ID = "handoff-branchguard";
const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url));
const GLOBAL_STATE_KEY = "__handoffBranchguardState";

const WRITE_TOOLS = new Set([
  "edit",
  "write",
  "patch",
  "apply_patch",
  "multiedit",
  "edit_file",
  "write_file",
  "create_file",
]);

const SHELL_TOOLS = new Set(["shell", "bash", "powershell", "sh", "cmd", "terminal"]);
const CODEMODE_TOOLS = new Set(["execute", "codemode"]);
const BRANCH_MUTATIONS = new Set([
  "checkout",
  "switch",
  "merge",
  "rebase",
  "cherry-pick",
  "revert",
]);
const BRANCH_CREATE_FLAGS = new Set([
  "-d",
  "-D",
  "-m",
  "-M",
  "-c",
  "-C",
  "-f",
  "--delete",
  "--move",
  "--copy",
  "--force",
  "--set-upstream-to",
  "-u",
  "--unset-upstream",
  "--edit-description",
  "--track",
  "--no-track",
  "-t",
]);
const WORKTREE_MUTATIONS = new Set(["add", "remove", "move", "prune", "lock", "unlock", "repair"]);

function logWarn(message) {
  try {
    console.warn(`[${PLUGIN_ID}] ${message}`);
  } catch {
    // ignore logging failures
  }
}

function findBranchguardScript(explicit) {
  const candidates = [];
  if (explicit) candidates.push(String(explicit));
  if (process.env.HANDOFF_BRANCHGUARD_SCRIPT) {
    candidates.push(process.env.HANDOFF_BRANCHGUARD_SCRIPT);
  }
  candidates.push(path.join(PLUGIN_DIR, "scripts", "branchguard.mjs"));

  const home = os.homedir();
  candidates.push(
    path.join(home, ".agents", "skills", "handoff-notebook-context", "scripts", "branchguard.mjs"),
    path.join(home, ".config", "opencode", "skills", "handoff-notebook-context", "scripts", "branchguard.mjs"),
    path.join(home, ".claude", "skills", "handoff-notebook-context", "scripts", "branchguard.mjs"),
    path.join(home, ".codex", "skills", "handoff-notebook-context", "scripts", "branchguard.mjs")
  );

  for (const candidate of candidates) {
    try {
      if (candidate && fs.existsSync(candidate)) return candidate;
    } catch {
      // ignore invalid candidate
    }
  }
  return null;
}

async function loadBranchguard(explicit) {
  const script = findBranchguardScript(explicit);
  if (!script) {
    logWarn(
      "branchguard.mjs not found. Install the handoff-notebook-context skill (or set HANDOFF_BRANCHGUARD_SCRIPT)."
    );
    return null;
  }
  try {
    const mod = await import(pathToFileURL(script).href);
    const required = ["checkBranch", "claimBranch"];
    for (const name of required) {
      if (typeof mod[name] !== "function") {
        throw new Error(`branchguard.mjs is missing ${name}()`);
      }
    }
    return mod;
  } catch (error) {
    logWarn(`failed to load ${script}: ${error && error.message ? error.message : error}`);
    return null;
  }
}

function toolBase(tool) {
  const raw = String(tool || "").toLowerCase();
  const parts = raw.split(/[.\s/]+/);
  return parts[parts.length - 1] || raw;
}

function isWriteTool(tool) {
  const raw = String(tool || "").toLowerCase();
  if (WRITE_TOOLS.has(raw) || WRITE_TOOLS.has(toolBase(raw))) return true;
  return /(^|[._-])(edit|write|patch|apply_patch|multiedit)$/.test(raw);
}

function isShellTool(tool) {
  const raw = String(tool || "").toLowerCase();
  return SHELL_TOOLS.has(raw) || SHELL_TOOLS.has(toolBase(raw));
}

function isCodemodeTool(tool) {
  const raw = String(tool || "").toLowerCase();
  return CODEMODE_TOOLS.has(raw) || CODEMODE_TOOLS.has(toolBase(raw));
}

// Best-effort: detect edit/write tool usage inside a codemode `execute` tool script.
function codemodeTouchesFiles(input) {
  if (!input || typeof input !== "object") return false;
  const code = typeof input.code === "string" ? input.code : "";
  if (!code) return false;
  return (
    /\btools[\s\S]{0,80}?\.\s*(edit|write|patch|apply_patch|multiedit|edit_file|write_file|create_file)\s*\(/i.test(
      code
    ) ||
    /\btools\s*\[\s*["'`][^"'`]*(edit|write|patch)[^"'`]*["'`]\s*\]/i.test(code)
  );
}

function commandOf(input) {
  if (!input || typeof input !== "object") return "";
  const command = input.command ?? input.cmd ?? input.script ?? "";
  if (Array.isArray(command)) return command.map(String).join(" ");
  return typeof command === "string" ? command : "";
}

function targetPathOf(input) {
  if (!input || typeof input !== "object") return "";
  const raw = input.filePath ?? input.file_path ?? input.path ?? input.file;
  return typeof raw === "string" ? raw.trim() : "";
}

// Nearest existing ancestor directory of a target path, so the guard checks the repository
// being written to (not only the session workspace when the file is in another repo).
function nearestExistingDir(target, baseDir) {
  if (!target) return "";
  let current = path.isAbsolute(target) ? target : path.resolve(baseDir || ".", target);
  try {
    if (fs.statSync(current).isFile()) current = path.dirname(current);
  } catch {
    const ext = path.extname(current);
    if (ext) current = path.dirname(current);
  }
  for (let i = 0; i < 64; i++) {
    try {
      if (fs.statSync(current).isDirectory()) return current;
    } catch {
      // keep walking up
    }
    const parent = path.dirname(current);
    if (!parent || parent === current) break;
    current = parent;
  }
  return "";
}

function rootForEvent(tool, input, sessionRoot) {
  const target = targetPathOf(input);
  if (target && (isWriteTool(tool) || isCodemodeTool(tool))) {
    const dir = nearestExistingDir(target, sessionRoot);
    if (dir) return dir;
  }
  const cwd = input && typeof input === "object" && typeof input.cwd === "string" ? input.cwd : "";
  if (cwd) {
    const dir = nearestExistingDir(cwd, sessionRoot);
    if (dir) return dir;
  }
  return sessionRoot;
}

function tokenizeSegment(segment) {
  const tokens = [];
  let current = "";
  let quote = null;
  let escaped = false;
  for (const ch of segment) {
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

function gitBasename(token) {
  const normalized = String(token || "").replace(/\\/g, "/");
  const name = normalized.split("/").pop() || "";
  return name.toLowerCase();
}

function isGitBranchMutation(command) {
  if (!command) return false;
  const segments = String(command).split(/(?:&&|\|\||[;\n|])/);
  for (const segment of segments) {
    const tokens = tokenizeSegment(segment);
    for (let i = 0; i < tokens.length; i++) {
      const base = gitBasename(tokens[i]);
      if (base !== "git" && base !== "git.exe") continue;
      let j = i + 1;
      let subcommand = "";
      while (j < tokens.length) {
        const token = tokens[j];
        if (token === "-C" || token === "-c" || token === "--git-dir" || token === "--work-tree") {
          j += 2;
          continue;
        }
        if (token.startsWith("-")) {
          j += 1;
          continue;
        }
        subcommand = token.toLowerCase();
        j += 1;
        break;
      }
      if (!subcommand) continue;
      if (BRANCH_MUTATIONS.has(subcommand)) return true;

      const rest = tokens.slice(j);
      const positionals = rest.filter((t) => !t.startsWith("-"));
      const flags = rest.filter((t) => t.startsWith("-"));
      if (subcommand === "branch") {
        if (flags.some((f) => BRANCH_CREATE_FLAGS.has(f))) return true;
        const listOnly = flags.some((f) =>
          /^(--list|--all|--remotes|--show-current|--contains|--no-contains|--merged|--no-merged|--points-at|--sort|--format|-a|-r|-v|-vv|l)$/.test(
            f
          )
        );
        if (positionals.length && !listOnly) return true;
        continue;
      }
      if (subcommand === "worktree") {
        const action = positionals[0] ? positionals[0].toLowerCase() : "";
        if (WORKTREE_MUTATIONS.has(action)) return true;
        continue;
      }
    }
  }
  return false;
}

function makeSessionLookup(ctx) {
  const cache = new Map();
  return async function getSession(sessionID) {
    const now = Date.now();
    const hit = cache.get(sessionID);
    if (hit && now - hit.at < 5000) return hit.value;
    let value = {
      directory: ctx.location && ctx.location.directory ? ctx.location.directory : "",
      title: "",
    };
    try {
      const info = await ctx.session.get({ sessionID });
      value = {
        directory:
          (info && info.location && info.location.directory) ||
          (ctx.location && ctx.location.directory) ||
          "",
        title: info && typeof info.title === "string" ? info.title : "",
      };
    } catch {
      // use the plugin location fallback
    }
    cache.set(sessionID, { at: now, value });
    return value;
  };
}

function formatPrompt(state) {
  const lines = [
    "Branch guard — confirm this operation is on the intended branch/worktree.",
    `Worktree: ${state.worktree}`,
    `Current branch: ${state.branch || (state.detached ? "(detached HEAD)" : "(none)")}`,
  ];
  if (state.claim) {
    lines.push(`This session's claim: ${state.claim.branch || "(none)"} [${state.claim.status}]`);
  } else {
    lines.push("This session has no active branch claim.");
  }
  const confirmIssues = (state.issues || []).filter((i) => i.severity === "confirm");
  if (confirmIssues.length) {
    lines.push("Issues:");
    for (const item of confirmIssues) lines.push(`- ${item.message}`);
  }
  if (state.others && state.others.length) {
    const details = state.others
      .map((c) => `${c.session_id} on '${c.branch}' [${c.status}]${c.task ? `: ${c.task}` : ""}`)
      .join("; ");
    lines.push(`Other session claims in this worktree: ${details}`);
  }
  if (state.suggestion) lines.push(state.suggestion);
  lines.push(
    "Allow only if continuing on this branch/worktree is intended; otherwise reject and switch branch or create a separate worktree."
  );
  return lines.join("\n");
}

function needsClaimSync(state) {
  if (!state || !state.claim) return true;
  if (state.branch && state.claim.branch !== state.branch) return true;
  return (state.issues || []).some((i) => i.code === "worktree_mismatch");
}

async function putBranchNotice(ctx, sessionID, value) {
  const entry = ctx.session && ctx.session.instructions && ctx.session.instructions.entry;
  if (!entry || typeof entry.put !== "function") return;
  try {
    await entry.put({ sessionID, key: "branchguard", value });
  } catch (error) {
    logWarn(`could not update instruction notice for ${sessionID}: ${error && error.message ? error.message : error}`);
  }
}

async function removeBranchNotice(ctx, sessionID) {
  const entry = ctx.session && ctx.session.instructions && ctx.session.instructions.entry;
  if (!entry || typeof entry.remove !== "function") return;
  try {
    await entry.remove({ sessionID, key: "branchguard" });
  } catch {
    // entry may not exist
  }
}

async function notifyMismatchedClaims(ctx, bg, root, newBranch, skipSessionID) {
  let probe;
  try {
    probe = bg.checkBranch({ root, session: "__branchguard_notify__" });
  } catch {
    return;
  }
  if (!probe.applicable) return;
  for (const claim of probe.others || []) {
    if (skipSessionID && claim.session_id === skipSessionID) continue;
    if (claim.branch === newBranch) {
      await removeBranchNotice(ctx, claim.session_id);
      continue;
    }
    const value = [
      `Branch guard notice: worktree "${probe.worktree}" is now on branch "${newBranch}", but your recorded claim is "${claim.branch}".`,
      "If another session changed the branch, confirm with the user before editing; switch back or use a separate worktree.",
    ].join(" ");
    await putBranchNotice(ctx, claim.session_id, value);
  }
}

export default {
  id: PLUGIN_ID,

  async setup(ctx) {
    const previous = globalThis[GLOBAL_STATE_KEY];
    if (previous && typeof previous.cleanup === "function") {
      try {
        await previous.cleanup();
      } catch {
        // ignore previous cleanup errors
      }
    }

    const bg = await loadBranchguard(ctx.options && ctx.options.script);
    if (!bg) return () => {};

    const controller = new AbortController();
    const approvals = new Map();
    const registrations = [];
    const getSession = makeSessionLookup(ctx);
    const state = { cleanup: null };
    globalThis[GLOBAL_STATE_KEY] = state;

    const cleanup = async () => {
      controller.abort();
      approvals.clear();
      await Promise.allSettled(
        registrations.map((registration) => {
          try {
            return registration && typeof registration.dispose === "function"
              ? registration.dispose()
              : Promise.resolve();
          } catch {
            return Promise.resolve();
          }
        })
      );
      if (globalThis[GLOBAL_STATE_KEY] === state) delete globalThis[GLOBAL_STATE_KEY];
    };
    state.cleanup = cleanup;

    async function guardTool(event) {
      if (!bg) return;
      const command = isShellTool(event.tool) ? commandOf(event.input) : "";
      const relevant =
        isWriteTool(event.tool) ||
        (isShellTool(event.tool) && isGitBranchMutation(command)) ||
        (isCodemodeTool(event.tool) && event.codemode !== false && codemodeTouchesFiles(event.input));
      if (!relevant) return;

      const session = await getSession(event.sessionID);
      const root = rootForEvent(event.tool, event.input, session.directory);
      if (!root) return;

      let current;
      try {
        current = bg.checkBranch({ root, session: event.sessionID });
      } catch (error) {
        logWarn(`check failed for ${event.sessionID}: ${error && error.message ? error.message : error}`);
        return;
      }
      if (!current.applicable) return;
      if (!current.needsConfirmation) {
        approvals.delete(event.sessionID);
        return;
      }
      if (approvals.get(event.sessionID) === current.signature) return;

      const prompt = formatPrompt(current);
      if (!ctx.permission || typeof ctx.permission.assert !== "function") {
        throw new Error(prompt);
      }

      await ctx.permission.assert({
        sessionID: event.sessionID,
        agent: event.agent,
        action: "branchguard",
        resources: [current.worktree, current.branch || "detached-head"],
        save: [],
        metadata: {
          prompt,
          issues: (current.issues || []).filter((i) => i.severity === "confirm"),
          worktree: current.worktree,
          branch: current.branch,
          detached: current.detached,
          claim: current.claim,
          others: current.others,
          suggestion: current.suggestion,
          signature: current.signature,
        },
        source: { type: "tool", messageID: event.messageID, id: event.id },
      });

      try {
        let checked = bg.checkBranch({ root, session: event.sessionID });
        if (checked.applicable && checked.branch && needsClaimSync(checked)) {
          bg.claimBranch({
            root,
            session: event.sessionID,
            branch: checked.branch,
            task: (checked.claim && checked.claim.task) || session.title || "",
          });
          checked = bg.checkBranch({ root, session: event.sessionID });
        }
        approvals.set(event.sessionID, checked.signature);
      } catch (error) {
        logWarn(`could not sync claim after approval: ${error && error.message ? error.message : error}`);
        approvals.set(event.sessionID, current.signature);
      }
    }

    async function afterTool(event) {
      if (!bg || event.status !== "completed") return;
      if (!isShellTool(event.tool)) return;
      const command = commandOf(event.input);
      if (!isGitBranchMutation(command)) return;

      try {
        const session = await getSession(event.sessionID);
        const root = rootForEvent(event.tool, event.input, session.directory);
        if (!root) return;
        let checked = bg.checkBranch({ root, session: event.sessionID });
        if (!checked.applicable) return;
        if (checked.branch && needsClaimSync(checked)) {
          bg.claimBranch({
            root,
            session: event.sessionID,
            branch: checked.branch,
            task: (checked.claim && checked.claim.task) || session.title || "",
          });
          checked = bg.checkBranch({ root, session: event.sessionID });
        }
        approvals.delete(event.sessionID);
        if (checked.branch) {
          await notifyMismatchedClaims(ctx, bg, root, checked.branch, event.sessionID);
        }
      } catch (error) {
        logWarn(`post-branch-change sync failed: ${error && error.message ? error.message : error}`);
      }
    }

    const toolBefore = await ctx.tool.hook("execute.before", async (event) => {
      await guardTool(event);
    });
    registrations.push(toolBefore);

    const toolAfter = await ctx.tool.hook("execute.after", async (event) => {
      await afterTool(event);
    });
    registrations.push(toolAfter);

    if (ctx.permission && typeof ctx.permission.hook === "function") {
      const permissionEval = await ctx.permission.hook("evaluate", (event) => {
        if (event.action !== "branchguard") return;
        const meta = event.metadata || {};
        if (typeof meta.prompt === "string" && meta.prompt) event.message = meta.prompt;
        event.effect = "ask";
      });
      registrations.push(permissionEval);
    }

    if (ctx.event && typeof ctx.event.subscribe === "function") {
      void (async () => {
        try {
          for await (const event of ctx.event.subscribe({
            types: ["vcs.branch.updated"],
            signal: controller.signal,
          })) {
            const directory = event.location && event.location.directory;
            const branch = event.data && event.data.branch;
            if (!directory || !branch) continue;
            await notifyMismatchedClaims(ctx, bg, directory, branch, null);
          }
        } catch (error) {
          if (!error || error.name !== "AbortError") {
            logWarn(
              `branch event subscription ended: ${error && error.message ? error.message : error}`
            );
          }
        }
      })();
    }

    return cleanup;
  },
};
