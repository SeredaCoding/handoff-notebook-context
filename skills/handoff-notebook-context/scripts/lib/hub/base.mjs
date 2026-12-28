// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: helpers, CSS, sanitizacao de caminhos e utilitarios client das paginas do hub

// Shared helpers, CSS and client-side utilities for the global hub pages.

import {
  escapeHtml,
  formatLocal,
  localDateKey,
  localIsoWeek,
  localMonthKey,
  scrubAbsolutePaths,
} from "../common.mjs";
import { htmlPage, HUB_NAV_ITEMS } from "../html.mjs";

export const DAY_MS = 86400000;
export const STATUS_COLORS = { active: "#0f766e", paused: "#b45309", archived: "#64748b" };
export const PALETTE = ["#0f766e", "#2563eb", "#7c3aed", "#b45309", "#be185d", "#4d7c0f", "#64748b"];

const HUB_CSS = `
.hub-toolbar { margin-bottom: 16px; }
.hub-toolbar .field.grow { flex: 1 1 240px; }
.badge.status-active { color: var(--green); border-color: #bfe0cd; background: var(--green-soft); }
.badge.status-paused { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.badge.status-archived { color: var(--muted); border-color: var(--line-strong); background: var(--bg-soft); }
.badge.kind-manual { color: var(--violet); border-color: #d9c8fb; background: var(--violet-soft); }
.badge.kind-retro { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.level-error { color: var(--red); border-color: #f0c4bf; background: var(--red-soft); }
.badge.level-warn { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.badge.level-info { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.level-ok { color: var(--green); border-color: #bfe0cd; background: var(--green-soft); }
.badge.cat-retomar { color: var(--red); border-color: #f0c4bf; background: var(--red-soft); }
.badge.cat-aguardando { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.badge.cat-pergunta { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.cat-sem-retomada { color: var(--muted); border-color: var(--line); background: var(--panel-2); }
.badge.type-theme { color: var(--accent-strong); border-color: #bcdcd6; background: var(--accent-soft); }
.badge.type-file { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.type-skill { color: var(--violet); border-color: #d9c8fb; background: var(--violet-soft); }
.badge.type-workspace { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.hub-section-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 28px 0 10px; }
.hub-section-head h2 { margin: 0; }
.hub-section-head .small { color: var(--muted); }
.hub-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); }
.project-card { display: flex; flex-direction: column; gap: 8px; }
.project-card .card-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.project-card .card-head h3 { margin: 0; font-size: 15px; }
.project-card .card-head h3 a { color: var(--ink); }
.project-card .last-handoff { background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px; padding: 9px 10px; font-size: 12.5px; }
.project-card .last-handoff .lh-title { font-weight: 600; margin-top: 2px; }
.project-card .actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: auto; padding-top: 4px; }
.kv-grid { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
.kv { background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; }
.kv .n { font-size: 18px; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; }
.kv .l { font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; font-weight: 600; margin-top: 2px; }
.two-col { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 900px) { .two-col { grid-template-columns: 1fr; } }
.hero-summary .resume { background: var(--panel-2); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 10px 0 4px; }
.hero-summary .resume .r-label { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 600; }
.hero-summary .resume .r-text { font-size: 15px; font-weight: 650; margin: 3px 0; }
.hero-summary ul { margin: 4px 0 0 18px; padding: 0; }
.hero-summary li { margin: 3px 0; }
.attention-item .body { flex: 1; min-width: 0; }
.attention-item .row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 2px 0; }
.attention-item .briefing-actions { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 5px; }
.copy-btn { cursor: pointer; }
.event-card { background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--line-strong); border-radius: 12px; padding: 12px 15px; margin: 10px 0; box-shadow: var(--shadow); }
.event-card.manual { border-left-color: var(--violet); }
.event-card.session-root { border-left-color: var(--accent); }
.event-card.child { margin-left: 18px; background: var(--panel-2); box-shadow: none; }
.event-card .meta { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 4px; }
.event-card .meta h3 { margin: 0; font-size: 14.5px; }
.event-card .meta h3 a { color: var(--ink); }
.event-card p { margin: 4px 0; }
.event-card .excerpt { color: var(--ink-soft); font-size: 13px; }
.result-item { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 11px 14px; margin: 8px 0; box-shadow: var(--shadow); }
.result-item .meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 3px; }
.result-item h3 { margin: 0; font-size: 14px; }
.result-item h3 a { color: var(--ink); }
.result-item p { margin: 3px 0 0; color: var(--ink-soft); font-size: 13px; }
.legend-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; color: var(--muted); font-size: 12px; margin: 6px 0 2px; }
.legend-row i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; }
.graph-shell { padding: 10px; }
.graph-shell svg { width: 100%; height: auto; display: block; }
.graph-shell .node-dim { opacity: .18; }
.graph-shell .edge-dim { opacity: .08; }
.graph-shell .node-label { font-size: 11px; fill: var(--ink-soft); pointer-events: none; }
.edge-row-dim { opacity: .35; }
digest-period, .period-view[hidden] { display: none; }
.digest-list { margin: 4px 0 0 18px; padding: 0; }
.digest-list li { margin: 4px 0; }
.table-sub { color: var(--muted); font-size: 11.5px; }
.claim-card { background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--line-strong); border-radius: 12px; padding: 12px 15px; margin: 10px 0; box-shadow: var(--shadow); }
.claim-card.open { border-left-color: var(--green); }
.claim-card.expired { border-left-color: var(--amber); }
.claim-card.done { border-left-color: var(--line-strong); opacity: .82; }
.claim-card .meta { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 4px; }
.claim-card .meta h3 { margin: 0; font-size: 14.5px; }
.claim-card .conflict-note { background: var(--red-soft); border: 1px solid #f0c4bf; color: var(--red); border-radius: 8px; padding: 6px 9px; margin: 6px 0; font-size: 12.5px; }
.conflict-card { background: var(--panel); border: 1px solid #f0c4bf; border-left: 4px solid var(--red); border-radius: 12px; padding: 12px 15px; margin: 10px 0; }
.health-issues { margin: 4px 0 0 0; padding: 0; list-style: none; }
.health-issues li { margin: 3px 0; display: flex; gap: 6px; align-items: flex-start; flex-wrap: wrap; }
.health-store { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 10px 0; box-shadow: var(--shadow); }
.health-store .meta { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 4px; }
.health-store .meta h3 { margin: 0; font-size: 14.5px; }
.health-store .meta h3 a { color: var(--ink); }
.bar-stack { display: inline-flex; gap: 2px; height: 10px; vertical-align: middle; }
.bar-stack span { display: block; height: 100%; border-radius: 2px; }
.cmd { font-family: var(--mono); font-size: 11.5px; }
dialog, .dialog-unused { display: none; }
@media (max-width: 640px) {
  .event-card.child { margin-left: 6px; }
  .hub-grid { grid-template-columns: 1fr; }
}
`;

