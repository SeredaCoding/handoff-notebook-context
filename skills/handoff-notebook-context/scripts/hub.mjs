#!/usr/bin/env node
// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:36 | Tipo: melhoria | Motivo: Atualizar ajuda do CLI para 17 paginas com Map e Onboarding (v0.3.7) | Antes: usage citava 15 paginas | Depois: usage e comentarios citam 17 paginas
// @hist 28-12-2026 11:10 criação — Motivo: Hub global entre projetos (v1.1.0) (Antes: inexistente → Depois: CLI build/update/archive/unarchive/status com cache incremental e refresh de views por store) · 28-12-2026 11:44 melhoria — Motivo: Hub em ingles simples com acoes reais (v1.2.0) (Antes: sem servidor local e 9 paginas → Depois: comando serve, 10 paginas com help.html, config displayNames e saida CLI em ingles) · 28-12-2026 13:31 melhoria — Motivo: Hub interativo artesanal (v1.3.0) (Antes: APIs so update/archive/status → Depois: /api/topic, /api/project, update por projeto e config pinned/topicStates) · 28-12-2026 15:24 correção — Motivo: Atualizar ajuda do CLI para 11 paginas e variavel HANDOFF_OPENCODE_DB (v1.4.0) (Antes: uso citava 10 paginas → Depois: 11 paginas e override do banco OpenCode documentado) · 28-12-2026 16:00 correção — Motivo: Traduzir motivos estaticos do CLI e alinhar serie sequencial (v0.1.1) (Antes: motivos de update em portugues → Depois: mensagens de status/update em ingles) · 28-12-2026 16:30 melhoria — Motivo: Comando contributors para sincronizar GitHub com cache local (v0.1.2) (Antes: sem comando de contribuidores → Depois: contributors [sync|status] com --repo/--refresh e rebuild do hub) · 28-12-2026 18:25 melhoria — Motivo: Acoes de servidor para claim done e refresh de contribuidores (v0.2.6) (Antes: serve sem /api/claim e /api/contributors → Depois: setClaimDone e syncContributorsCommand ligados ao serve) · 29-12-2026 12:10 melhoria — Motivo: Gerar notes-data.js junto com o build do hub para o viewer de notas (v0.2.8) (Antes: build escrevia 11 paginas + global-ledger.json → Depois: written e allOutputsExist incluem notes-data.js sanitizado) · 29-12-2026 16:45 melhoria — Motivo: Atualizar ajuda do CLI para 12 paginas com Session lens (v0.3.2) (Antes: usage citava 11 paginas → Depois: usage e comentarios citam 12 paginas) · 29-12-2026 17:10 melhoria — Motivo: Acao local /api/checkpoint e export setCheckpoint para salvar checkpoint no hub-config (v0.3.3) (Antes: sem persistencia de checkpoint → Depois: setCheckpoint valida campos, grava em checkpoints[key] e reconstroi o hub) · 29-12-2026 17:35 melhoria — Motivo: Acoes locais de dead ends, supersessao de decisao e bookmarks de sessao (v0.3.4) (Antes: hub somente leitura nesses fluxos → Depois: setDeadEnd/setDecisionState/setBookmark + /api/deadend /api/decision /api/bookmark) · 29-12-2026 17:36 melhoria — Motivo: Atualizar ajuda do CLI para 13 paginas com Brief (v0.3.4) (Antes: usage citava 12 paginas → Depois: usage e comentarios citam 13 paginas) · 29-12-2026 17:55 melhoria — Motivo: Acoes locais /api/nudge e /api/settings com setNudgeState e setSettings (v0.3.5) (Antes: sem nudges nem settings persistidos → Depois: snooze/dismiss/restore de nudges e salvamento de settings/prefs/launchers) · 29-12-2026 17:56 melhoria — Motivo: Atualizar ajuda do CLI para 15 paginas com Inbox e Settings (v0.3.5) (Antes: usage citava 13 paginas → Depois: usage e comentarios citam 15 paginas) · 29-12-2026 18:15 melhoria — Motivo: Acao local /api/capture para criar nota de handoff a partir do composer/draft (v0.3.6) (Antes: composer apenas copiava texto → Depois: setCapture valida, extrai #temas/@arquivos, grava nota .md e reconstroi o hub) · 29-12-2026 18:16 melhoria — Motivo: Expor setCapture no CLI e registrar usage/imports de captura (v0.3.6) (Antes: sem export/rota → Depois: export setCapture + /api/capture com captura validada)

