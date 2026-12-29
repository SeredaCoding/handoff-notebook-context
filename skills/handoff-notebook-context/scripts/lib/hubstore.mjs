// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:36 | Tipo: melhoria | Motivo: Incluir flags stale/dead-end, branch e href de session lens no indice de busca (v0.3.7) | Antes: itens sem branch/flags | Depois: campos branch/flags e sessoes apontando para session.html
// @hist 28-12-2026 11:10 criação — Motivo: Hub global entre projetos (v1.1.0) (Antes: somente leitura isolada por projeto → Depois: scanner global com fingerprint, saude, relacoes, claims, busca e ledger agregado) · 28-12-2026 11:44 melhoria — Motivo: Hub em ingles simples para leigos (v1.2.0) (Antes: nomes por chave e mensagens tecnicas em portugues → Depois: displayNames, nomes legiveis, textos humanos em ingles e tipos de busca simples) · 28-12-2026 12:07 correção — Motivo: Evitar links quebrados para projetos sem paginas geradas (Antes: cartoes ligavam para views inexistentes → Depois: hasNotebook no ledger e links condicionais) · 28-12-2026 13:31 melhoria — Motivo: Hub interativo artesanal (v1.3.0) (Antes: sem pinned/topicStates/project.html e saude alarmava projetos vazios → Depois: pinned, triagem de topicos, pagina de projeto e saude mais humana) · 28-12-2026 13:44 correção — Motivo: Evitar links para views antigas em portugues (Antes: busca/decisoes/topicos apontavam para ../key/views/timeline|threads → Depois: links para project.html e timeline do hub) · 28-12-2026 14:12 correção — Motivo: Nomes legiveis menos longos para projetos agent-* (v1.3.1) (Antes: Agent com UUID inteiro na interface → Depois: Agent <8 hex> e limite de 38 caracteres) · 28-12-2026 14:30 correção — Motivo: Resultados de Decision mais legiveis no Search (v1.3.1) (Antes: texto longo da decisao em negrito como titulo → Depois: titulo da nota em destaque e decisao como resumo) · 28-12-2026 15:24 melhoria — Motivo: Enriquecimento somente leitura do OpenCode DB no hub (v1.4.0) (Antes: hub limitado ao ledger exportado → Depois: cache e ledger com agregados do opencode.db por projeto, com fallback seguro) · 28-12-2026 16:30 melhoria — Motivo: Config e cache local de contribuidores GitHub no ledger do hub (v0.1.2) (Antes: ledger sem dados de contribuidores → Depois: config contributors, ledger contributors com avatares data URI e fingerprint no inputs hash) · 28-12-2026 17:35 melhoria — Motivo: Archive prioriza archived/paused e nao marca projetos ativos como review (v0.1.8) (Antes: ordenava por notas antigas inclusive em projetos ativos → Depois: archived > paused > active e sugestao so para archived/paused) · 29-12-2026 16:45 melhoria — Motivo: Adicionar session.html a lista de paginas do hub (v0.3.2) (Antes: 11 paginas → Depois: 12 paginas incluindo Session lens) · 29-12-2026 17:35 melhoria — Motivo: Adicionar brief.html, dead ends, decisões superseded e bookmarks na config (v0.3.4) (Antes: 12 paginas e config sem esses estados → Depois: 13 paginas e normalizacao de deadEnds/decisionStates/bookmarks) · 29-12-2026 17:36 melhoria — Motivo: Anexar ids estaveis e supersededBy nas decisoes/pending do ledger (v0.3.4) (Antes: decisoes sem id/supersessao → Depois: decision.id + supersededBy/supersededAt aplicados do config) · 29-12-2026 17:55 melhoria — Motivo: Adicionar inbox/settings e config de nudges/settings (v0.3.5) (Antes: 13 paginas sem nudges/settings → Depois: 15 paginas + normalizacao de nudges (prefs/states) e settings (density/watcher/autoClose/workspaceNote)) · 29-12-2026 18:35 melhoria — Motivo: Adicionar map/onboarding e ampliar o indice de busca (v0.3.7) (Antes: 15 paginas e indice sem dead ends/arquivos/claims → Depois: 17 paginas + search index com Dead end/File/Active edit, flags e branch)

// Global handoff store scanner: aggregates all project notebooks into one global ledger.
// Zero dependencies. Reads $HANDOFF_HOME/<project-key>/ folders; never writes here (callers persist).

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  formatLocal,
  localDateKey,
  oneLine,
  readJson,
  scrubAbsolutePaths,
  sha256,
  toPosix,
  VERSION,
  writeJsonAtomic,
} from "./common.mjs";
import {
  displayStatus,
  effectiveDecisions,
  effectivePending,
  effectiveSummary,
  effectiveThemes,
  recordsOf,
} from "./ledger.mjs";
import { noteTitleFor } from "./extract.mjs";
import { buildCanonicalThreads, normalizeText } from "./insights.mjs";
import {
  openCodeDbStamp,
  readOpenCodeEnrichment,
  resolveOpenCodeDbPath,
  unavailableOpenCodeEnrichment,
} from "./opencode-db.mjs";
import { buildContributorsForHub, defaultContributorsConfig, normalizeContributorsConfig } from "./contributors.mjs";

export const HUB_DATA_VERSION = 6;
export const HUB_PAGE_FILES = [
  "index.html",
  "project.html",
  "session.html",
  "brief.html",
  "inbox.html",
  "settings.html",
  "map.html",
  "onboarding.html",
  "timeline.html",
  "search.html",
  "relations.html",
  "decisions.html",
  "digest.html",
  "claims.html",
  "health.html",
  "archive.html",
  "help.html",
];
export const STORE_VIEW_FILES = ["index.html", "timeline.html", "graph.html", "heatmap.html", "threads.html", "digest.html"];
export const STORE_VIEW_COMMANDS = [
  ["overview.mjs", []],
  ["timeline.mjs", []],
  ["graph.mjs", []],
  ["heatmap.mjs", []],
  ["threads.mjs", []],
  ["digest.mjs", ["--format", "html"]],
];

const DAY_MS = 86400000;
const EXCLUDED_ROOT_MD = new Set(["index.md", "archive.md", "rename-plan.md"]);
const GENERIC_FILES = new Set([
  "readme.md",
  "license",
  "license.md",
  "changelog.md",
  ".gitignore",
  ".gitattributes",
  "package.json",
  "package-lock.json",
  "composer.json",
  "composer.lock",
  "tsconfig.json",
  "requirements.txt",
  "pyproject.toml",
  "dockerfile",
  "docker-compose.yml",
  ".env.example",
]);
const GENERIC_THEMES = new Set(["conversation", "general", "other", "code", "coding"]);
const GENERIC_WORKSPACES = new Set([
  "github",
  "gitlab",
  "documents",
  "desktop",
  "downloads",
  "projects",
  "projetos",
  "project",
  "projeto",
  "home",
  "users",
  "tmp",
  "temp",
  "workspace",
  "workspaces",
  "src",
  "code",
  "repos",
  "repositories",
]);

export function defaultHubConfig() {
  return {
    archived: [],
    pausedAfterDays: 14,
    archiveSuggestDays: 30,
    displayNames: {},
    pinned: [],
    topicStates: {},
    contributors: defaultContributorsConfig(),
    launchers: defaultLaunchersConfig(),
    checkpoints: {},
    deadEnds: [],
    decisionStates: {},
    bookmarks: {},
    nudges: defaultNudgesConfig(),
    settings: defaultSettingsConfig(),
  };
}

export function defaultNudgesConfig() {
  return { prefs: { decision: true, stale: true, claim: true, drift: true, unfinished: true }, states: {} };
}

export function defaultSettingsConfig() {
  return { density: "comfortable", watcher: "live", autoCloseProposals: true, workspaceNote: "" };
}

