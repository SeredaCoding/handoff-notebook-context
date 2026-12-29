// Shared helpers for the handoff-notebook-context scripts.
// Zero dependencies, Node.js 18+, Windows/macOS/Linux.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:35 | Tipo: melhoria | Motivo: Liberar Search avancado, Map impact e Onboarding/states (v0.3.7) | Antes: VERSION 0.3.6 | Depois: VERSION 0.3.7
// @hist 28-12-2026 11:10 melhoria — Motivo: Liberar hub global v1.1.0 (Antes: VERSION 1.0.4 → Depois: VERSION 1.1.0) · 28-12-2026 11:44 melhoria — Motivo: Liberar hub em ingles simples (v1.2.0) (Antes: VERSION 1.1.0 → Depois: VERSION 1.2.0) · 28-12-2026 13:31 melhoria — Motivo: Liberar hub interativo artesanal (v1.3.0) (Antes: VERSION 1.2.0 → Depois: VERSION 1.3.0) · 28-12-2026 14:30 correção — Motivo: Liberar correcao visual do hub (v1.3.1) (Antes: VERSION 1.3.0 → Depois: VERSION 1.3.1) · 28-12-2026 15:24 melhoria — Motivo: Liberar timeline clara e enriquecimento OpenCode DB (v1.4.0) (Antes: VERSION 1.3.1 → Depois: VERSION 1.4.0) · 28-12-2026 16:00 correção — Motivo: Renumerar releases para serie sequencial e liberar traducao do CLI (v0.1.1) (Antes: VERSION 1.4.0 → Depois: VERSION 0.1.1) · 28-12-2026 16:30 melhoria — Motivo: Liberar sincronizacao de contribuidores GitHub no hub (v0.1.2) (Antes: VERSION 0.1.1 → Depois: VERSION 0.1.2) · 28-12-2026 16:46 melhoria — Motivo: Liberar UI de contribuidores no Help e Home (v0.1.3) (Antes: VERSION 0.1.2 → Depois: VERSION 0.1.3) · 28-12-2026 17:00 correção — Motivo: Liberar correcoes de atrito do audit de UX (v0.1.4) (Antes: VERSION 0.1.3 → Depois: VERSION 0.1.4) · 28-12-2026 17:17 melhoria — Motivo: Liberar Decisions paginada e leve (v0.1.5) (Antes: VERSION 0.1.4 → Depois: VERSION 0.1.5) · 28-12-2026 17:23 melhoria — Motivo: Liberar Connections enxuta e paginada (v0.1.6) (Antes: VERSION 0.1.5 → Depois: VERSION 0.1.6) · 28-12-2026 17:23 melhoria — Motivo: Liberar foco de Home/Project e Simple view mais limpo (v0.1.7) (Antes: VERSION 0.1.6 → Depois: VERSION 0.1.7) · 28-12-2026 17:35 melhoria — Motivo: Liberar compactacao de Health/Archive e clareza do Digest (v0.1.8) (Antes: VERSION 0.1.7 → Depois: VERSION 0.1.8) · 28-12-2026 17:35 melhoria — Motivo: Liberar polimento de filtros/foco/acessibilidade no hub (v0.1.9) (Antes: VERSION 0.1.8 → Depois: VERSION 0.1.9) · 28-12-2026 17:46 melhoria — Motivo: Liberar consolidacao de UX (Search limpo, Archive paginado, filtros fechados) (v0.2.0) (Antes: VERSION 0.1.9 → Depois: VERSION 0.2.0) · 28-12-2026 17:51 melhoria — Motivo: Liberar sistema de card-actions e alinhamento de botoes (v0.2.1) (Antes: VERSION 0.2.0 → Depois: VERSION 0.2.1) · 28-12-2026 18:00 melhoria — Motivo: Liberar grafo nativo de arquivos por projeto (v0.2.2) (Antes: VERSION 0.2.1 → Depois: VERSION 0.2.2) · 28-12-2026 18:15 melhoria — Motivo: Liberar Home focada em proxima acao e Copy resume prompt (v0.2.3) (Antes: VERSION 0.2.2 → Depois: VERSION 0.2.3) · 28-12-2026 18:15 melhoria — Motivo: Liberar arquivos compartilhados entre projetos em Connections (v0.2.4) (Antes: VERSION 0.2.3 → Depois: VERSION 0.2.4) · 28-12-2026 18:25 melhoria — Motivo: Liberar polimento visual workbench/anti-slop (v0.2.5) (Antes: VERSION 0.2.4 → Depois: VERSION 0.2.5) · 28-12-2026 18:35 melhoria — Motivo: Liberar acoes de manutencao claim done e refresh de contribuidores (v0.2.6) (Antes: VERSION 0.2.5 → Depois: VERSION 0.2.6) · 28-12-2026 18:45 melhoria — Motivo: Liberar QA de acessibilidade do shell e anchors unicos (v0.2.7) (Antes: VERSION 0.2.6 → Depois: VERSION 0.2.7) · 29-12-2026 12:10 melhoria — Motivo: Liberar viewer de notas Markdown seguro e Work map no projeto (v0.2.8) (Antes: VERSION 0.2.7 → Depois: VERSION 0.2.8) · 29-12-2026 13:30 melhoria — Motivo: Liberar shell workbench com rail/topbar/tema e abas no projeto (v0.2.9) (Antes: VERSION 0.2.8 → Depois: VERSION 0.2.9) · 29-12-2026 14:30 melhoria — Motivo: Unificar tema workbench entre hub e views por projeto na fonte unica (v0.3.0) (Antes: VERSION 0.2.9 → Depois: VERSION 0.3.0) · 29-12-2026 16:15 melhoria — Motivo: Liberar marca C3 monocromatica e favicon inline (v0.3.1) (Antes: VERSION 0.3.0 → Depois: VERSION 0.3.1) · 29-12-2026 16:45 melhoria — Motivo: Liberar Timeline em modos e Session lens (v0.3.2) (Antes: VERSION 0.3.1 → Depois: VERSION 0.3.2) · 29-12-2026 17:10 melhoria — Motivo: Liberar launchers configuraveis, split Resume e checkpoints (v0.3.3) (Antes: VERSION 0.3.2 → Depois: VERSION 0.3.3) · 29-12-2026 17:35 melhoria — Motivo: Liberar Brief, dead ends, supersessao e bookmarks (v0.3.4) (Antes: VERSION 0.3.3 → Depois: VERSION 0.3.4) · 29-12-2026 17:55 melhoria — Motivo: Liberar Inbox de nudges e pagina Settings (v0.3.5) (Antes: VERSION 0.3.4 → Depois: VERSION 0.3.5) · 29-12-2026 18:15 melhoria — Motivo: Liberar Capture composer, auto-draft de handoff e Home Focus (v0.3.6) (Antes: VERSION 0.3.5 → Depois: VERSION 0.3.6)
export const VERSION = "0.3.7";