// Cross-project global handoff hub CLI: incremental build, store view refresh,
// archive/unarchive projects and status summary.
//
// Usage:
//   node hub.mjs [build] [--store <dir>] [--output <dir>] [--force] [--json] [--now <ms>]
//   node hub.mjs update  [--store <dir>] [--output <dir>] [--force] [--json] [--now <ms>] [--skip-store-views]
//   node hub.mjs archive <key>   [--store <dir>] [--output <dir>] [--json] [--now <ms>]
//   node hub.mjs unarchive <key> [--store <dir>] [--output <dir>] [--json] [--now <ms>]
//   node hub.mjs status  [--store <dir>] [--json] [--now <ms>]
//   node hub.mjs serve   [--store <dir>] [--output <dir>] [--port <n>] [--no-open] [--json]
//
// Outputs (defaults):
//   <store>/global-ledger.json  aggregated global data
//   <store>/hub-config.json     { archived, pausedAfterDays, archiveSuggestDays, displayNames }
//   <store>/views/*.html        17 self-contained hub pages + .hub-build.json/.hub-cache.json

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  ensureDir,
  fail,
  filenameStamp,
  formatLocalWithOffset,
  parseArgs,
  readJson,
  slugify,
  VERSION,
  writeFileAtomic,
  writeJsonAtomic,
} from "./lib/common.mjs";
import {
  buildGlobalLedger,
  HUB_PAGE_FILES,
  listProjectDirs,
  loadHubConfig,
  saveHubConfig,
  STORE_VIEW_COMMANDS,
  STORE_VIEW_FILES,
} from "./lib/hubstore.mjs";
import { renderHubPages } from "./lib/hubview.mjs";
import { NOTES_DATA_FILE, renderNotesData } from "./lib/hubnotes.mjs";
import { startHubServer } from "./lib/hubserver.mjs";
import { contributorsCachePath, contributorsStatus, normalizeContributorsConfig, syncContributors } from "./lib/contributors.mjs";
import { resolveProject, storeRoot } from "./projkey.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const FLAGS = {
  "--store": "value",
  "--output": "value",
  "--force": "bool",
  "--json": "bool",
  "--now": "value",
  "--skip-store-views": "bool",
  "--port": "value",
  "--no-open": "bool",
  "--repo": "value",
  "--refresh": "bool",
  "--help": "bool",
};

function usage() {
  return [
    "hub - global handoff hub across project notebooks",
    "",
    "Usage:",
    "  node hub.mjs [build] [--store <dir>] [--output <dir>] [--force] [--json] [--now <ms>]",
    "  node hub.mjs update  [--store <dir>] [--output <dir>] [--force] [--json] [--now <ms>] [--skip-store-views]",
    "  node hub.mjs archive <key>   [--store <dir>] [--output <dir>] [--json] [--now <ms>]",
    "  node hub.mjs unarchive <key> [--store <dir>] [--output <dir>] [--json] [--now <ms>]",
    "  node hub.mjs status  [--store <dir>] [--json] [--now <ms>]",
    "  node hub.mjs serve   [--store <dir>] [--output <dir>] [--port <n>] [--no-open] [--json]",
    "  node hub.mjs contributors [sync] [--store <dir>] [--output <dir>] [--repo <owner/name>] [--refresh] [--json]",
    "  node hub.mjs contributors status [--store <dir>] [--json]",
    "",
    "Commands:",
    "  build (default)      Build global-ledger.json and the 17 hub pages incrementally",
    "  update               Refresh project views only for changed stores, then build the hub",
    "  archive <key>        Mark a project as archived in hub-config.json and rebuild the hub",
    "  unarchive <key>      Remove a project from archived and rebuild the hub",
    "  status               Print a summary of projects, status and hub outputs",
    "  serve                Start a local-only server with one-click actions and open the hub",
    "  contributors [sync]  Sync GitHub contributors into local cache/avatars, then rebuild the hub",
    "  contributors status  Show the cached contributors summary",
    "",
    "Options:",
    "  --store <dir>        Handoff store (default: $HANDOFF_HOME or ~/.local/share/opencode/handoffs)",
    "  --output <dir>       Hub views directory (default: <store>/views)",
    "  --force              Ignore caches (rescan all stores / regenerate all pages and store views)",
    "  --json               Print machine-readable JSON",
    "  --now <ms|iso>       Override current time (tests)",
    "  --port <n>           serve: local port (default: 4173; 0 picks a free port)",
    "  --no-open            serve: do not open the browser automatically",
    "  --skip-store-views   update: only rebuild the hub, do not run store view scripts",
    "  --repo <owner/name>  contributors: GitHub repository override (saved in hub-config.json)",
    "  --refresh            contributors: ignore ETag/TTL and fetch again",
    "",
    "Environment:",
    "  HANDOFF_HOME         Override the handoff store",
    "  HANDOFF_OPENCODE_DB  Override the read-only OpenCode database path (off disables enrichment)",
    "  GITHUB_TOKEN / GH_TOKEN  Optional GitHub token for higher contributors API limits",
  ].join("\n");
}

function safeReadJson(file, fallback = null) {
  try {
    return readJson(file, fallback);
  } catch {
    return fallback;
  }
}

function parseNow(value) {
  if (value === undefined || value === null || value === "") return Date.now();
  const raw = String(value).trim();
  const num = Number(raw);
  if (Number.isFinite(num) && /^\d+$/.test(raw)) return num;
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) fail(`invalid --now value: ${raw}`, 2);
  return ms;
}

function resolveStore(args) {
  return path.resolve(args.store || storeRoot());
}

function resolveOutput(store, args) {
  return path.resolve(args.output || path.join(store, "views"));
}

function cachePath(output) {
  return path.join(output, ".hub-cache.json");
}

function buildStampPath(output) {
  return path.join(output, ".hub-build.json");
}

function allOutputsExist(store, output) {
  if (!fs.existsSync(path.join(store, "global-ledger.json"))) return false;
  if (!fs.existsSync(path.join(output, NOTES_DATA_FILE))) return false;
  return HUB_PAGE_FILES.every((file) => fs.existsSync(path.join(output, file)));
}