export function normalizeNudgesConfig(raw) {
  const def = defaultNudgesConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return def;
  const prefs = { ...def.prefs };
  if (raw.prefs && typeof raw.prefs === "object" && !Array.isArray(raw.prefs)) {
    for (const key of Object.keys(prefs)) {
      if (key in raw.prefs) prefs[key] = raw.prefs[key] !== false;
    }
  }
  const states = {};
  if (raw.states && typeof raw.states === "object" && !Array.isArray(raw.states)) {
    for (const [id, value] of Object.entries(raw.states)) {
      const key = String(id || "").trim().slice(0, 200);
      if (!key || !value || typeof value !== "object") continue;
      const until = Number(value.snoozedUntil);
      const state = { snoozedUntil: Number.isFinite(until) && until > 0 ? Math.round(until) : 0, dismissed: Boolean(value.dismissed) };
      if (state.snoozedUntil || state.dismissed) states[key] = state;
    }
  }
  return { prefs, states };
}

export function normalizeSettingsConfig(raw) {
  const def = defaultSettingsConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return def;
  const density = raw.density === "compact" ? "compact" : "comfortable";
  const watcher = raw.watcher === "paused" ? "paused" : "live";
  const autoCloseProposals = raw.autoCloseProposals !== false;
  const workspaceNote = String(raw.workspaceNote == null ? "" : raw.workspaceNote).trim().slice(0, 2000);
  return { density, watcher, autoCloseProposals, workspaceNote };
}

export function defaultLaunchersConfig() {
  return {
    defaultTarget: "vscode",
    targets: [
      { id: "vscode", label: "VS Code", kind: "uri", enabled: true, template: "vscode://file/{projectRoot}/{relPath}:{line}" },
      { id: "opencode", label: "OpenCode session", kind: "command", enabled: false, template: "opencode --session {sessionId}" },
      { id: "terminal", label: "Terminal", kind: "command", enabled: false, template: "cd {projectRoot}" },
    ],
  };
}

export function normalizeLaunchersConfig(raw) {
  const def = defaultLaunchersConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return def;
  const seen = new Set();
  const targets = [];
  const input = Array.isArray(raw.targets) ? raw.targets : def.targets;
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const id = String(item.id || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const label = String(item.label == null ? id : item.label).trim().slice(0, 60) || id;
    const kind = item.kind === "command" ? "command" : "uri";
    const template = String(item.template == null ? "" : item.template).trim().slice(0, 240);
    targets.push({ id, label, kind, enabled: item.enabled === true, template });
  }
  if (!targets.length) return def;
  const wanted = String(raw.defaultTarget || "").trim().toLowerCase();
  const defaultTarget = targets.some((t) => t.id === wanted) ? wanted : (targets.find((t) => t.enabled) || targets[0]).id;
  return { defaultTarget, targets };
}

function normalizeDeadEnds(raw) {
  const out = [];
  const seen = new Set();
  if (!Array.isArray(raw)) return out;
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const project = String(item.project || "").trim();
    const text = String(item.text || "").trim().slice(0, 600);
    if (!project || !text) continue;
    const id = String(item.id || sha256(`${project}\n${text}`).slice(0, 12)).trim().slice(0, 40);
    if (seen.has(id)) continue;
    seen.add(id);
    const created = Number(item.createdAt);
    out.push({
      id,
      project,
      text,
      file: String(item.file || "").trim().slice(0, 240),
      sessionId: String(item.sessionId || "").trim().slice(0, 120),
      createdAt: Number.isFinite(created) && created > 0 ? Math.round(created) : 0,
    });
  }
  return out.slice(0, 500);
}

function normalizeDecisionStates(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, value] of Object.entries(raw)) {
    const key = String(id || "").trim().slice(0, 40);
    if (!key || !value || typeof value !== "object") continue;
    const supersededBy = String(value.supersededBy || "").trim().slice(0, 240);
    if (!supersededBy) continue;
    const at = Number(value.supersededAt);
    out[key] = { supersededBy, supersededAt: Number.isFinite(at) && at > 0 ? Math.round(at) : 0 };
  }
  return out;
}

function normalizeBookmarks(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [sessionId, list] of Object.entries(raw)) {
    const key = String(sessionId || "").trim().slice(0, 160);
    if (!key || !Array.isArray(list)) continue;
    const items = [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const text = String(item.text || "").trim().slice(0, 300);
      if (!text) continue;
      const kind = ["stuck", "good", "decision", "command", "other"].includes(item.kind) ? item.kind : "other";
      const created = Number(item.createdAt);
      items.push({ id: String(item.id || sha256(`${key}\n${text}`).slice(0, 10)).trim().slice(0, 40), text, kind, createdAt: Number.isFinite(created) && created > 0 ? Math.round(created) : 0 });
    }
    if (items.length) out[key] = items.slice(0, 100);
  }
  return out;
}

function normalizeCheckpoints(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [key, cp] of Object.entries(raw)) {
    if (!key || !cp || typeof cp !== "object" || Array.isArray(cp)) continue;
    const file = String(cp.file == null ? "" : cp.file).trim().slice(0, 240);
    const lineNum = Number(cp.line);
    const line = Number.isFinite(lineNum) && lineNum > 0 ? Math.min(999999, Math.round(lineNum)) : 0;
    const command = String(cp.command == null ? "" : cp.command).trim().slice(0, 500);
    const checks = String(cp.checks == null ? "" : cp.checks).trim().slice(0, 500);
    const nextStep = String(cp.nextStep == null ? "" : cp.nextStep).trim().slice(0, 500);
    const sessionId = String(cp.sessionId == null ? "" : cp.sessionId).trim().slice(0, 120);
    const updated = Number(cp.updatedAt);
    const updatedAt = Number.isFinite(updated) && updated > 0 ? Math.round(updated) : 0;
    if (!file && !line && !command && !checks && !nextStep && !sessionId) continue;
    out[String(key)] = { file, line, command, checks, nextStep, sessionId, updatedAt };
  }
  return out;
}

export function normalizeHubConfig(raw) {
  const def = defaultHubConfig();
  if (!raw || typeof raw !== "object") return def;
  const archived = Array.isArray(raw.archived) ? [...new Set(raw.archived.map((k) => String(k).trim()).filter(Boolean))].sort() : [];
  const pinned = Array.isArray(raw.pinned) ? [...new Set(raw.pinned.map((k) => String(k).trim()).filter(Boolean))].sort() : [];
  const paused = Number(raw.pausedAfterDays);
  const suggest = Number(raw.archiveSuggestDays);
  const displayNames = {};
  if (raw.displayNames && typeof raw.displayNames === "object" && !Array.isArray(raw.displayNames)) {
    for (const [key, value] of Object.entries(raw.displayNames)) {
      const k = String(key).trim();
      const v = String(value == null ? "" : value).trim();
      if (k && v) displayNames[k] = v.slice(0, 80);
    }
  }
  const topicStates = {};
  if (raw.topicStates && typeof raw.topicStates === "object" && !Array.isArray(raw.topicStates)) {
    for (const [gid, state] of Object.entries(raw.topicStates)) {
      if (!gid || !state || typeof state !== "object") continue;
      const done = Boolean(state.done);
      const until = Number(state.snoozedUntil);
      const snoozedUntil = Number.isFinite(until) && until > 0 ? Math.round(until) : 0;
      if (done || snoozedUntil) topicStates[gid] = { done, snoozedUntil };
    }
  }
  return {
    archived,
    pausedAfterDays: Number.isFinite(paused) && paused >= 0 ? paused : def.pausedAfterDays,
    archiveSuggestDays: Number.isFinite(suggest) && suggest > 0 ? suggest : def.archiveSuggestDays,
    displayNames,
    pinned,
    topicStates,
    contributors: normalizeContributorsConfig(raw.contributors),
    launchers: normalizeLaunchersConfig(raw.launchers),
    checkpoints: normalizeCheckpoints(raw.checkpoints),
    deadEnds: normalizeDeadEnds(raw.deadEnds),
    decisionStates: normalizeDecisionStates(raw.decisionStates),
    bookmarks: normalizeBookmarks(raw.bookmarks),
    nudges: normalizeNudgesConfig(raw.nudges),
    settings: normalizeSettingsConfig(raw.settings),
  };
}