export const CLIENT_COMMON = `
function qs(name) { return new URLSearchParams(location.search).get(name) || ""; }
function setParam(name, value) {
  const u = new URL(location.href);
  if (value === null || value === undefined || value === "") u.searchParams.delete(name);
  else u.searchParams.set(name, value);
  history.replaceState(null, "", u.toString());
}
function escHtml(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function norm(s) {
  return String(s == null ? "" : s).normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
}
function fmtDate(ms) {
  if (!ms) return "unknown";
  const d = new Date(Number(ms));
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function debounce(fn, ms) {
  let t = null;
  return function () { const args = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(null, args), ms); };
}
function copyWithButton(btn, text) {
  const done = (ok) => {
    const old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.textContent = ok ? "Copiado" : "Falhou";
    setTimeout(() => { btn.textContent = old; }, 1400);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true)).catch(() => fallbackCopy(text, done));
  } else fallbackCopy(text, done);
}
function fallbackCopy(text, done) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    done(ok);
  } catch (e) { done(false); }
}
document.addEventListener("click", (ev) => {
  const btn = ev.target.closest ? ev.target.closest("[data-copy]") : null;
  if (!btn) return;
  ev.preventDefault();
  copyWithButton(btn, btn.dataset.copy || "");
});
`;

export function esc(value) {
  return escapeHtml(scrubAbsolutePaths(value == null ? "" : value));
}