export function buildHub({ store, output, force = false, now = Date.now() } = {}) {
  const viewsDir = output || path.join(store, "views");
  const ledgerPath = path.join(store, "global-ledger.json");
  ensureDir(viewsDir);
  const cache = safeReadJson(cachePath(viewsDir), null);
  const { globalLedger, cache: nextCache, rescanned, reused, inputsHash } = buildGlobalLedger({
    store,
    now,
    force,
    cache,
    version: VERSION,
  });
  const stamp = safeReadJson(buildStampPath(viewsDir), null);
  const outputsExist = allOutputsExist(store, viewsDir);
  const needsRender = Boolean(force || !stamp || stamp.inputsHash !== inputsHash || !outputsExist);
  const configFile = path.join(store, "hub-config.json");
  if (!fs.existsSync(configFile)) {
    ensureDir(store);
    writeJsonAtomic(configFile, globalLedger.config);
  }
  let written = [];
  if (needsRender) {
    const pages = renderHubPages(globalLedger, { now });
    ensureDir(viewsDir);
    for (const file of HUB_PAGE_FILES) {
      writeFileAtomic(path.join(viewsDir, file), pages[file]);
    }
    writeFileAtomic(path.join(viewsDir, NOTES_DATA_FILE), renderNotesData(globalLedger, { store }));
    written = [...HUB_PAGE_FILES, NOTES_DATA_FILE, "global-ledger.json"];
    writeJsonAtomic(ledgerPath, globalLedger);
    writeJsonAtomic(cachePath(viewsDir), nextCache);
    writeJsonAtomic(buildStampPath(viewsDir), {
      version: VERSION,
      dataVersion: globalLedger.version,
      inputsHash,
      generatedAt: new Date(now).toISOString(),
      pages: HUB_PAGE_FILES,
      notesData: NOTES_DATA_FILE,
      totals: globalLedger.totals,
    });
  } else if (!fs.existsSync(cachePath(viewsDir))) {
    ensureDir(viewsDir);
    writeJsonAtomic(cachePath(viewsDir), nextCache);
  }
  return {
    ok: true,
    command: "build",
    store,
    viewsDir,
    ledgerPath,
    changed: needsRender,
    skipped: !needsRender,
    written,
    rescanned,
    reused,
    inputsHash,
    generatedAt: globalLedger.generatedAt,
    now: globalLedger.now,
    day: globalLedger.day,
    totals: globalLedger.totals,
    config: globalLedger.config,
  };
}

function resolveRootForStore(dir, key) {
  const meta = safeReadJson(path.join(dir, "project.txt"), null);
  const roots = meta && Array.isArray(meta.roots) ? meta.roots.map(String) : [];
  let anyExisting = false;
  for (const root of roots) {
    try {
      if (!fs.existsSync(root)) continue;
      anyExisting = true;
      const project = resolveProject(root);
      const hash = createHash("sha1").update(project.identity).digest("hex").slice(0, 8);
      if (`${project.repoName}-${hash}` === key) return { root, reason: null };
    } catch {}
  }
  if (!roots.length) return { root: null, reason: "project.txt has no roots" };
  return {
    root: null,
    reason: anyExisting
      ? "no root resolves to this store project key"
      : "project folder is not accessible on this machine",
  };
}

function readViewsStamp(dir) {
  return safeReadJson(path.join(dir, "views", ".views-build.json"), null);
}

function storeNeedsRefresh(dir, force) {
  const ledgerFile = path.join(dir, "ledger.json");
  let ledgerStat;
  try {
    ledgerStat = fs.statSync(ledgerFile);
  } catch {
    return { refresh: false, reason: "ledger.json is missing", ledger: null };
  }
  if (force) return { refresh: true, ledger: ledgerStat };
  const viewsDir = path.join(dir, "views");
  const missing = STORE_VIEW_FILES.filter((file) => !fs.existsSync(path.join(viewsDir, file)));
  if (missing.length) return { refresh: true, ledger: ledgerStat, missing };
  let stale = false;
  for (const file of STORE_VIEW_FILES) {
    try {
      if (fs.statSync(path.join(viewsDir, file)).mtimeMs + 1500 < ledgerStat.mtimeMs) stale = true;
    } catch {
      stale = true;
    }
  }
  if (stale) return { refresh: true, ledger: ledgerStat, reason: "views are older than ledger.json" };
  const stamp = readViewsStamp(dir);
  if (!stamp || stamp.version !== VERSION || stamp.ledgerMtime !== ledgerStat.mtimeMs || stamp.ledgerSize !== ledgerStat.size) {
    return { refresh: true, ledger: ledgerStat, reason: "build stamp is missing or outdated" };
  }
  return { refresh: false, ledger: ledgerStat };
}

function runStoreRefresh(store, dir, key, now, force) {
  const check = storeNeedsRefresh(dir, force);
  if (!check.refresh) {
    return { key, action: "unchanged", reason: check.reason || "views are up to date" };
  }
  if (!check.ledger) {
    return { key, action: "skipped", reason: check.reason || "ledger.json is missing" };
  }
  const resolved = resolveRootForStore(dir, key);
  if (!resolved.root) {
    return { key, action: "unavailable", reason: resolved.reason };
  }
  try {
    for (const [script, cmdArgs] of STORE_VIEW_COMMANDS) {
      execFileSync(process.execPath, [path.join(SCRIPT_DIR, script), ...cmdArgs, "--root", resolved.root], {
        cwd: resolved.root,
        env: { ...process.env, HANDOFF_HOME: store },
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 180000,
        windowsHide: true,
      });
    }
    const missing = STORE_VIEW_FILES.filter((file) => !fs.existsSync(path.join(dir, "views", file)));
    if (missing.length) {
      return { key, action: "failed", reason: `views were not generated: ${missing.join(", ")}` };
    }
    const ledgerStat = fs.statSync(path.join(dir, "ledger.json"));
    writeJsonAtomic(path.join(dir, "views", ".views-build.json"), {
      version: VERSION,
      ledgerMtime: ledgerStat.mtimeMs,
      ledgerSize: ledgerStat.size,
      updatedAt: new Date(now).toISOString(),
    });
    return { key, action: "updated" };
  } catch (error) {
    const detail = error && error.stderr ? String(error.stderr).trim().split(/\r?\n/).slice(-1)[0] : "";
    return {
      key,
      action: "failed",
      reason: [error && error.message ? error.message : String(error), detail].filter(Boolean).join(": "),
    };
  }
}