export function projectDisplayName(key, config) {
  const rawKey = String(key || "");
  const configured = config && config.displayNames ? config.displayNames[rawKey] : "";
  if (configured) return configured;
  let base = rawKey.replace(/-[0-9a-f]{8}$/i, "").replace(/[-_]+/g, " ").trim();
  if (!base) return rawKey || "Project";
  const agent = base.match(/^agent ([0-9a-f]{8})\b/i);
  if (agent) return `Agent ${agent[1]}`;
  if (base.length > 38) base = `${base.slice(0, 36).trimEnd()}…`;
  return base
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function loadHubConfig(store) {
  let raw = null;
  try {
    raw = readJson(path.join(store, "hub-config.json"), null);
  } catch {
    raw = null;
  }
  return normalizeHubConfig(raw);
}

export function saveHubConfig(store, config) {
  fs.mkdirSync(store, { recursive: true });
  writeJsonAtomic(path.join(store, "hub-config.json"), normalizeHubConfig(config));
}

function tryReadJson(file) {
  if (!fs.existsSync(file)) return { exists: false, data: null, error: null };
  try {
    return { exists: true, data: JSON.parse(fs.readFileSync(file, "utf8")), error: null };
  } catch (error) {
    return { exists: true, data: null, error: error && error.message ? error.message : String(error) };
  }
}

export function listProjectDirs(store) {
  if (!store || !fs.existsSync(store)) return [];
  let entries = [];
  try {
    entries = fs.readdirSync(store, { withFileTypes: true });
  } catch {
    return [];
  }
  const out = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const name = entry.name;
    if (name.startsWith(".") || name === "views" || /backup/i.test(name)) continue;
    const dir = path.join(store, name);
    const looksLikeStore =
      fs.existsSync(path.join(dir, "project.txt")) ||
      fs.existsSync(path.join(dir, "ledger.json")) ||
      fs.existsSync(path.join(dir, "INDEX.md")) ||
      fs.existsSync(path.join(dir, "retro")) ||
      fs.existsSync(path.join(dir, "claims"));
    if (looksLikeStore) out.push(name);
  }
  out.sort();
  return out;
}

export function fingerprintProject(store, key) {
  const dir = path.join(store, key);
  const entries = [];
  const add = (rel) => {
    try {
      const st = fs.statSync(path.join(dir, rel));
      if (st.isFile()) entries.push(`${rel}:${st.size}:${Math.round(st.mtimeMs)}`);
    } catch {}
  };
  for (const file of ["project.txt", "ledger.json", "INDEX.md", "ARCHIVE.md"]) add(file);
  const list = (sub) => {
    try {
      return fs
        .readdirSync(path.join(dir, sub), { withFileTypes: true })
        .filter((e) => e.isFile())
        .map((e) => e.name)
        .sort();
    } catch {
      return [];
    }
  };
  for (const name of list("")) {
    if (name.toLowerCase().endsWith(".md") && !EXCLUDED_ROOT_MD.has(name.toLowerCase())) add(name);
  }
  for (const name of list("retro")) if (name.toLowerCase().endsWith(".md")) add(`retro/${name}`);
  for (const name of list("claims")) if (name.toLowerCase().endsWith(".json")) add(`claims/${name}`);
  for (const name of STORE_VIEW_FILES) add(`views/${name}`);
  return sha256(entries.join("\n"));
}

function dirStats(dir) {
  let sizeBytes = 0;
  let fileCount = 0;
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    let entries = [];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        try {
          const st = fs.statSync(full);
          sizeBytes += st.size;
          fileCount++;
        } catch {}
      }
    }
  }
  return { sizeBytes, fileCount };
}

function normalizeStatus(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "unknown";
  if (raw === "done" || raw.includes("conclu")) return "done";
  if (raw === "blocked" || raw.includes("bloque")) return "blocked";
  if (raw === "in progress" || raw.includes("andamento")) return "in progress";
  return raw;
}

function splitSections(lines) {
  const sections = new Map();
  let current = null;
  for (const line of lines) {
    const match = line.match(/^##\s+(.+?)\s*$/);
    if (match) {
      current = match[1].trim().toLowerCase();
      sections.set(current, []);
      continue;
    }
    if (current) sections.get(current).push(line);
  }
  return sections;
}

function sectionLines(sections, matcher) {
  for (const [title, lines] of sections) {
    if (matcher(title)) return lines;
  }
  return [];
}

function sectionBullets(sections, matcher) {
  return sectionLines(sections, matcher)
    .map((l) => l.trim())
    .filter((l) => /^[-*]\s+/.test(l))
    .map((l) => l.replace(/^[-*]\s+/, "").trim())
    .filter((t) => t && !/^(none|nenhuma?|n\/a)\.?$/i.test(t));
}

function sectionText(sections, matcher) {
  return sectionLines(sections, matcher)
    .map((l) => l.trim())
    .filter((l) => l && !/^[-*]\s+/.test(l))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNoteDate(headerDate, fileName, fallback) {
  let match = String(headerDate || "").match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4] || 0), Number(match[5] || 0), 0).getTime();
  }
  match = String(fileName).match(/^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), 0).getTime();
  }
  return fallback || 0;
}

function parseFilesLine(text) {
  const raw = String(text || "");
  const ticked = [...raw.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()).filter(Boolean);
  if (ticked.length) return ticked;
  const cleaned = raw.replace(/\(\+\d+\s+more[^)]*\)/i, "").trim();
  if (!cleaned || /^(none|nenhum|n\/a)\.?$/i.test(cleaned)) return [];
  return cleaned
    .split(/[,;]+/)
    .map((x) => x.trim())
    .filter((x) => x && !/^(none|nenhum|n\/a)\.?$/i.test(x));
}

