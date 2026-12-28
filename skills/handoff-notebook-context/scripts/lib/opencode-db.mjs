// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 28-12-2026 15:24 | Tipo: criacao | Motivo: Enriquecer o hub com metricas agregadas do OpenCode DB (v1.4.0) | Antes: hub usava somente o ledger exportado | Depois: leitura somente leitura e agregada do opencode.db, com fallback quando o SQLite nao esta disponivel

// Optional read-only OpenCode SQLite enrichment for the global hub.
// Opens opencode.db in read-only mode, reads only session/usage metadata
// (never account credentials or raw conversation content) and aggregates
// counts, tokens, costs, tools and checklists per handoff-store project.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { oneLine, redactSecrets, sanitizePath, scrubAbsolutePaths } from "./common.mjs";

const require = createRequire(import.meta.url);
let sqliteModule = null;
let sqliteLoadError = null;

function loadSqlite() {
  if (sqliteModule) return sqliteModule;
  if (sqliteLoadError) return null;
  try {
    const original = process.emitWarning;
    process.emitWarning = function (warning, ...args) {
      const text = String((warning && warning.message) || warning || "");
      if (text.includes("SQLite is an experimental feature")) return;
      return original.call(process, warning, ...args);
    };
    try {
      sqliteModule = require("node:sqlite");
    } finally {
      process.emitWarning = original;
    }
  } catch (error) {
    sqliteLoadError = error && error.message ? error.message : String(error);
  }
  return sqliteModule;
}

export function defaultOpenCodeDbPath() {
  const base = process.env.XDG_DATA_HOME
    ? path.join(process.env.XDG_DATA_HOME, "opencode")
    : path.join(os.homedir(), ".local", "share", "opencode");
  return path.join(base, "opencode.db");
}

export function resolveOpenCodeDbPath(explicit) {
  if (explicit !== undefined && explicit !== null) {
    const value = String(explicit).trim();
    if (!value || /^(off|0|false|none|disabled)$/i.test(value)) return "";
    return path.resolve(value);
  }
  const raw = process.env.HANDOFF_OPENCODE_DB;
  if (raw !== undefined) {
    const value = String(raw).trim();
    if (!value || /^(off|0|false|none|disabled)$/i.test(value)) return "";
    return path.resolve(value);
  }
  return defaultOpenCodeDbPath();
}

export function openCodeDbStamp(dbPath) {
  if (!dbPath) return null;
  let main;
  try {
    main = fs.statSync(dbPath);
  } catch {
    return null;
  }
  const parts = [`db:${main.size}:${Math.round(main.mtimeMs)}`];
  for (const suffix of ["-wal"]) {
    try {
      const st = fs.statSync(`${dbPath}${suffix}`);
      parts.push(`${suffix}:${st.size}:${Math.round(st.mtimeMs)}`);
    } catch {}
  }
  return createHash("sha256").update(parts.join("|")).digest("hex");
}

export function normalizePathKey(raw) {
  let s = String(raw || "").trim().replace(/\\/g, "/");
  if (!s) return "";
  s = s.replace(/^\/\/wsl\$/i, "//wsl.localhost");
  if (s.startsWith("//")) s = `//${s.slice(2).replace(/\/+/g, "/")}`;
  else s = s.replace(/\/+/g, "/");
  s = s.replace(/\/+$/, "");
  return s.toLowerCase();
}

function pathVariants(raw) {
  const key = normalizePathKey(raw);
  if (!key) return [];
  const out = [key];
  const wsl = key.match(/^\/\/wsl\.localhost\/[^/]+(\/.*)?$/);
  if (wsl && wsl[1]) out.push(wsl[1]);
  else if (key.startsWith("/home/") || key.startsWith("/mnt/")) out.push(key);
  return [...new Set(out)];
}