async function syncContributorsCommand({ store, output, repo = "", refresh = false, now = Date.now() } = {}) {
  const config = loadHubConfig(store);
  const targetRepo = String(repo || config.contributors.repo || "").trim();
  if (!targetRepo) fail("contributors repo is not configured (use --repo owner/name)", 2);
  if (repo && targetRepo !== config.contributors.repo) {
    config.contributors = normalizeContributorsConfig({ ...config.contributors, repo: targetRepo });
    saveHubConfig(store, config);
  }
  const result = await syncContributors({ store, config: { ...config.contributors, repo: targetRepo }, repo: targetRepo, refresh, now });
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return {
    ok: true,
    command: "contributors",
    action: result.unchanged ? "unchanged" : "synced",
    repo: result.cache.repo,
    repoUrl: result.cache.repoUrl,
    cachePath: contributorsCachePath(store),
    totalContributors: result.cache.totalContributors,
    founder: result.cache.founder ? { login: result.cache.founder.login, name: result.cache.founder.name || result.cache.founder.login, contributions: result.cache.founder.contributions || 0 } : null,
    fetchedAt: result.cache.fetchedAt,
    changed: build.changed,
    skipped: build.skipped,
    written: build.written,
    inputsHash: build.inputsHash,
  };
}

export function updateHub({ store, output, force = false, now = Date.now(), skipStoreViews = false, onlyKey = "" } = {}) {
  const viewsDir = output || path.join(store, "views");
  const stores = [];
  const allKeys = listProjectDirs(store);
  if (onlyKey && !allKeys.includes(onlyKey)) fail(`unknown project: ${onlyKey}`, 2);
  for (const key of allKeys) {
    if (onlyKey && key !== onlyKey) continue;
    const dir = path.join(store, key);
    if (skipStoreViews) {
      stores.push({ key, action: "skipped", reason: "--skip-store-views" });
    } else {
      stores.push(runStoreRefresh(store, dir, key, now, force));
    }
  }
  const build = buildHub({ store, output: viewsDir, force, now });
  return {
    ...build,
    command: "update",
    stores,
    storeViews: {
      updated: stores.filter((s) => s.action === "updated").length,
      unchanged: stores.filter((s) => s.action === "unchanged").length,
      unavailable: stores.filter((s) => s.action === "unavailable").length,
      skipped: stores.filter((s) => s.action === "skipped").length,
      failed: stores.filter((s) => s.action === "failed").length,
    },
  };
}

function setTopicState({ store, output, gid, action, now = Date.now() } = {}) {
  const id = String(gid || "").trim();
  if (!id) fail("topic id is required", 2);
  if (!["done", "snooze", "restore"].includes(action)) fail(`unknown topic action: ${action}`, 2);
  const config = loadHubConfig(store);
  if (action === "restore") {
    delete config.topicStates[id];
  } else if (action === "done") {
    config.topicStates[id] = { done: true, snoozedUntil: 0 };
  } else {
    config.topicStates[id] = { done: false, snoozedUntil: now + 7 * 86400000 };
  }
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, gid: id, action, config, changed: build.changed };
}

function setProjectSettings({ store, output, key, displayName, pinned, now = Date.now() } = {}) {
  const projectKey = String(key || "").trim();
  if (!projectKey) fail("project key is required", 2);
  if (!listProjectDirs(store).includes(projectKey)) fail(`unknown project: ${projectKey}`, 2);
  const config = loadHubConfig(store);
  if (displayName !== undefined) {
    const name = String(displayName == null ? "" : displayName).trim().slice(0, 80);
    if (name) config.displayNames[projectKey] = name;
    else delete config.displayNames[projectKey];
  }
  if (typeof pinned === "boolean") {
    if (pinned) config.pinned = [...new Set([...config.pinned, projectKey])].sort();
    else config.pinned = config.pinned.filter((k) => k !== projectKey);
  }
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, key: projectKey, config, changed: build.changed };
}

function shortHash(text, len = 12) {
  return createHash("sha1").update(String(text)).digest("hex").slice(0, len);
}