export function toCamel(flag) {
  return flag
    .replace(/^--?/, "")
    .replace(/-([a-zA-Z0-9])/g, (_, c) => c.toUpperCase());
}

export function parseArgs(argv, flags = {}, aliases = {}) {
  const out = { _: [] };
  for (const [name, type] of Object.entries(flags)) {
    if (type === "bool") out[toCamel(name)] = false;
    else if (type === "multi") out[toCamel(name)] = [];
  }
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    if (arg === "--") {
      out._.push(...argv.slice(i + 1));
      break;
    }
    if (!arg.startsWith("-") || arg === "-") {
      out._.push(arg);
      continue;
    }
    let inline;
    if (arg.includes("=")) {
      const at = arg.indexOf("=");
      inline = arg.slice(at + 1);
      arg = arg.slice(0, at);
    }
    if (arg === "-h") arg = "--help";
    const canonical = aliases[arg] || arg;
    const type = flags[canonical];
    if (!type) {
      out.unknown = out.unknown || [];
      out.unknown.push(arg);
      continue;
    }
    const key = toCamel(canonical);
    if (type === "bool") {
      out[key] = inline === undefined ? true : !/^(false|0|no)$/i.test(inline);
    } else {
      const value = inline !== undefined ? inline : argv[++i];
      if (value === undefined) throw new Error(`${arg} requires a value`);
      if (type === "multi") (out[key] ||= []).push(value);
      else out[key] = value;
    }
  }
  return out;
}