export function fmt(ms) {
  return formatLocal(ms);
}

export function formatBytes(n) {
  const value = Number(n) || 0;
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  if (value >= 1024) return `${Math.round(value / 1024)} KB`;
  return `${value} B`;
}

export function ago(ms, now) {
  if (!ms) return "sem data";
  const days = Math.floor(Math.max(0, now - ms) / DAY_MS);
  if (days <= 0) return "hoje";
  if (days === 1) return "há 1 dia";
  return `há ${days} dias`;
}

export function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function badge(text, cls = "") {
  return `<span class="badge${cls ? ` ${cls}` : ""}">${esc(text)}</span>`;
}

export function statusLabel(status) {
  return status === "active" ? "Ativo" : status === "paused" ? "Parado" : status === "archived" ? "Arquivado" : String(status || "");
}

export function statusBadge(status) {
  return badge(statusLabel(status), `status-${status}`);
}

export function taskStatusBadge(status) {
  const raw = String(status || "").trim();
  if (!raw || raw === "unknown") return "";
  if (raw === "done") return badge("Concluído", "status-done");
  if (raw === "in progress") return badge("Em andamento", "status-progress");
  if (raw === "blocked") return badge("Bloqueado", "status-blocked");
  return badge(raw, "neutral");
}

export function kindLabel(kind) {
  return kind === "manual" ? "Manual" : "Retro";
}

export function kindBadge(kind) {
  return badge(kind === "manual" ? "Handoff manual" : "Retrospectiva", `kind-${kind === "manual" ? "manual" : "retro"}`);
}

export function levelBadge(level) {
  const label = level === "error" ? "erro" : level === "warn" ? "alerta" : level === "ok" ? "ok" : "info";
  return badge(label, `level-${level}`);
}

export function projectLink(key, extra = "") {
  return `<a class="badge" href="../${encodeURIComponent(key)}/views/index.html" title="Abrir notebook do projeto">${esc(key)}</a>${extra}`;
}

export function projectFilterLink(key, label, paramName = "project") {
  const base = label == null ? key : label;
  return `<a href="?${encodeURIComponent(paramName)}=${encodeURIComponent(key)}">${esc(base)}</a>`;
}

export function themeChips(themes, limit = 8) {
  const list = (themes || []).slice(0, limit);
  if (!list.length) return "";
  return `<div class="chips">${list
    .map((t) => `<a class="chip" href="index.html?tag=${encodeURIComponent(t)}" title="Filtrar projetos pelo tema">${esc(t)}</a>`)
    .join("")}</div>`;
}

export function hubPage({ page, title, subtitle, body, script = "", extraCss = "", now = Date.now() }) {
  return htmlPage({
    title,
    subtitle,
    project: "Hub global",
    active: page,
    body,
    script: `${CLIENT_COMMON}\n${script}`,
    extraCss: `${HUB_CSS}\n${extraCss}`,
    navItems: HUB_NAV_ITEMS,
    navLabel: "Navegação do hub global",
    footerLeft: `Hub global gerado por <span class="mono">hub.mjs</span> a partir de <span class="mono">global-ledger.json</span> — nenhum dado foi enviado. Atualizado em <span class="mono">${esc(fmt(now))}</span>.`,
    footerRight: "Tema claro · HTML autocontido",
  });
}

export function nowStamp(now) {
  return `<span class="small muted">Gerado em <span class="mono">${esc(fmt(now))}</span></span>`;
}

export { localDateKey, localIsoWeek, localMonthKey };