function buildRootLookup(projects) {
  const exact = new Map();
  const rootsByKey = new Map();
  const list = [];
  for (const entry of projects || []) {
    const key = String((entry && entry.key) || "");
    if (!key) continue;
    const roots = Array.isArray(entry.roots) ? entry.roots.map(String).filter(Boolean) : [];
    if (!rootsByKey.has(key)) rootsByKey.set(key, []);
    for (const root of roots) {
      rootsByKey.get(key).push(root);
      valuesPush(list, root);
      for (const variant of pathVariants(root)) {
        if (!variant) continue;
        if (!exact.has(variant)) exact.set(variant, key);
      }
    }
  }
  const unique = new Map();
  for (const root of list) {
    const norm = normalizePathKey(root);
    if (!norm) continue;
    const existing = unique.get(norm);
    if (!existing || norm.length > existing.norm.length) unique.set(norm, { norm, root });
  }
  const prefixes = [...unique.values()].sort((a, b) => b.norm.length - a.norm.length);
  return { exact, prefixes, rootsByKey };
}

function valuesPush(list, value) {
  if (value && !list.includes(value)) list.push(value);
}

function matchRootPrefix(dir, lookup) {
  if (!dir) return "";
  const variants = pathVariants(dir);
  if (!variants.length) return "";
  for (const variant of variants) {
    const hit = lookup.exact.get(variant);
    if (hit) return hit;
  }
  for (const { norm } of lookup.prefixes) {
    for (const variant of variants) {
      if (variant === norm || variant.startsWith(`${norm}/`)) return lookup.exact.get(norm) || "";
    }
  }
  return "";
}

function tableNames(db) {
  try {
    return new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name));
  } catch {
    return new Set();
  }
}

function tableColumns(db, table) {
  try {
    return new Set(db.prepare(`PRAGMA table_info(\`${table.replace(/`/g, "")}\`)`).all().map((r) => r.name));
  } catch {
    return new Set();
  }
}

function col(columns, name, fallback = "NULL") {
  return columns.has(name) ? `\`${name}\`` : fallback;
}

function readSessionRows(db, table, columns) {
  if (!table || !columns.has("id")) return [];
  const sql = `SELECT
    ${col(columns, "id")} AS id,
    ${col(columns, "project_id")} AS project_id,
    ${col(columns, "directory")} AS directory,
    ${col(columns, "parent_id")} AS parent_id,
    ${col(columns, "fork_session_id")} AS fork_session_id,
    ${col(columns, "cost", "0")} AS cost,
    ${col(columns, "tokens_input", "0")} AS tokens_input,
    ${col(columns, "tokens_output", "0")} AS tokens_output,
    ${col(columns, "tokens_reasoning", "0")} AS tokens_reasoning,
    ${col(columns, "tokens_cache_read", "0")} AS tokens_cache_read,
    ${col(columns, "tokens_cache_write", "0")} AS tokens_cache_write,
    ${col(columns, "summary_files", "0")} AS summary_files,
    ${col(columns, "summary_additions", "0")} AS summary_additions,
    ${col(columns, "summary_deletions", "0")} AS summary_deletions,
    ${col(columns, "agent")} AS agent,
    ${col(columns, "model")} AS model,
    ${col(columns, "time_created", "0")} AS time_created,
    ${col(columns, "time_updated", "0")} AS time_updated,
    ${col(columns, "time_archived")} AS time_archived,
    ${col(columns, "time_suspended")} AS time_suspended
    FROM \`${table}\``;
  return db.prepare(sql).all();
}

function parseModelName(raw) {
  if (!raw) return "";
  let text = String(raw).trim();
  if (!text) return "";
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      const id = String(parsed.id || parsed.modelID || parsed.model || "").trim();
      const provider = String(parsed.providerID || parsed.provider || "").trim();
      if (id) return provider && !id.includes("/") ? `${provider}/${id}` : id;
    }
  } catch {}
  if (text.startsWith("{")) return "";
  return oneLine(text, 60);
}

const JSON_FIELD_PATTERNS = new Map();