export function fail(message, code = 1) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

export function slugify(text, max = 48) {
  const slug = String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
  return slug || "session";
}

export function shortId(id) {
  const s = String(id || "").replace(/^ses_/, "");
  return s.slice(-6) || "000000";
}

export function compact(text, max = 400) {
  const s = String(text ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}

export function oneLine(text, max = 120) {
  const s = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
}

// @alteracao Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: melhoria | Motivo: Evitar caminhos absolutos no HTML do hub | Antes: textos e indice mantinham caminhos locais | Depois: scrubAbsolutePaths encurta caminhos para …/arquivo
export function scrubAbsolutePaths(value) {
  let text = String(value == null ? "" : value);
  if (!text) return text;
  const shorten = (match) => {
    const parts = String(match).split(/[\\/]+/).filter(Boolean);
    const base = parts.length ? parts[parts.length - 1] : "";
    return base ? `…/${base}` : "…";
  };
  text = text.replace(/(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s`'"<>|)\]]*/g, shorten);
  text = text.replace(/(?:\\\\|\/\/)wsl\.localhost[\\/][^\s`'"<>|)\]]*/gi, shorten);
  text = text.replace(/(?<![A-Za-z0-9])\/(?:home|Users|root|var|mnt|dados|opt|usr|srv|etc|tmp)\/[^\s`'"<>|)\]]*/g, shorten);
  return text;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function mdCell(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (error && error.code === "ENOENT") return fallback;
    throw error;
  }
}

export function writeFileAtomic(file, content) {
  ensureDir(path.dirname(file));
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, file);
}

export function writeJsonAtomic(file, payload) {
  writeFileAtomic(file, JSON.stringify(payload, null, 2) + "\n");
}

export function sha256(text) {
  return crypto.createHash("sha256").update(String(text)).digest("hex");
}

export function toPosix(p) {
  return String(p ?? "").replace(/\\/g, "/");
}

function dateParts(ms) {
  const d = new Date(Number(ms));
  const pad = (n) => String(n).padStart(2, "0");
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  return {
    yyyy: String(d.getFullYear()),
    mm: pad(d.getMonth() + 1),
    dd: pad(d.getDate()),
    hh: pad(d.getHours()),
    mi: pad(d.getMinutes()),
    ss: pad(d.getSeconds()),
    offset: `UTC${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`,
    key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
  };
}

export function formatLocal(ms) {
  if (!ms) return "unknown";
  const p = dateParts(ms);
  return `${p.yyyy}-${p.mm}-${p.dd} ${p.hh}:${p.mi}`;
}

export function formatLocalWithOffset(ms) {
  if (!ms) return "unknown";
  const p = dateParts(ms);
  return `${p.yyyy}-${p.mm}-${p.dd} ${p.hh}:${p.mi} (${p.offset})`;
}

export function filenameStamp(ms) {
  const p = dateParts(ms);
  return `${p.yyyy}-${p.mm}-${p.dd}-${p.hh}${p.mi}`;
}

export function localDateKey(ms) {
  return dateParts(ms).key;
}

export function localIsoWeek(ms) {
  const d = new Date(Number(ms));
  const day = (d.getDay() + 6) % 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day + 3);
  const firstThursday = new Date(d.getFullYear(), 0, 4);
  const fday = (firstThursday.getDay() + 6) % 7;
  firstThursday.setHours(0, 0, 0, 0);
  firstThursday.setDate(firstThursday.getDate() - fday + 3);
  const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function localMonthKey(ms) {
  const p = dateParts(ms);
  return `${p.yyyy}-${p.mm}`;
}

export function parseDateBound(value, endOfDay = false) {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const d = endOfDay
      ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999)
      : new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
    return d.getTime();
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) fail(`invalid date: ${value}`);
  return parsed;
}

const SECRET_RULES = [
  [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, "[REDACTED_PRIVATE_KEY]"],
  [/\bxsmtpsib-[A-Za-z0-9_-]{12,}\b/g, "[REDACTED_KEY]"],
  [/\bxkeysib-[A-Za-z0-9_-]{12,}\b/g, "[REDACTED_KEY]"],
  [/\bsk_(?:live|test)_[A-Za-z0-9]{10,}\b/g, "[REDACTED_KEY]"],
  [/\b(?:pk|rk)_(?:live|test)_[0-9A-Za-z]{10,}\b/g, "[REDACTED_KEY]"],
  [/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g, "[REDACTED_TOKEN]"],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, "[REDACTED_TOKEN]"],
  [/\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}\b/g, "[REDACTED_KEY]"],
  [/\bAIza[0-9A-Za-z_-]{30,}\b/g, "[REDACTED_KEY]"],
  [/\bAKIA[0-9A-Z]{16}\b/g, "[REDACTED_KEY]"],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi, "Bearer [REDACTED]"],
  [
    /\b(api[_-]?key|secret|token|password|passwd|senha|chave|access[_-]?key)\s*[:=]\s*(?!\[REDACTED)(['"]?)([^\s'",;]{8,})\2/gi,
    (_, label) => `${label}=[REDACTED]`,
  ],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[EMAIL]"],
  [/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, "[CPF]"],
  [/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, "[CNPJ]"],
];

export function redactSecrets(input, roots = []) {
  let text = String(input ?? "");
  for (const root of roots) {
    if (!root) continue;
    const posix = toPosix(root).replace(/\/+$/, "");
    if (posix.length < 4) continue;
    text = text.split(root).join("[ROOT]");
    text = text.split(posix).join("[ROOT]");
  }
  for (const [pattern, replacement] of SECRET_RULES) {
    text = text.replace(pattern, replacement);
  }
  return text;
}

export function normalizeRoots(roots) {
  const out = [];
  for (const raw of roots) {
    if (!raw) continue;
    const posix = toPosix(raw).replace(/\/+$/, "");
    if (!out.includes(posix)) out.push(posix);
  }
  return out;
}

export function sanitizePath(raw, roots = []) {
  let p = String(raw ?? "").trim().replace(/^['"]|['"]$/g, "");
  if (!p) return null;
  p = toPosix(p).replace(/\/+/g, "/");
  if (p.length > 300) return null;
  const lower = p.toLowerCase();
  for (const root of normalizeRoots(roots)) {
    const r = root.toLowerCase();
    if (lower === r) return ".";
    if (lower.startsWith(r + "/")) return p.slice(root.length + 1);
  }
  if (/^[a-z]:\//i.test(p) || p.startsWith("/")) {
    return `external:${path.posix.basename(p)}`;
  }
  return p.replace(/^\.\//, "");
}

export function parseModelRef(value) {
  if (!value) return null;
  const [providerID, rest] = String(value).split("/");
  if (!providerID || !rest) return null;
  const [id, variant] = rest.split("#");
  return { providerID, id, ...(variant ? { variant } : {}) };
}

export function getFlagAliasHelp(flags) {
  return Object.keys(flags)
    .map((f) => `${f}${flags[f] === "bool" ? "" : ` <${flags[f] === "multi" ? "value...>" : "value"}>`}`)
    .join(" ");
}