export function parseManualNote(project, fileName, text, fallbackDate = 0) {
  const lines = String(text || "").split(/\r?\n/);
  let title = "";
  const header = {};
  for (const line of lines) {
    if (/^##\s+/.test(line)) break;
    const heading = line.match(/^#\s+(.+)$/);
    if (heading && !title) {
      title = heading[1].replace(/^Handoff\s*[—–-]\s*/i, "").trim();
      continue;
    }
    const field = line.match(/^-\s+([A-Za-z][^:]*):\s*(.*)$/);
    if (field) header[field[1].trim().toLowerCase()] = field[2].trim();
  }
  if (!title) title = String(fileName).replace(/^\d{4}-\d{2}-\d{2}-\d{4}-/, "").replace(/\.md$/i, "");
  const sections = splitSections(lines);
  const goal = sectionText(sections, (t) => t === "goal");
  const summary = sectionText(sections, (t) => t === "summary") || goal;
  const decisions = sectionBullets(sections, (t) => t.startsWith("decisions"));
  const pending = sectionBullets(sections, (t) => t.startsWith("pending"));
  const files = [];
  for (const line of sectionLines(sections, (t) => t.startsWith("touched artifacts"))) {
    const match = line.match(/^-?\s*Files(?:\s*\([^)]*\))?:\s*(.*)$/i);
    if (match) files.push(...parseFilesLine(match[1]));
  }
  const skills = sectionBullets(sections, (t) => t.startsWith("suggested skills"));
  const headerProject = String(header.project || "").split("|")[0].trim();
  return {
    project,
    kind: "manual",
    file: fileName,
    link: `${project}/${fileName}`,
    date: parseNoteDate(header.date, fileName, fallbackDate),
    title,
    status: normalizeStatus(header.status),
    goal,
    summary,
    decisions,
    pending,
    files: [...new Set(files)],
    skills: [...new Set(skills)],
    sourceSession: header["source session"] || "",
    headerProject,
  };
}

function readClaims(dir, project) {
  const claimsDir = path.join(dir, "claims");
  if (!fs.existsSync(claimsDir)) return [];
  const out = [];
  let names = [];
  try {
    names = fs.readdirSync(claimsDir).filter((f) => f.endsWith(".json") && !f.endsWith(".tmp")).sort();
  } catch {
    return [];
  }
  for (const file of names) {
    const doc = tryReadJson(path.join(claimsDir, file));
    const claim = doc.data && typeof doc.data === "object" ? doc.data : null;
    if (!claim) continue;
    out.push({
      project,
      file,
      session_id: String(claim.session_id || ""),
      task: String(claim.task || ""),
      branch: String(claim.branch || ""),
      worktree: String(claim.worktree || ""),
      status: String(claim.status || ""),
      created_at: String(claim.created_at || ""),
      updated_at: String(claim.updated_at || ""),
      expires_at: String(claim.expires_at || ""),
    });
  }
  return out;
}

function workspacesFromMeta(meta) {
  const roots = Array.isArray(meta && meta.roots) ? meta.roots : [];
  const out = new Set();
  for (const root of roots) {
    const parts = toPosix(root).replace(/\/+$/, "").split("/").filter(Boolean);
    if (parts.length >= 2) {
      const parent = parts[parts.length - 2];
      if (parent && parent.length > 1 && !/^[a-z]:$/i.test(parent) && !GENERIC_WORKSPACES.has(parent.toLowerCase())) out.add(parent);
    }
  }
  return [...out].sort();
}

export function scanProject(store, key, { now = Date.now() } = {}) {
  const dir = path.join(store, key);
  const projectDoc = tryReadJson(path.join(dir, "project.txt"));
  const meta = projectDoc.data && typeof projectDoc.data === "object" ? projectDoc.data : {};
  const ledgerDoc = tryReadJson(path.join(dir, "ledger.json"));
  const ledger = ledgerDoc.data && typeof ledgerDoc.data === "object" ? ledgerDoc.data : { sessions: {} };
  if (!ledger.sessions || typeof ledger.sessions !== "object") ledger.sessions = {};

  let records = [];
  try {
    records = recordsOf(ledger, { descending: true });
  } catch {
    records = [];
  }

  const sessions = [];
  for (const record of records) {
    const files = Array.isArray(record.filesTouched) ? record.filesTouched.map((f) => (f && f.path ? String(f.path) : "")).filter(Boolean) : [];
    sessions.push({
      id: String(record.id || ""),
      parentId: record.parentId ? String(record.parentId) : null,
      title: noteTitleFor(record),
      created: Number(record.created) || 0,
      updated: Number(record.updated || record.created) || 0,
      status: displayStatus(record),
      outcome: record.outcome || "",
      agent: record.agent || "",
      goal: oneLine(record.goal || "", 600),
      summary: oneLine(effectiveSummary(record), 900),
      decisions: (effectiveDecisions(record) || []).map((x) => oneLine(x, 500)).filter(Boolean),
      pending: (effectivePending(record) || []).map((x) => oneLine(x, 500)).filter(Boolean),
      themes: effectiveThemes(record),
      files,
      skills: Array.isArray(record.skills) ? record.skills.filter(Boolean).map(String) : [],
      archived: Boolean(record.archived),
      noteFile: record.noteFile ? `retro/${record.noteFile}` : null,
    });
  }

  const manualNotes = [];
  const rootMdNames = [];
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const lower = entry.name.toLowerCase();
      if (!lower.endsWith(".md") || EXCLUDED_ROOT_MD.has(lower) || !/^\d{4}-\d{2}-\d{2}/.test(entry.name)) continue;
      rootMdNames.push(entry.name);
    }
  } catch {}
  rootMdNames.sort();
  for (const file of rootMdNames) {
    try {
      const full = path.join(dir, file);
      const st = fs.statSync(full);
      manualNotes.push(parseManualNote(key, file, fs.readFileSync(full, "utf8"), st.mtimeMs));
    } catch {}
  }
  manualNotes.sort((a, b) => b.date - a.date || a.file.localeCompare(b.file));

  let retroFiles = [];
  try {
    retroFiles = fs.readdirSync(path.join(dir, "retro")).filter((f) => f.toLowerCase().endsWith(".md")).sort();
  } catch {}
  const retroSet = new Set(retroFiles);
  const ledgerNoteFiles = new Set(sessions.map((s) => (s.noteFile ? s.noteFile.replace(/^retro\//, "") : "")).filter(Boolean));
  const missingNoteFiles = [...ledgerNoteFiles].filter((f) => !retroSet.has(f)).sort();
  const extraRetroFiles = retroFiles.filter((f) => !ledgerNoteFiles.has(f));

  let rawThreads = [];
  let threadsError = null;
  try {
    rawThreads = buildCanonicalThreads(ledger);
  } catch (error) {
    threadsError = error && error.message ? error.message : String(error);
  }
  const threads = rawThreads.map((t) => ({
    id: t.id,
    text: t.text,
    category: t.category,
    createdAt: Number(t.createdAt) || 0,
    lastAt: Number(t.lastAt) || 0,
    sourceCount: Number(t.sourceCount) || 1,
    memberCount: Array.isArray(t.memberIds) ? t.memberIds.length : 1,
    confidenceLabel: t.confidenceLabel || "",
    topConfidence: Number(t.topConfidence) || 0,
    sourceTitle: t.sourceTitle || "",
    sourceNote: t.sourceNote || null,
    files: Array.isArray(t.files) ? t.files : [],
    themes: Array.isArray(t.themes) ? t.themes : [],
    inferenceReason: t.inferenceReason || "",
    possiblyResolvedBy: t.possiblyResolvedBy ? { sessionId: t.possiblyResolvedBy.sessionId, confidence: t.possiblyResolvedBy.confidence } : null,
    relatedSessionId: t.related && t.related[0] ? t.related[0].sessionId : null,
  }));

  const claims = readClaims(dir, key);

  const themeCount = new Map();
  const fileSet = new Set();
  const skillSet = new Set();
  for (const s of sessions) {
    for (const theme of s.themes) themeCount.set(theme, (themeCount.get(theme) || 0) + 1);
    for (const file of s.files) fileSet.add(file);
    for (const skill of s.skills) skillSet.add(skill);
  }
  for (const note of manualNotes) {
    for (const file of note.files) fileSet.add(file);
    for (const skill of note.skills) skillSet.add(skill);
  }
  const themesSorted = [...themeCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const themesTop = themesSorted.slice(0, 20).map(([name, count]) => ({ name, count }));
  const files = [...fileSet].sort().slice(0, 1000);
  const skills = [...skillSet].sort();

  let viewsFiles = [];
  let newestViewMtime = 0;
  for (const file of STORE_VIEW_FILES) {
    try {
      const st = fs.statSync(path.join(dir, "views", file));
      viewsFiles.push(file);
      newestViewMtime = Math.max(newestViewMtime, st.mtimeMs);
    } catch {}
  }
  const missingViews = STORE_VIEW_FILES.filter((f) => !viewsFiles.includes(f));
  let ledgerMtime = 0;
  try {
    ledgerMtime = fs.statSync(path.join(dir, "ledger.json")).mtimeMs;
  } catch {}
  let newestNoteMtime = 0;
  for (const note of manualNotes) {
    try {
      const st = fs.statSync(path.join(dir, note.file));
      newestNoteMtime = Math.max(newestNoteMtime, st.mtimeMs);
    } catch {}
  }
  for (const file of retroFiles) {
    try {
      const st = fs.statSync(path.join(dir, "retro", file));
      newestNoteMtime = Math.max(newestNoteMtime, st.mtimeMs);
    } catch {}
  }

  const { sizeBytes, fileCount } = dirStats(dir);
  const roots = Array.isArray(meta.roots) ? meta.roots.map(String) : [];
  const rootsAvailable = roots.length ? roots.some((root) => { try { return fs.existsSync(root); } catch { return false; } }) : null;

  const lastSessionAt = sessions.reduce((max, s) => Math.max(max, s.created, s.updated), 0);
  const lastManualNoteAt = manualNotes.reduce((max, n) => Math.max(max, n.date), 0);
  const lastRetroAt = sessions.reduce((max, s) => Math.max(max, s.noteFile ? s.created : 0), 0);
  let lastClaimAt = 0;
  for (const c of claims) {
    for (const iso of [c.updated_at, c.created_at]) {
      const ms = Date.parse(iso);
      if (Number.isFinite(ms)) lastClaimAt = Math.max(lastClaimAt, ms);
    }
  }
  let dirMtime = 0;
  try {
    dirMtime = fs.statSync(dir).mtimeMs;
  } catch {}
  const activitySignal = Math.max(lastSessionAt, lastManualNoteAt, lastRetroAt, lastClaimAt);
  const lastActivityAt = activitySignal || dirMtime;

  const manualCandidate = manualNotes[0] || null;
  const rootSessions = sessions.filter((s) => !s.parentId).sort((a, b) => b.created - a.created);
  const sessionCandidate = rootSessions[0] || sessions[0] || null;
  let lastHandoff = null;
  if (manualCandidate && (!sessionCandidate || manualCandidate.date >= sessionCandidate.created)) {
    lastHandoff = {
      title: manualCandidate.title,
      date: manualCandidate.date,
      kind: "manual",
      status: manualCandidate.status,
      href: `../${key}/${manualCandidate.file}`,
      note: manualCandidate.link,
      sessionId: manualCandidate.sourceSession || "",
    };
  } else if (sessionCandidate) {
    lastHandoff = {
      title: sessionCandidate.title,
      date: sessionCandidate.created,
      kind: "retro",
      status: sessionCandidate.status,
      href: sessionCandidate.noteFile ? `../${key}/${sessionCandidate.noteFile}` : `../${key}/views/timeline.html?session=${encodeURIComponent(sessionCandidate.id)}`,
      note: sessionCandidate.noteFile ? `${key}/${sessionCandidate.noteFile}` : null,
      sessionId: sessionCandidate.id,
    };
  }

  let threadsErrorText = threadsError;
  const headerMismatch = [];
  for (const note of manualNotes) {
    if (note.headerProject && note.headerProject !== key) headerMismatch.push(note.file);
  }
  const missingSummary = sessions.filter((s) => !s.summary).length;
  const missingGoalNotes = manualNotes.filter((n) => !n.goal).length;

  const pendingCount = sessions.reduce((sum, s) => sum + s.pending.length, 0) + manualNotes.reduce((sum, n) => sum + n.pending.length, 0);
  const decisionsCount = sessions.reduce((sum, s) => sum + s.decisions.length, 0) + manualNotes.reduce((sum, n) => sum + n.decisions.length, 0);
  const openClaims = claims.filter((c) => c.status !== "done");

  const data = {
    key,
    identity: typeof meta.identity === "string" ? meta.identity : "",
    workspaces: workspacesFromMeta(meta),
    rootsAvailable,
    counts: {
      sessions: sessions.length,
      roots: rootSessions.length,
      subagents: sessions.length - rootSessions.length,
      manualNotes: manualNotes.length,
      retroNotes: sessions.filter((s) => s.noteFile).length,
      notes: manualNotes.length + sessions.filter((s) => s.noteFile).length,
      pending: pendingCount,
      decisions: decisionsCount,
      threads: threads.length,
      attentionThreads: threads.filter((t) => t.category !== "sem-retomada").length,
      openClaims: openClaims.length,
    },
    themesTop,
    themes: themesSorted.slice(0, 60).map(([name]) => name),
    files,
    skills,
    sessions,
    manualNotes,
    threads,
    claims,
    lastSessionAt,
    lastManualNoteAt,
    lastNoteAt: Math.max(lastManualNoteAt, lastRetroAt),
    lastClaimAt,
    lastActivityAt,
    lastHandoff,
    inputs: {
      metaExists: projectDoc.exists,
      metaError: projectDoc.error,
      ledgerExists: ledgerDoc.exists,
      ledgerError: ledgerDoc.error,
      ledgerMtime,
      archiveExists: fs.existsSync(path.join(dir, "ARCHIVE.md")),
      indexExists: fs.existsSync(path.join(dir, "INDEX.md")),
      retroFiles: retroFiles.length,
      missingNoteFiles: missingNoteFiles.slice(0, 12),
      missingNoteFileCount: missingNoteFiles.length,
      extraRetroFiles: extraRetroFiles.length,
      missingViews,
      viewsFiles,
      hasNotebook: viewsFiles.includes("index.html"),
      newestViewMtime,
      newestNoteMtime,
      sessionsMissingSummary: missingSummary,
      manualNotesMissingGoal: missingGoalNotes,
      headerMismatch,
      threadsError: threadsErrorText,
      sizeBytes,
      fileCount,
    },
  };
  return data;
}

function classify(lastActivityAt, key, config, now) {
  if (config.archived.includes(key)) return "archived";
  const ageDays = lastActivityAt ? (now - lastActivityAt) / DAY_MS : Infinity;
  return ageDays <= config.pausedAfterDays ? "active" : "paused";
}

function attentionScore(thread) {
  return (thread.category === "retomar" ? 2 : 0) + Math.min(120, thread.ageDays) / 60 + Math.min(2, thread.sourceCount - 1) * 0.5;
}

function buildRelations(projects) {
  const pairs = new Map();
  const sharedItems = new Map();
  const addItem = (type, name, key) => {
    if (!name) return;
    const id = `${type}:${name.toLowerCase()}`;
    let entry = sharedItems.get(id);
    if (!entry) {
      entry = { type, name, projects: new Set() };
      sharedItems.set(id, entry);
    }
    entry.projects.add(key);
  };
  for (const project of projects) {
    for (const theme of project.themes || []) {
      if (GENERIC_THEMES.has(theme.toLowerCase())) continue;
      addItem("theme", theme, project.key);
    }
    for (const file of project.files || []) {
      const lower = file.toLowerCase();
      if (GENERIC_FILES.has(lower)) continue;
      addItem("file", file, project.key);
    }
    for (const skill of project.skills || []) addItem("skill", skill, project.key);
    for (const workspace of project.workspaces || []) addItem("workspace", workspace, project.key);
  }
  const list = [...sharedItems.values()]
    .filter((item) => item.projects.size >= 2)
    .map((item) => ({ type: item.type, name: item.name, projects: [...item.projects].sort() }))
    .sort((a, b) => b.projects.length - a.projects.length || a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  for (const item of list) {
    const keys = item.projects;
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        const a = keys[i], b = keys[j];
        const pairKey = `${a}\u0000${b}`;
        let pair = pairs.get(pairKey);
        if (!pair) {
          pair = { a, b, files: [], themes: [], skills: [], workspaces: [] };
          pairs.set(pairKey, pair);
        }
        if (item.type === "file") pair.files.push(item.name);
        else if (item.type === "theme") pair.themes.push(item.name);
        else if (item.type === "skill") pair.skills.push(item.name);
        else if (item.type === "workspace") pair.workspaces.push(item.name);
      }
    }
  }
  const edges = [...pairs.values()]
    .map((p) => ({
      ...p,
      score: Number((p.files.length * 3 + p.themes.length * 1.5 + p.skills.length * 2 + p.workspaces.length).toFixed(2)),
    }))
    .filter((e) => e.score > 0)
    .sort((x, y) => y.score - x.score || x.a.localeCompare(y.a) || x.b.localeCompare(y.b))
    .slice(0, 80);
  const degree = new Map();
  for (const edge of edges) {
    degree.set(edge.a, (degree.get(edge.a) || 0) + 1);
    degree.set(edge.b, (degree.get(edge.b) || 0) + 1);
  }
  const connected = [...degree.keys()].sort((a, b) => degree.get(b) - degree.get(a) || a.localeCompare(b));
  const isolated = projects.map((p) => p.key).filter((k) => !degree.has(k)).sort();
  return {
    edges,
    nodes: connected.slice(0, 28),
    isolated,
    degree: Object.fromEntries(degree),
    sharedItems: list.slice(0, 80),
  };
}

function scanBackups(store) {
  const parent = path.dirname(store);
  const base = path.basename(store);
  let entries = [];
  try {
    entries = fs
      .readdirSync(parent, { withFileTypes: true })
      .filter(
        (e) =>
          e.isDirectory() &&
          e.name !== base &&
          (e.name.startsWith(`${base}-backup`) || e.name.startsWith(`${base}-bak`) || e.name.startsWith("handoffs-backup"))
      );
  } catch {
    return [];
  }
  return entries
    .map((entry) => {
      const dir = path.join(parent, entry.name);
      let stores = 0, notes = 0;
      try {
        for (const sub of fs.readdirSync(dir, { withFileTypes: true })) {
          if (!sub.isDirectory()) continue;
          const subDir = path.join(dir, sub.name);
          if (fs.existsSync(path.join(subDir, "ledger.json")) || fs.existsSync(path.join(subDir, "INDEX.md"))) stores++;
          try {
            for (const f of fs.readdirSync(subDir)) {
              if (f.toLowerCase().endsWith(".md") && !EXCLUDED_ROOT_MD.has(f.toLowerCase())) notes++;
            }
          } catch {}
          try {
            for (const f of fs.readdirSync(path.join(subDir, "retro"))) if (f.toLowerCase().endsWith(".md")) notes++;
          } catch {}
        }
      } catch {}
      return { name: entry.name, stores, notes, ...dirStats(dir) };
    })
    .sort((a, b) => b.name.localeCompare(a.name));
}

export function buildGlobalLedger({ store, now = Date.now(), force = false, cache = null, version = VERSION } = {}) {
  const config = loadHubConfig(store);
  const keys = listProjectDirs(store);
  const prev = cache && cache.dataVersion === HUB_DATA_VERSION && cache.projects ? cache : { dataVersion: HUB_DATA_VERSION, projects: {} };
  const nextCache = { dataVersion: HUB_DATA_VERSION, projects: {}, opencode: null };
  const rescanned = [];
  const reused = [];
  const scanned = [];

  for (const key of keys) {
    const fingerprint = fingerprintProject(store, key);
    const cached = prev.projects[key];
    let data;
    if (!force && cached && cached.fingerprint === fingerprint && cached.data) {
      data = cached.data;
      reused.push(key);
    } else {
      data = scanProject(store, key, { now });
      rescanned.push(key);
    }
    nextCache.projects[key] = { fingerprint, data };
    scanned.push(data);
  }

  const opencodeDbPath = resolveOpenCodeDbPath();
  const opencodeStamp = openCodeDbStamp(opencodeDbPath);
  const rootEntries = storeRootsForHub(store);
  const opencodeCacheKey = opencodeStamp
    ? sha256(JSON.stringify({ stamp: opencodeStamp, roots: sha256(JSON.stringify(rootEntries.map((entry) => [entry.key, entry.roots]))) }))
    : "unavailable";
  let opencodeData;
  if (!opencodeDbPath) {
    opencodeData = unavailableOpenCodeEnrichment("OpenCode database enrichment is disabled", now);
  } else if (!opencodeStamp) {
    opencodeData = unavailableOpenCodeEnrichment("OpenCode database was not found", now);
  } else if (!force && cache && cache.opencode && cache.opencode.key === opencodeCacheKey && cache.opencode.data) {
    opencodeData = cache.opencode.data;
  } else {
    opencodeData = readOpenCodeEnrichment({ dbPath: opencodeDbPath, projects: rootEntries, now });
  }
  nextCache.opencode = { key: opencodeCacheKey, data: opencodeData };
  const contributors = buildContributorsForHub(store, config.contributors);
  nextCache.contributors = contributors.fingerprint;

  const projects = scanned.map((data) => ({
    key: data.key,
    name: projectDisplayName(data.key, config),
    identity: data.identity,
    pinned: config.pinned.includes(data.key),
    status: classify(data.lastActivityAt, data.key, config, now),
    workspaces: data.workspaces,
    rootsAvailable: data.rootsAvailable,
    hasNotebook: Boolean(data.inputs.hasNotebook),
    counts: data.counts,
    themesTop: data.themesTop,
    lastSessionAt: data.lastSessionAt,
    lastManualNoteAt: data.lastManualNoteAt,
    lastNoteAt: data.lastNoteAt,
    lastClaimAt: data.lastClaimAt,
    lastActivityAt: data.lastActivityAt,
    lastHandoff: data.lastHandoff,
  }));
  projects.sort((a, b) => b.lastActivityAt - a.lastActivityAt || a.key.localeCompare(b.key));
  const projectNames = Object.fromEntries(projects.map((p) => [p.key, p.name]));

  const sessions = [];
  for (const data of scanned) {
    for (const s of data.sessions) sessions.push({ ...s, project: data.key, projectName: projectNames[data.key] });
  }
  sessions.sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));

  const manualNotes = [];
  for (const data of scanned) {
    for (const note of data.manualNotes) manualNotes.push({ ...note, project: data.key, projectName: projectNames[data.key] });
  }
  manualNotes.sort((a, b) => b.date - a.date || a.title.localeCompare(b.title));

  const threads = [];
  for (const data of scanned) {
    for (const t of data.threads) {
      const ageDays = Math.max(0, Math.floor((now - t.createdAt) / DAY_MS));
      const gid = `${data.key}#${t.id}`;
      const state = config.topicStates[gid] || {};
      threads.push({
        ...t,
        project: data.key,
        projectName: projectNames[data.key],
        gid,
        ageDays,
        topicState: { done: Boolean(state.done), snoozedUntil: Number(state.snoozedUntil) || 0 },
        href: `project.html?key=${encodeURIComponent(data.key)}#topics`,
      });
    }
  }
  threads.sort((a, b) => b.createdAt - a.createdAt || a.gid.localeCompare(b.gid));
  const visibleThreads = threads.filter((t) => !t.topicState.done && !(t.topicState.snoozedUntil > now));
  const handledThreads = threads
    .filter((t) => t.topicState.done || t.topicState.snoozedUntil > now)
    .slice()
    .sort((a, b) => (b.topicState.snoozedUntil || 0) - (a.topicState.snoozedUntil || 0) || b.lastAt - a.lastAt);
  const actionableThreads = visibleThreads.filter((t) => t.category !== "sem-retomada");
  const attention = (actionableThreads.length ? actionableThreads : visibleThreads)
    .slice()
    .sort((a, b) => attentionScore(b) - attentionScore(a) || b.lastAt - a.lastAt)
    .slice(0, 12);

  const decisions = [];
  const pending = [];
  for (const s of sessions) {
    const link = s.noteFile ? `../${s.project}/${s.noteFile}` : `project.html?key=${encodeURIComponent(s.project)}`;
    for (const text of s.decisions) {
      decisions.push({ text, project: s.project, projectName: projectNames[s.project], date: s.created, title: s.title, sessionId: s.id, link, source: "session" });
    }
    for (const text of s.pending) {
      pending.push({ text, project: s.project, projectName: projectNames[s.project], date: s.created, title: s.title, sessionId: s.id, link, source: "session" });
    }
  }
  for (const note of manualNotes) {
    const link = `../${note.project}/${note.file}`;
    for (const text of note.decisions) {
      decisions.push({ text, project: note.project, projectName: projectNames[note.project], date: note.date, title: note.title, sessionId: note.sourceSession || "", link, source: "manual" });
    }
    for (const text of note.pending) {
      pending.push({ text, project: note.project, projectName: projectNames[note.project], date: note.date, title: note.title, sessionId: note.sourceSession || "", link, source: "manual" });
    }
  }
  for (const d of decisions) {
    d.id = sha256(`${d.project}\n${d.text}`).slice(0, 12);
    const state = config.decisionStates ? config.decisionStates[d.id] : null;
    if (state && state.supersededBy) {
      d.supersededBy = state.supersededBy;
      d.supersededAt = state.supersededAt || 0;
    }
  }
  for (const item of pending) item.id = sha256(`${item.project}\n${item.text}`).slice(0, 12);
  decisions.sort((a, b) => b.date - a.date);
  pending.sort((a, b) => b.date - a.date);

  const claims = [];
  for (const data of scanned) {
    for (const claim of data.claims) {
      const expiresMs = Date.parse(claim.expires_at);
      const expired = claim.status !== "done" && Number.isFinite(expiresMs) && expiresMs < now;
      const state = claim.status === "done" ? "done" : expired ? "expired" : "open";
      claims.push({ ...claim, projectName: projectNames[data.key], expired, state, worktreeLabel: path.basename(toPosix(claim.worktree).replace(/\/+$/, "")) || "worktree", conflicts: [] });
    }
  }
  const conflictGroups = [];
  const openClaims = claims.filter((c) => c.state === "open");
  const byWorktree = new Map();
  for (const claim of openClaims) {
    const wt = toPosix(claim.worktree).replace(/\/+$/, "").toLowerCase();
    if (!wt) continue;
    if (!byWorktree.has(wt)) byWorktree.set(wt, []);
    byWorktree.get(wt).push(claim);
  }
  for (const [, list] of byWorktree) {
    if (list.length < 2) continue;
    const distinctSessions = [...new Set(list.map((c) => c.session_id || `${c.project}/${c.file}`))];
    if (distinctSessions.length < 2) continue;
    const group = {
      worktreeLabel: list[0].worktreeLabel,
      branches: [...new Set(list.map((c) => c.branch))].sort(),
      type: new Set(list.map((c) => c.branch)).size > 1 ? "same_worktree" : "same_branch",
      claims: list.map((c) => ({ project: c.project, file: c.file, session_id: c.session_id, branch: c.branch, task: c.task })),
    };
    conflictGroups.push(group);
    for (const claim of list) {
      for (const other of list) {
        if (other === claim) continue;
        claim.conflicts.push({
          type: other.branch === claim.branch ? "same_branch" : "same_worktree",
          project: other.project,
          session_id: other.session_id,
          branch: other.branch,
        });
      }
    }
  }
  claims.sort((a, b) => {
    const rank = { open: 0, expired: 1, done: 2 };
    return (rank[a.state] ?? 3) - (rank[b.state] ?? 3) || String(b.updated_at).localeCompare(String(a.updated_at));
  });

  const relations = buildRelations(scanned);

  const backups = scanBackups(store);
  const healthStores = [];
  for (const data of scanned) {
    const input = data.inputs;
    const issues = [];
    const add = (level, code, text) => issues.push({ level, code, text });
    if (!input.metaExists) add("warn", "meta_missing", "Project details are missing.");
    if (input.metaError) add("error", "meta_invalid", `Project details could not be read: ${oneLine(input.metaError, 120)}`);
    if (!input.ledgerExists) {
      add("info", "ledger_missing", "No organized history yet. Nothing is wrong; notes will appear after the first session.");
    } else {
      if (input.ledgerError) add("error", "ledger_invalid", `Project history could not be read: ${oneLine(input.ledgerError, 120)}`);
      if (input.missingViews.length === STORE_VIEW_FILES.length) add("warn", "views_missing", "Project pages have not been generated yet.");
      else if (input.missingViews.length) add("warn", "views_partial", `Some project pages are missing: ${input.missingViews.join(", ")}`);
      else if (input.ledgerMtime && input.newestViewMtime && input.newestViewMtime + 1500 < input.ledgerMtime) {
        add("warn", "views_stale", "Project pages are older than the latest history.");
      }
      if (input.missingNoteFileCount) add("warn", "notes_missing", `${input.missingNoteFileCount} summary note(s) listed in history have no file.`);
      if (input.sessionsMissingSummary) add("info", "summary_missing", `${input.sessionsMissingSummary} work session(s) have no summary yet.`);
      if (input.manualNotesMissingGoal) add("warn", "goal_missing", `${input.manualNotesMissingGoal} handoff note(s) have no Goal section.`);
      if (input.headerMismatch && input.headerMismatch.length) add("warn", "project_mismatch", `${input.headerMismatch.length} note(s) mention a different project name.`);
      if (input.threadsError) add("warn", "threads_error", `Open topics could not be calculated: ${oneLine(input.threadsError, 120)}`);
    }
    const expiredClaims = data.claims.filter((c) => c.status !== "done" && c.expires_at && Date.parse(c.expires_at) < now).length;
    if (expiredClaims) add("info", "claims_expired", `${expiredClaims} active edit(s) expired without being released.`);
    if (data.rootsAvailable === false) add("info", "root_unavailable", "Project folder was not found on this computer; automatic page updates are skipped.");
    const hasError = issues.some((i) => i.level === "error");
    const hasWarn = issues.some((i) => i.level === "warn");
    healthStores.push({
      key: data.key,
      name: projectNames[data.key],
      status: hasError ? "error" : hasWarn ? "warn" : "ok",
      issues,
      sizeBytes: input.sizeBytes,
      fileCount: input.fileCount,
      archiveExists: input.archiveExists,
      indexExists: input.indexExists,
      ledgerExists: input.ledgerExists,
      hasNotebook: input.hasNotebook,
      ledgerError: input.ledgerError,
      viewsMissing: input.missingViews.length === STORE_VIEW_FILES.length ? "all" : input.missingViews,
      viewsStale: Boolean(input.ledgerMtime && input.newestViewMtime && input.newestViewMtime + 1500 < input.ledgerMtime),
      activeClaims: data.claims.filter((c) => c.status !== "done" && !(c.expires_at && Date.parse(c.expires_at) < now)).length,
      expiredClaims,
      doneClaims: data.claims.filter((c) => c.status === "done").length,
    });
  }
  const health = {
    stores: healthStores,
    summary: {
      stores: healthStores.length,
      ok: healthStores.filter((s) => s.status === "ok").length,
      warn: healthStores.filter((s) => s.status === "warn").length,
      error: healthStores.filter((s) => s.status === "error").length,
      issues: healthStores.reduce((n, s) => n + s.issues.length, 0),
      totalBytes: scanned.reduce((n, d) => n + d.inputs.sizeBytes, 0),
      backups: backups.reduce((n, b) => n + b.sizeBytes, 0),
    },
    backups,
  };

  const archiveSuggestDays = config.archiveSuggestDays;
  const archiveCutoff = now - archiveSuggestDays * DAY_MS;
  const archiveProjects = projects.map((project) => {
    const data = scanned.find((d) => d.key === project.key);
    const notes = [
      ...data.sessions.filter((s) => s.noteFile).map((s) => ({ kind: "retro", date: s.created, archivedFlag: s.archived, title: s.title })),
      ...data.manualNotes.map((n) => ({ kind: "manual", date: n.date, archivedFlag: false, title: n.title })),
    ];
    const buckets = { recent: 0, mid: 0, old: 0 };
    for (const note of notes) {
      const age = (now - note.date) / DAY_MS;
      if (age <= archiveSuggestDays) buckets.recent++;
      else if (age <= 90) buckets.mid++;
      else buckets.old++;
    }
    const candidates = notes.filter((n) => n.date < archiveCutoff).length;
    const archivedFlagCount = notes.filter((n) => n.archivedFlag).length;
    const suggested = project.status === "archived" || project.status === "paused";
    let suggestion = "";
    if (project.status === "archived") suggestion = "Archived in this hub. Notes are kept for reference.";
    else if (project.status === "paused") suggestion = `No activity for more than ${config.pausedAfterDays} days - consider archiving or picking it back up.`;
    return {
      key: project.key,
      name: project.name,
      status: project.status,
      hasNotebook: Boolean(data.inputs.hasNotebook),
      manualNotes: data.manualNotes.length,
      retroNotes: data.sessions.filter((s) => s.noteFile).length,
      activeFlagNotes: archivedFlagCount,
      buckets,
      candidates,
      archiveExists: data.inputs.archiveExists,
      sizeBytes: data.inputs.sizeBytes,
      suggested,
    };
  });
  const archive = {
    suggestDays: archiveSuggestDays,
    projects: archiveProjects.sort((a, b) => {
      const rank = { archived: 0, paused: 1, active: 2 };
      return (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || b.candidates - a.candidates || a.key.localeCompare(b.key);
    }),
    totals: {
      manualNotes: manualNotes.length,
      retroNotes: sessions.filter((s) => s.noteFile).length,
      candidates: archiveProjects.reduce((n, p) => n + p.candidates, 0),
      archivedProjects: projects.filter((p) => p.status === "archived").length,
    },
  };

  const totals = {
    projects: projects.length,
    active: projects.filter((p) => p.status === "active").length,
    paused: projects.filter((p) => p.status === "paused").length,
    archived: projects.filter((p) => p.status === "archived").length,
    sessions: sessions.length,
    roots: sessions.filter((s) => !s.parentId).length,
    subagents: sessions.filter((s) => s.parentId).length,
    manualNotes: manualNotes.length,
    retroNotes: sessions.filter((s) => s.noteFile).length,
    pending: pending.length,
    decisions: decisions.length,
    threads: threads.length,
    threadsVisible: visibleThreads.length,
    handledTopics: handledThreads.length,
    attention: attention.length,
    claimsOpen: openClaims.length,
    claimsExpired: claims.filter((c) => c.state === "expired").length,
    claimsDone: claims.filter((c) => c.state === "done").length,
    conflicts: conflictGroups.length,
    decisionsRecent: 0,
  };

  const day = localDateKey(now);
  const inputsHash = sha256(
    JSON.stringify({
      dataVersion: HUB_DATA_VERSION,
      version,
      config,
      day,
      projects: keys.map((key) => [key, nextCache.projects[key].fingerprint]),
      opencode: opencodeCacheKey,
      contributors: contributors.fingerprint,
    })
  );

  const globalLedger = {
    version: HUB_DATA_VERSION,
    appVersion: version,
    generatedAt: new Date(now).toISOString(),
    now,
    day,
    inputsHash,
    config,
    totals,
    projects,
    projectNames,
    sessions,
    manualNotes,
    threads,
    handledTopics: handledThreads,
    attention,
    decisions,
    pending,
    claims,
    conflictGroups,
    relations,
    health,
    archive,
    opencode: opencodeData,
    contributors: contributors.data,
  };

  return { globalLedger, cache: nextCache, rescanned, reused, inputsHash };
}

export function buildSearchIndex(globalLedger) {
  const items = [];
  const push = (item) => {
    const hay = normalizeText(scrubAbsolutePaths(item.hay || "")).slice(0, 700);
    items.push({
      kind: item.kind,
      project: item.project,
      projectName: item.projectName || item.project,
      date: item.date || 0,
      status: item.status || "",
      title: scrubAbsolutePaths(oneLine(item.title || "", 220)),
      sub: scrubAbsolutePaths(oneLine(item.sub || "", 180)),
      href: item.href,
      branch: item.branch || "",
      flags: Array.isArray(item.flags) ? item.flags : [],
      hay,
    });
  };
  const names = globalLedger.projectNames || {};
  const fileSeen = new Map();
  for (const s of globalLedger.sessions) {
    push({
      kind: "Work session",
      project: s.project,
      projectName: s.projectName || names[s.project] || s.project,
      date: s.created,
      status: s.status,
      title: s.title,
      sub: s.summary,
      href: s.id ? `session.html?project=${encodeURIComponent(s.project)}&id=${encodeURIComponent(s.id)}` : `project.html?key=${encodeURIComponent(s.project)}`,
      hay: [s.title, s.goal, s.summary, ...(s.decisions || []), ...(s.pending || []), ...(s.themes || []), ...(s.files || []), ...(s.skills || []), s.agent, s.id].join(" "),
    });
    for (const f of s.files || []) {
      const key = `${s.project}\n${f}`;
      if (!fileSeen.has(key)) fileSeen.set(key, { project: s.project, path: f, date: s.created });
      else fileSeen.get(key).date = Math.max(fileSeen.get(key).date, s.created);
    }
  }
  for (const note of globalLedger.manualNotes) {
    push({
      kind: "Handoff note",
      project: note.project,
      projectName: note.projectName || names[note.project] || note.project,
      date: note.date,
      status: note.status,
      title: note.title,
      sub: note.goal || note.summary,
      href: `../${note.project}/${note.file}`,
      hay: [note.title, note.goal, note.summary, ...(note.decisions || []), ...(note.pending || []), ...(note.files || []), ...(note.skills || [])].join(" "),
    });
  }
  for (const decision of globalLedger.decisions) {
    push({
      kind: "Decision",
      project: decision.project,
      projectName: decision.projectName || names[decision.project] || decision.project,
      date: decision.date,
      status: "",
      title: decision.title,
      sub: decision.text,
      href: decision.link,
      hay: [decision.text, decision.title, decision.project].join(" "),
    });
  }
  for (const thread of globalLedger.threads) {
    const stale = (Number(thread.ageDays) || 0) >= 14 || thread.category === "sem-retomada";
    push({
      kind: "Open topic",
      project: thread.project,
      projectName: thread.projectName || names[thread.project] || thread.project,
      date: thread.createdAt,
      status: thread.category,
      title: thread.text,
      sub: thread.sourceTitle,
      href: thread.href,
      flags: stale ? ["stale"] : [],
      hay: [thread.text, thread.sourceTitle, ...(thread.files || []), ...(thread.themes || [])].join(" "),
    });
    for (const f of thread.files || []) {
      const key = `${thread.project}\n${f}`;
      if (!fileSeen.has(key)) fileSeen.set(key, { project: thread.project, path: f, date: Number(thread.createdAt) || 0 });
    }
  }
  for (const dead of (globalLedger.config && globalLedger.config.deadEnds) || []) {
    push({
      kind: "Dead end",
      project: dead.project,
      projectName: names[dead.project] || dead.project,
      date: dead.createdAt || 0,
      status: "",
      title: dead.text,
      sub: dead.file ? `Do not repeat · ${dead.file}` : "Do not repeat",
      href: `brief.html?project=${encodeURIComponent(dead.project)}&file=${encodeURIComponent(dead.file || "")}`,
      flags: ["dead-end"],
      hay: [dead.text, dead.file, "dead end do not repeat"].join(" "),
    });
  }
  for (const claim of globalLedger.claims || []) {
    push({
      kind: "Active edit",
      project: claim.project,
      projectName: claim.projectName || names[claim.project] || claim.project,
      date: Date.parse(claim.updated_at) || Date.parse(claim.created_at) || 0,
      status: claim.state || "",
      title: claim.task || "(no task title)",
      sub: [claim.branch, claim.state, claim.worktreeLabel].filter(Boolean).join(" · "),
      href: `project.html?key=${encodeURIComponent(claim.project)}`,
      branch: claim.branch || "",
      hay: [claim.task, claim.branch, claim.file, claim.state, claim.session_id].join(" "),
    });
  }
  for (const entry of fileSeen.values()) {
    push({
      kind: "File",
      project: entry.project,
      projectName: names[entry.project] || entry.project,
      date: entry.date || 0,
      status: "",
      title: entry.path,
      sub: `File touched in ${names[entry.project] || entry.project}`,
      href: `project.html?key=${encodeURIComponent(entry.project)}&tab=files`,
      hay: [entry.path, names[entry.project] || entry.project].join(" "),
    });
  }
  items.sort((a, b) => b.date - a.date);
  return items;
}

export function storeRootsForHub(store) {
  const out = [];
  for (const key of listProjectDirs(store)) {
    const doc = tryReadJson(path.join(store, key, "project.txt"));
    const meta = doc.data && typeof doc.data === "object" ? doc.data : {};
    const roots = Array.isArray(meta.roots) ? meta.roots.map(String) : [];
    out.push({ key, roots });
  }
  return out;
}

export function formatPeriodRange(since, until) {
  return `${formatLocal(since).slice(0, 10)} → ${formatLocal(until).slice(0, 10)}`;
}

export { classify as classifyProjectStatus, attentionScore, dirStats as computeDirStats };

export function hubInputsSignature({ store, config, version, now, cacheHashes }) {
  const day = localDateKey(now);
  return sha256(JSON.stringify({ dataVersion: HUB_DATA_VERSION, version, config, day, store: sha256(store), cacheHashes }));
}