function parseJsonStringField(head, field) {
  let re = JSON_FIELD_PATTERNS.get(field);
  if (!re) {
    re = new RegExp(`"${field}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`);
    JSON_FIELD_PATTERNS.set(field, re);
  }
  const match = re.exec(head);
  if (!match) return "";
  try {
    return JSON.parse(`"${match[1]}"`);
  } catch {
    return match[1];
  }
}

function emptyTotals() {
  return {
    projects: 0,
    sessions: 0,
    roots: 0,
    subagents: 0,
    forks: 0,
    archived: 0,
    cost: 0,
    tokens: { input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
    churn: { files: 0, additions: 0, deletions: 0 },
    messages: { total: 0, user: 0, assistant: 0, compaction: 0, agentSwitched: 0, modelSwitched: 0, other: 0 },
    tools: { total: 0, errors: 0 },
    todos: { total: 0, done: 0, open: 0, cancelled: 0 },
  };
}

function emptyProject(key) {
  return {
    key,
    sessions: 0,
    roots: 0,
    subagents: 0,
    forks: 0,
    archived: 0,
    firstAt: 0,
    lastAt: 0,
    totalDurationMs: 0,
    medianDurationMs: 0,
    cost: 0,
    tokens: { input: 0, output: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
    churn: { files: 0, additions: 0, deletions: 0 },
    messages: { total: 0, user: 0, assistant: 0, compaction: 0, agentSwitched: 0, modelSwitched: 0, other: 0 },
    tools: { total: 0, errors: 0 },
    toolCounts: new Map(),
    toolErrors: new Map(),
    fileCounts: new Map(),
    agentCounts: new Map(),
    modelCounts: new Map(),
    durations: [],
    todos: { total: 0, done: 0, open: 0, cancelled: 0, items: [] },
  };
}

function bump(map, key, amount = 1) {
  if (!key) return;
  map.set(key, (map.get(key) || 0) + amount);
}

function sortedTop(map, limit, extraMap = null) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count, ...(extraMap ? { errors: extraMap.get(name) || 0 } : {}) }));
}