function setDeadEnd({ store, output, key, action = "add", text = "", file = "", sessionId = "", id = "", now = Date.now() } = {}) {
  const projectKey = String(key || "").trim();
  if (!projectKey) fail("project key is required", 2);
  if (!listProjectDirs(store).includes(projectKey)) fail(`unknown project: ${projectKey}`, 2);
  const config = loadHubConfig(store);
  if (action === "dismiss") {
    const target = String(id || "").trim();
    if (!target) fail("dead end id is required", 2);
    config.deadEnds = (config.deadEnds || []).filter((item) => !(item.project === projectKey && item.id === target));
  } else if (action === "add") {
    const body = String(text || "").trim().slice(0, 600);
    if (!body) fail("dead end text is required", 2);
    const entryId = String(id || shortHash(`${projectKey}\n${body}`)).trim().slice(0, 40);
    config.deadEnds = [
      ...(config.deadEnds || []).filter((item) => !(item.project === projectKey && item.id === entryId)),
      { id: entryId, project: projectKey, text: body, file: String(file || "").trim().slice(0, 240), sessionId: String(sessionId || "").trim().slice(0, 120), createdAt: now },
    ].slice(-500);
  } else {
    fail(`unknown dead end action: ${action}`, 2);
  }
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "deadend", key: projectKey, action, deadEnds: config.deadEnds.filter((item) => item.project === projectKey), changed: build.changed };
}

function setDecisionState({ store, output, id, action = "supersede", supersededBy = "", now = Date.now() } = {}) {
  const decisionId = String(id || "").trim();
  if (!decisionId) fail("decision id is required", 2);
  const config = loadHubConfig(store);
  if (action === "restore") {
    delete config.decisionStates[decisionId];
  } else if (action === "supersede") {
    const replacement = String(supersededBy || "").trim().slice(0, 240);
    if (!replacement) fail("supersededBy is required", 2);
    config.decisionStates[decisionId] = { supersededBy: replacement, supersededAt: now };
  } else {
    fail(`unknown decision action: ${action}`, 2);
  }
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "decision", id: decisionId, action, state: config.decisionStates[decisionId] || null, changed: build.changed };
}

function setBookmark({ store, output, sessionId, action = "add", text = "", kind = "other", bookmarkId = "", now = Date.now() } = {}) {
  const sid = String(sessionId || "").trim();
  if (!sid) fail("session id is required", 2);
  const config = loadHubConfig(store);
  const list = Array.isArray(config.bookmarks[sid]) ? config.bookmarks[sid] : [];
  if (action === "remove") {
    const target = String(bookmarkId || "").trim();
    if (!target) fail("bookmark id is required", 2);
    const next = list.filter((item) => item.id !== target);
    if (next.length) config.bookmarks[sid] = next;
    else delete config.bookmarks[sid];
  } else if (action === "add") {
    const body = String(text || "").trim().slice(0, 300);
    if (!body) fail("bookmark text is required", 2);
    const safeKind = ["stuck", "good", "decision", "command", "other"].includes(kind) ? kind : "other";
    const id = shortHash(`${sid}\n${body}\n${now}\n${list.length}`, 10);
    config.bookmarks[sid] = [...list, { id, text: body, kind: safeKind, createdAt: now }].slice(-100);
  } else {
    fail(`unknown bookmark action: ${action}`, 2);
  }
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "bookmark", sessionId: sid, action, bookmarks: config.bookmarks[sid] || [], changed: build.changed };
}