function median(nums) {
  if (!nums.length) return 0;
  const sorted = nums.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function sanitizeReason(value) {
  return oneLine(scrubAbsolutePaths(String(value || "")), 160);
}

export function unavailableOpenCodeEnrichment(reason, now = Date.now()) {
  return {
    available: false,
    reason: sanitizeReason(reason || "OpenCode database is not available"),
    generatedAt: new Date(now).toISOString(),
    projects: {},
    sessions: [],
    tools: [],
    totals: emptyTotals(),
  };
}

export function readOpenCodeEnrichment({ dbPath, projects = [], now = Date.now() } = {}) {
  const resolved = resolveOpenCodeDbPath(dbPath);
  if (!resolved) return unavailableOpenCodeEnrichment("OpenCode database enrichment is disabled", now);
  if (!fs.existsSync(resolved)) return unavailableOpenCodeEnrichment("OpenCode database was not found", now);
  const sqlite = loadSqlite();
  if (!sqlite || !sqlite.DatabaseSync) {
    return unavailableOpenCodeEnrichment(sqliteLoadError || "node:sqlite is not available in this Node.js version", now);
  }
  let db = null;
  try {
    db = new sqlite.DatabaseSync(resolved, { readOnly: true });
    const tables = tableNames(db);
    const sessionV2 = tables.has("session_v2") ? tableColumns(db, "session_v2") : new Set();
    const legacySession = tables.has("session") ? tableColumns(db, "session") : new Set();
    if (!sessionV2.size && !legacySession.size) {
      return unavailableOpenCodeEnrichment("OpenCode database schema was not recognized", now);
    }

    const lookup = buildRootLookup(projects);
    const projectKeyById = new Map();
    let worktreeDirectories = [];
    if (tables.has("project")) {
      const projectCols = tableColumns(db, "project");
      if (projectCols.has("id") && projectCols.has("worktree")) {
        for (const row of db.prepare("SELECT id, worktree FROM project").all()) {
          const key = matchRootPrefix(row.worktree, lookup);
          if (key) projectKeyById.set(row.id, key);
          worktreeDirectories.push({ projectId: row.id, directory: row.worktree });
        }
      }
    }
    if (tables.has("worktree")) {
      const wtCols = tableColumns(db, "worktree");
      if (wtCols.has("project_id") && wtCols.has("directory")) {
        for (const row of db.prepare("SELECT project_id, directory FROM worktree").all()) {
          const key = matchRootPrefix(row.directory, lookup);
          if (key && !projectKeyById.has(row.project_id)) projectKeyById.set(row.project_id, key);
          worktreeDirectories.push({ projectId: row.project_id, directory: row.directory });
        }
      }
    }

    const sessionMap = new Map();
    if (sessionV2.size) {
      for (const row of readSessionRows(db, "session_v2", sessionV2)) sessionMap.set(row.id, row);
    }
    if (legacySession.size) {
      for (const row of readSessionRows(db, "session", legacySession)) {
        if (!row.id || sessionMap.has(row.id)) continue;
        sessionMap.set(row.id, row);
      }
    }
    if (!sessionMap.size) return unavailableOpenCodeEnrichment("OpenCode database has no sessions yet", now);

    const projectsOut = new Map();
    const sessionMetrics = new Map();
    const matchedIds = new Set();

    for (const row of sessionMap.values()) {
      let key = projectKeyById.get(row.project_id) || "";
      if (!key) key = matchRootPrefix(row.directory, lookup);
      if (!key) continue;
      if (!projectsOut.has(key)) projectsOut.set(key, emptyProject(key));
      const p = projectsOut.get(key);
      const id = String(row.id);
      matchedIds.add(id);

      const createdAt = Number(row.time_created) || 0;
      const updatedAt = Number(row.time_updated) || createdAt;
      const durationMs = updatedAt > createdAt ? updatedAt - createdAt : 0;
      const isSubagent = Boolean(row.parent_id);
      const cost = Number(row.cost) || 0;
      const tokens = {
        input: Number(row.tokens_input) || 0,
        output: Number(row.tokens_output) || 0,
        reasoning: Number(row.tokens_reasoning) || 0,
        cacheRead: Number(row.tokens_cache_read) || 0,
        cacheWrite: Number(row.tokens_cache_write) || 0,
      };
      tokens.total = tokens.input + tokens.output + tokens.reasoning;

      p.sessions++;
      if (isSubagent) p.subagents++;
      else p.roots++;
      if (row.fork_session_id) p.forks++;
      if (row.time_archived) p.archived++;
      if (createdAt) p.firstAt = p.firstAt ? Math.min(p.firstAt, createdAt) : createdAt;
      if (updatedAt) p.lastAt = Math.max(p.lastAt, updatedAt);
      p.totalDurationMs += durationMs;
      if (durationMs > 0) p.durations.push(durationMs);
      p.cost += cost;
      p.tokens.input += tokens.input;
      p.tokens.output += tokens.output;
      p.tokens.reasoning += tokens.reasoning;
      p.tokens.cacheRead += tokens.cacheRead;
      p.tokens.cacheWrite += tokens.cacheWrite;

      const churnFiles = Number(row.summary_files) || 0;
      const churnAdd = Number(row.summary_additions) || 0;
      const churnDel = Number(row.summary_deletions) || 0;
      if (churnFiles > 0 || churnAdd > 0 || churnDel > 0) {
        p.churn.files += Math.max(0, churnFiles);
        p.churn.additions += Math.max(0, churnAdd);
        p.churn.deletions += Math.max(0, churnDel);
      }

      const agent = String(row.agent || "").trim();
      const model = parseModelName(row.model);
      if (agent) bump(p.agentCounts, agent);
      if (model) bump(p.modelCounts, model);

      sessionMetrics.set(id, {
        id,
        project: key,
        createdAt,
        updatedAt,
        durationMs,
        cost: Math.round(cost * 1e6) / 1e6,
        tokensTotal: tokens.total,
        tokensCacheRead: tokens.cacheRead,
        toolCalls: 0,
        toolErrors: 0,
        compactions: 0,
        agentSwitched: 0,
        modelSwitched: 0,
        todoDone: 0,
        todoOpen: 0,
        agent,
        model,
      });
    }

    if (!sessionMetrics.size) {
      return {
        available: true,
        source: "opencode.db",
        generatedAt: new Date(now).toISOString(),
        projects: {},
        sessions: [],
        tools: [],
        totals: emptyTotals(),
      };
    }

    if (tables.has("session_message")) {
      const msgCols = tableColumns(db, "session_message");
      if (msgCols.has("session_id") && msgCols.has("type")) {
        for (const row of db.prepare("SELECT session_id, type, COUNT(*) AS n FROM session_message GROUP BY session_id, type").all()) {
          const id = String(row.session_id);
          if (!matchedIds.has(id)) continue;
          const sm = sessionMetrics.get(id);
          const p = projectsOut.get(sm.project);
          const n = Number(row.n) || 0;
          const type = String(row.type || "");
          let bucket = "other";
          if (type === "user") bucket = "user";
          else if (type === "assistant") bucket = "assistant";
          else if (type === "compaction") bucket = "compaction";
          else if (type === "agent-switched") bucket = "agentSwitched";
          else if (type === "model-switched") bucket = "modelSwitched";
          if (bucket === "compaction") sm.compactions += n;
          else if (bucket === "agentSwitched") sm.agentSwitched += n;
          else if (bucket === "modelSwitched") sm.modelSwitched += n;
          p.messages[bucket] += n;
          p.messages.total += n;
        }
      }
    }

    const globalToolCounts = new Map();
    const globalToolErrors = new Map();
    if (tables.has("session_part")) {
      const partCols = tableColumns(db, "session_part");
      if (partCols.has("session_id") && partCols.has("type") && partCols.has("data")) {
        for (const row of db.prepare("SELECT session_id, substr(data, 1, 320) AS head FROM session_part WHERE type = 'tool'").all()) {
          const id = String(row.session_id);
          if (!matchedIds.has(id)) continue;
          const sm = sessionMetrics.get(id);
          const p = projectsOut.get(sm.project);
          const head = String(row.head || "");
          const toolName = parseJsonStringField(head, "name") || "unknown";
          const status = parseJsonStringField(head, "status").toLowerCase();
          const isError = status === "error" || status === "failed";
          sm.toolCalls++;
          p.tools.total++;
          bump(p.toolCounts, toolName);
          bump(globalToolCounts, toolName);
          if (isError) {
            sm.toolErrors++;
            p.tools.errors++;
            bump(p.toolErrors, toolName);
            bump(globalToolErrors, toolName);
          }
          if (toolName === "edit" || toolName === "write") {
            const rawPath = parseJsonStringField(head, "path");
            if (rawPath) {
              const roots = lookup.rootsByKey.get(sm.project) || [];
              const safe = sanitizePath(rawPath, roots);
              if (safe && safe !== "." && safe.length <= 180) bump(p.fileCounts, safe);
            }
          }
        }
      }
    }

    if (tables.has("todo")) {
      const todoCols = tableColumns(db, "todo");
      if (todoCols.has("session_id") && todoCols.has("content") && todoCols.has("status")) {
        for (const row of db.prepare(`SELECT session_id, content, status, ${col(todoCols, "priority", "'medium'")} AS priority, ${col(todoCols, "time_updated", "0")} AS time_updated FROM todo`).all()) {
          const id = String(row.session_id);
          if (!matchedIds.has(id)) continue;
          const sm = sessionMetrics.get(id);
          const p = projectsOut.get(sm.project);
          const status = String(row.status || "").toLowerCase();
          const priority = String(row.priority || "medium").toLowerCase();
          p.todos.total++;
          if (status === "completed" || status === "done") {
            p.todos.done++;
            sm.todoDone++;
          } else if (status === "cancelled" || status === "canceled") {
            p.todos.cancelled++;
          } else {
            p.todos.open++;
            sm.todoOpen++;
            const text = oneLine(redactSecrets(scrubAbsolutePaths(row.content || ""), []), 180);
            if (text && p.todos.items.length < 40) {
              p.todos.items.push({
                text,
                status: status === "in_progress" ? "in progress" : status || "pending",
                priority,
                updatedAt: Number(row.time_updated) || 0,
              });
            }
          }
        }
      }
    }

    const outProjects = {};
    const totals = emptyTotals();
    const openOrder = { "in progress": 0, pending: 1 };
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    let trackedProjects = 0;

    for (const [key, p] of projectsOut) {
      if (!p.sessions) continue;
      trackedProjects++;
      p.tokens.total = p.tokens.input + p.tokens.output + p.tokens.reasoning;
      p.medianDurationMs = median(p.durations);
      delete p.durations;
      const toolTop = sortedTop(p.toolCounts, 8, p.toolErrors);
      const files = [...p.fileCounts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 6)
        .map(([filePath, edits]) => ({ path: filePath, edits }));
      const agents = sortedTop(p.agentCounts, 5);
      const models = sortedTop(p.modelCounts, 5);
      p.tools.top = toolTop;
      p.files = files;
      p.agents = agents;
      p.models = models;
      delete p.toolCounts;
      delete p.toolErrors;
      delete p.fileCounts;
      delete p.agentCounts;
      delete p.modelCounts;
      p.todos.items = p.todos.items
        .sort((a, b) => {
          const ao = openOrder[a.status] ?? 9;
          const bo = openOrder[b.status] ?? 9;
          return ao - bo || (priorityOrder[a.priority] ?? 9) - (priorityOrder[b.priority] ?? 9) || b.updatedAt - a.updatedAt;
        })
        .slice(0, 20);
      p.cost = Math.round(p.cost * 1e6) / 1e6;
      outProjects[key] = p;

      totals.projects++;
      totals.sessions += p.sessions;
      totals.roots += p.roots;
      totals.subagents += p.subagents;
      totals.forks += p.forks;
      totals.archived += p.archived;
      totals.cost += p.cost;
      totals.tokens.input += p.tokens.input;
      totals.tokens.output += p.tokens.output;
      totals.tokens.reasoning += p.tokens.reasoning;
      totals.tokens.cacheRead += p.tokens.cacheRead;
      totals.tokens.cacheWrite += p.tokens.cacheWrite;
      totals.churn.files += p.churn.files;
      totals.churn.additions += p.churn.additions;
      totals.churn.deletions += p.churn.deletions;
      totals.messages.total += p.messages.total;
      totals.messages.user += p.messages.user;
      totals.messages.assistant += p.messages.assistant;
      totals.messages.compaction += p.messages.compaction;
      totals.messages.agentSwitched += p.messages.agentSwitched;
      totals.messages.modelSwitched += p.messages.modelSwitched;
      totals.messages.other += p.messages.other;
      totals.tools.total += p.tools.total;
      totals.tools.errors += p.tools.errors;
      totals.todos.total += p.todos.total;
      totals.todos.done += p.todos.done;
      totals.todos.open += p.todos.open;
      totals.todos.cancelled += p.todos.cancelled;
    }
    totals.tokens.total = totals.tokens.input + totals.tokens.output + totals.tokens.reasoning;
    totals.cost = Math.round(totals.cost * 1e6) / 1e6;

    const sessions = [...sessionMetrics.values()].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
    return {
      available: true,
      source: "opencode.db",
      generatedAt: new Date(now).toISOString(),
      projects: outProjects,
      sessions,
      tools: sortedTop(globalToolCounts, 12, globalToolErrors),
      totals,
    };
  } catch (error) {
    return unavailableOpenCodeEnrichment(error && error.message ? error.message : error, now);
  } finally {
    if (db) {
      try {
        db.close();
      } catch {}
    }
  }
}