function setCapture({ store, output, key, kind = "note", title = "", text = "", sessionId = "", now = Date.now() } = {}) {
  const projectKey = String(key || "").trim();
  if (!projectKey) fail("project key is required", 2);
  if (!listProjectDirs(store).includes(projectKey)) fail(`unknown project: ${projectKey}`, 2);
  const safeKind = ["note", "decision", "pending", "handoff"].includes(kind) ? kind : "note";
  const body = String(text || "").trim().slice(0, 8000);
  if (!body) fail("capture text is required", 2);
  const safeTitle = String(title || "").trim().slice(0, 160) || (safeKind === "decision" ? "Decision capture" : safeKind === "pending" ? "Pending capture" : "Quick capture");
  const files = [...new Set([...body.matchAll(/@([A-Za-z0-9_./-]+\.[A-Za-z0-9]+)/g)].map((m) => m[1]))];
  const themes = [...new Set([...body.matchAll(/#([A-Za-z0-9_-]+)/g)].map((m) => m[1]))];
  const stamp = filenameStamp(now);
  const base = `${stamp}-${slugify(safeTitle, 36) || "capture"}`;
  let file = `${base}.md`;
  for (let i = 2; fs.existsSync(path.join(store, projectKey, file)); i++) file = `${base}-${i}.md`;
  const lines = [
    `# Handoff — ${safeTitle}`,
    "",
    `- Date: ${formatLocalWithOffset(now)}`,
    `- Project: ${projectKey}`,
    `- Source session: ${String(sessionId || "").trim().slice(0, 120)}`,
    "- Status: in progress",
    "",
    "## Goal",
    safeTitle,
    "",
  ];
  if (safeKind === "decision") lines.push("## Decisions", `- ${body}`, "");
  else if (safeKind === "pending") lines.push("## Pending", `- ${body}`, "");
  else {
    lines.push("## Summary", body, "");
    if (themes.length) lines.push("## Topics", ...themes.map((t) => `- ${t}`), "");
  }
  if (files.length) lines.push("## Touched Artifacts", `- Files: ${files.map((f) => `\`${f}\``).join(", ")}`, "");
  writeFileAtomic(path.join(store, projectKey, file), lines.join("\n"));
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "capture", key: projectKey, kind: safeKind, file, changed: build.changed };
}

function setNudgeState({ store, output, id, action = "snooze", now = Date.now() } = {}) {
  const nudgeId = String(id || "").trim();
  if (!nudgeId) fail("nudge id is required", 2);
  const config = loadHubConfig(store);
  if (action === "snooze") config.nudges.states[nudgeId] = { snoozedUntil: now + 7 * 86400000, dismissed: false };
  else if (action === "dismiss") config.nudges.states[nudgeId] = { snoozedUntil: 0, dismissed: true };
  else if (action === "restore") delete config.nudges.states[nudgeId];
  else fail(`unknown nudge action: ${action}`, 2);
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "nudge", id: nudgeId, action, state: config.nudges.states[nudgeId] || null, changed: build.changed };
}

function setSettings({ store, output, settings = null, nudgePrefs = null, launchers = null, resetNudges = false, now = Date.now() } = {}) {
  const config = loadHubConfig(store);
  if (settings && typeof settings === "object") {
    if ("density" in settings) config.settings.density = settings.density === "compact" ? "compact" : "comfortable";
    if ("watcher" in settings) config.settings.watcher = settings.watcher === "paused" ? "paused" : "live";
    if ("autoCloseProposals" in settings) config.settings.autoCloseProposals = settings.autoCloseProposals !== false;
    if ("workspaceNote" in settings) config.settings.workspaceNote = String(settings.workspaceNote || "").trim().slice(0, 2000);
  }
  if (nudgePrefs && typeof nudgePrefs === "object") {
    for (const key of Object.keys(config.nudges.prefs)) {
      if (key in nudgePrefs) config.nudges.prefs[key] = nudgePrefs[key] !== false;
    }
  }
  if (resetNudges) config.nudges.states = {};
  if (launchers && typeof launchers === "object") config.launchers = launchers;
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "settings", settings: config.settings, nudges: config.nudges, launchers: config.launchers, changed: build.changed };
}

function setCheckpoint({ store, output, key, checkpoint, now = Date.now() } = {}) {
  const projectKey = String(key || "").trim();
  if (!projectKey) fail("project key is required", 2);
  if (!listProjectDirs(store).includes(projectKey)) fail(`unknown project: ${projectKey}`, 2);
  const config = loadHubConfig(store);
  const cp = checkpoint && typeof checkpoint === "object" ? checkpoint : {};
  const file = String(cp.file || "").trim().slice(0, 240);
  const lineNum = Number(cp.line);
  const line = Number.isFinite(lineNum) && lineNum > 0 ? Math.min(999999, Math.round(lineNum)) : 0;
  const command = String(cp.command || "").trim().slice(0, 500);
  const checks = String(cp.checks || "").trim().slice(0, 500);
  const nextStep = String(cp.nextStep || "").trim().slice(0, 500);
  const sessionId = String(cp.sessionId || "").trim().slice(0, 120);
  if (!file && !line && !command && !checks && !nextStep && !sessionId) fail("checkpoint needs at least one field", 2);
  config.checkpoints[projectKey] = { file, line, command, checks, nextStep, sessionId, updatedAt: now };
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "checkpoint", key: projectKey, checkpoint: config.checkpoints[projectKey], changed: build.changed };
}

function setClaimDone({ store, output, key, file, now = Date.now() } = {}) {
  const projectKey = String(key || "").trim();
  const fileName = String(file || "").trim();
  if (!projectKey) fail("project key is required", 2);
  if (!fileName || fileName.includes("/") || fileName.includes("\\") || fileName.includes("..")) fail("claim file is required", 2);
  if (!listProjectDirs(store).includes(projectKey)) fail(`unknown project: ${projectKey}`, 2);
  const claimFile = path.join(store, projectKey, "claims", fileName);
  if (!fs.existsSync(claimFile)) fail(`claim not found: ${fileName}`, 2);
  const claim = readJson(claimFile, null);
  if (!claim || typeof claim !== "object") fail("claim file is invalid", 2);
  if (claim.status === "done") return { ok: true, command: "claim", key: projectKey, file: fileName, claim, changed: false };
  claim.status = "done";
  claim.updated_at = new Date(now).toISOString();
  writeJsonAtomic(claimFile, claim);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return { ok: true, command: "claim", key: projectKey, file: fileName, claim, changed: build.changed };
}

function archiveProject({ store, output, key, archived, now = Date.now() } = {}) {
  if (!key) fail("archive/unarchive requires a project key", 2);
  const keys = listProjectDirs(store);
  if (!keys.includes(key)) fail(`unknown project: ${key}`, 2);
  const config = loadHubConfig(store);
  const wasArchived = config.archived.includes(key);
  if (archived) {
    if (!wasArchived) config.archived = [...new Set([...config.archived, key])].sort();
  } else {
    config.archived = config.archived.filter((k) => k !== key);
  }
  saveHubConfig(store, config);
  const build = buildHub({ store, output: output || path.join(store, "views"), force: false, now });
  return {
    ...build,
    command: archived ? "archive" : "unarchive",
    key,
    archived: Boolean(archived),
    changed: archived ? !wasArchived || build.changed : wasArchived || build.changed,
    config,
  };
}

export function statusHub({ store, now = Date.now() } = {}) {
  const viewsDir = path.join(store, "views");
  const cache = safeReadJson(cachePath(viewsDir), null);
  const { globalLedger, rescanned, reused } = buildGlobalLedger({ store, now, force: false, cache, version: VERSION });
  const stamp = safeReadJson(buildStampPath(viewsDir), null);
  const pages = HUB_PAGE_FILES.filter((file) => fs.existsSync(path.join(viewsDir, file)));
  const ledgerExists = fs.existsSync(path.join(store, "global-ledger.json"));
  return {
    ok: true,
    command: "status",
    store,
    viewsDir,
    generatedAt: stamp ? stamp.generatedAt : null,
    hubVersion: VERSION,
    ledgerExists,
    pages,
    missingPages: HUB_PAGE_FILES.filter((file) => !pages.includes(file)),
    stale: Boolean(cache && (rescanned.length > 0 || reused.length !== (globalLedger.projects || []).length)),
    totals: globalLedger.totals,
    config: globalLedger.config,
    contributors: globalLedger.contributors
      ? {
          synced: Boolean(globalLedger.contributors.synced),
          repo: globalLedger.contributors.repo,
          totalContributors: globalLedger.contributors.totalContributors || 0,
          founder: globalLedger.contributors.founder ? { login: globalLedger.contributors.founder.login, name: globalLedger.contributors.founder.name } : null,
          fetchedAt: globalLedger.contributors.fetchedAt || null,
        }
      : null,
    projects: globalLedger.projects.map((p) => ({
      key: p.key,
      status: p.status,
      sessions: p.counts.sessions,
      notes: p.counts.notes,
      pending: p.counts.pending,
      openClaims: p.counts.openClaims,
      lastActivityAt: p.lastActivityAt,
      lastActivity: p.lastActivityAt ? new Date(p.lastActivityAt).toISOString() : null,
      lastHandoff: p.lastHandoff ? { title: p.lastHandoff.title, date: p.lastHandoff.date, kind: p.lastHandoff.kind } : null,
    })),
  };
}

function printResult(result) {
  if (result.command === "status") {
    process.stdout.write(`hub status (${result.store})\n`);
    for (const p of result.projects) {
      process.stdout.write(`  ${p.status.padEnd(8)} ${p.key}  sessions=${p.sessions} notes=${p.notes} pending=${p.pending} claims=${p.openClaims}\n`);
    }
    process.stdout.write(
      `totals: ${result.totals.projects} project(s), ${result.totals.active} active, ${result.totals.paused} with no recent activity, ${result.totals.archived} archived; ${result.totals.sessions} work session(s); ${result.totals.manualNotes + result.totals.retroNotes} note(s); ${result.totals.pending} open item(s)\n`
    );
    process.stdout.write(
      result.missingPages.length
        ? `hub pages missing: ${result.missingPages.join(", ")} - run node hub.mjs build\n`
        : `hub pages: ${result.pages.length}/${HUB_PAGE_FILES.length} ready in ${result.viewsDir}\n`
    );
    return;
  }
  if (result.command === "update") {
    for (const s of result.stores) {
      if (s.action !== "unchanged") {
        process.stdout.write(`store ${s.key}: ${s.action}${s.reason ? ` - ${s.reason}` : ""}\n`);
      }
    }
    const sv = result.storeViews;
    process.stdout.write(
      `store views: ${sv.updated} updated, ${sv.unchanged} unchanged, ${sv.unavailable} unavailable, ${sv.skipped} skipped, ${sv.failed} failed\n`
    );
    const failed = result.stores.filter((s) => s.action === "failed");
    if (failed.length) {
      for (const f of failed) process.stderr.write(`failed store ${f.key}: ${f.reason}\n`);
    }
  }
  if (result.command === "archive" || result.command === "unarchive") {
    process.stdout.write(`${result.command}: ${result.key} -> archived=${result.archived}\n`);
  }
  if (result.command === "contributors") {
    if (result.action === "status") {
      if (!result.synced) {
        process.stdout.write(`contributors: not synced yet for ${result.repo || "(no repo configured)"}; run node hub.mjs contributors\n`);
      } else {
        process.stdout.write(
          `contributors: ${result.repo} - ${result.totalContributors} contributor(s), founder ${result.founder ? result.founder.login : "unknown"}, synced ${result.fetchedAt || "unknown"}\n`
        );
      }
      return;
    }
    process.stdout.write(
      `contributors: ${result.repo} - ${result.action} (${result.totalContributors} contributor(s), founder ${result.founder ? result.founder.login : "unknown"})\n`
    );
    process.stdout.write(
      result.changed
        ? `hub: ${result.written.length} file(s) written - contributors cache updated\n`
        : `hub: no changes - ${HUB_PAGE_FILES.length} pages kept\n`
    );
    return;
  }
  const label = result.command === "update" ? "hub" : result.command === "archive" || result.command === "unarchive" ? "hub" : "hub";
  if (result.changed) {
    process.stdout.write(
      `${label}: ${result.written.length} file(s) written in ${result.viewsDir} - ${result.rescanned.length} store(s) rescanned, ${result.reused.length} from cache\n`
    );
  } else {
    process.stdout.write(
      `${label}: no changes - ${result.reused.length} store(s) from cache, ${HUB_PAGE_FILES.length} pages kept in ${result.viewsDir}\n`
    );
  }
}

async function main() {
  const { command, options, args } = (() => {
    const parsed = parseArgs(process.argv.slice(2), FLAGS);
    const positionals = parsed._;
    const command = positionals.shift() || "build";
    return { command, options: parsed, args: positionals };
  })();
  if (options.unknown && options.unknown.length) fail(`unknown argument: ${options.unknown[0]}`, 2);
  if (options.help) {
    process.stdout.write(usage() + "\n");
    return;
  }
  const now = parseNow(options.now);
  const store = resolveStore(options);
  const output = resolveOutput(store, options);
  let result;
  if (command === "build") {
    result = buildHub({ store, output, force: Boolean(options.force), now });
  } else if (command === "update") {
    result = updateHub({
      store,
      output,
      force: Boolean(options.force),
      now,
      skipStoreViews: Boolean(options.skipStoreViews),
    });
  } else if (command === "archive" || command === "unarchive") {
    result = archiveProject({
      store,
      output,
      key: args[0],
      archived: command === "archive",
      now,
    });
  } else if (command === "status") {
    result = statusHub({ store, now });
  } else if (command === "contributors") {
    const sub = String(args[0] || "sync").trim();
    if (sub === "status") {
      const config = loadHubConfig(store);
      result = { ...contributorsStatus(store, config.contributors), command: "contributors", action: "status" };
    } else if (sub === "sync" || sub === "refresh") {
      result = await syncContributorsCommand({
        store,
        output,
        repo: options.repo || "",
        refresh: Boolean(options.refresh) || sub === "refresh",
        now,
      });
    } else {
      fail(`unknown contributors command: ${sub}\n\n${usage()}`, 2);
    }
  } else if (command === "serve") {
    let port = 4173;
    if (options.port !== undefined && options.port !== "") {
      const parsedPort = Number(options.port);
      if (!Number.isInteger(parsedPort) || parsedPort < 0 || parsedPort > 65535) fail(`invalid --port value: ${options.port}`, 2);
      port = parsedPort;
    }
    buildHub({ store, output, force: false, now });
    const started = await startHubServer({
      store,
      output,
      port,
      open: !options.noOpen && !process.env.HUB_NO_OPEN,
      actions: {
        status: () => statusHub({ store, now: Date.now() }),
        update: (payload = {}) => {
          const res = updateHub({ store, output, force: Boolean(payload && payload.force), now: Date.now(), onlyKey: payload && payload.key ? String(payload.key) : "" });
          return {
            ok: true,
            changed: res.changed,
            totals: res.totals,
            storeViews: res.storeViews,
            stores: res.stores.filter((s) => s.action !== "unchanged"),
          };
        },
        archive: ({ key, archived }) => {
          const res = archiveProject({ store, output, key, archived, now: Date.now() });
          return { ok: true, key: res.key, archived: res.archived, changed: res.changed, config: res.config };
        },
        topic: (payload = {}) => setTopicState({ store, output, gid: payload.gid, action: payload.action, now: Date.now() }),
        project: (payload = {}) => setProjectSettings({ store, output, key: payload.key, displayName: payload.displayName, pinned: payload.pinned, now: Date.now() }),
        claim: (payload = {}) => setClaimDone({ store, output, key: payload.key, file: payload.file, now: Date.now() }),
        checkpoint: (payload = {}) => setCheckpoint({ store, output, key: payload.key, checkpoint: payload, now: Date.now() }),
        deadend: (payload = {}) => setDeadEnd({ store, output, key: payload.key, action: payload.action, text: payload.text, file: payload.file, sessionId: payload.sessionId, id: payload.id, now: Date.now() }),
        decision: (payload = {}) => setDecisionState({ store, output, id: payload.id, action: payload.action, supersededBy: payload.supersededBy, now: Date.now() }),
        bookmark: (payload = {}) => setBookmark({ store, output, sessionId: payload.sessionId, action: payload.action, text: payload.text, kind: payload.kind, bookmarkId: payload.bookmarkId, now: Date.now() }),
        nudge: (payload = {}) => setNudgeState({ store, output, id: payload.id, action: payload.action, now: Date.now() }),
        capture: (payload = {}) => setCapture({ store, output, key: payload.key, kind: payload.kind, title: payload.title, text: payload.text, sessionId: payload.sessionId, now: Date.now() }),
        settings: (payload = {}) => setSettings({ store, output, settings: payload.settings, nudgePrefs: payload.nudgePrefs, launchers: payload.launchers, resetNudges: Boolean(payload.resetNudges), now: Date.now() }),
        contributors: async (payload = {}) => {
          const res = await syncContributorsCommand({ store, output, repo: payload.repo ? String(payload.repo) : "", refresh: Boolean(payload.refresh), now: Date.now() });
          return { ok: true, action: res.action, repo: res.repo, totalContributors: res.totalContributors, founder: res.founder, changed: res.changed };
        },
      },
    });
    const serveInfo = {
      ok: true,
      command: "serve",
      url: started.url,
      port: started.port,
      host: started.host,
      store,
      viewsDir: output,
    };
    if (options.json) {
      process.stdout.write(JSON.stringify(serveInfo) + "\n");
    } else {
      process.stdout.write(`Hub server running at ${started.url}\nPress Ctrl+C to stop.\n`);
    }
    return;
  } else {
    fail(`unknown command: ${command}\n\n${usage()}`, 2);
  }
  if (options.json) {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } else {
    printResult(result);
  }
  if (command === "update" && result.stores.some((s) => s.action === "failed")) {
    process.exitCode = 1;
  }
}

const isMain = (() => {
  try {
    return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
})();

if (isMain) {
  main().catch((error) => {
    const code = error && Number.isInteger(error.code) ? error.code : 1;
    process.stderr.write(`hub: ${error && error.message ? error.message : error}\n`);
    process.exit(code);
  });
}

export { archiveProject, setBookmark, setCapture, setCheckpoint, setClaimDone, setDeadEnd, setDecisionState, setNudgeState, setProjectSettings, setSettings, setTopicState, usage };
