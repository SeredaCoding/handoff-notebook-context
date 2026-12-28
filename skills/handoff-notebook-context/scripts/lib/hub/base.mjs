// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: helpers, CSS, sanitizacao de caminhos e utilitarios client das paginas do hub
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples para leigos (v1.2.0) | Antes: textos e status tecnicos em portugues | Depois: helpers humanos em ingles, modo Simple/Advanced, chips, toast, acoes do servidor e acessibilidade

// Shared helpers, CSS and client-side utilities for the plain-English global hub pages.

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
.top-side { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.mode-toggle { white-space: nowrap; }
.nav-advanced { display: none !important; }
html[data-hub-mode="advanced"] .nav-advanced { display: inline-flex !important; }
html[data-hub-mode="simple"] body { font-size: 15.5px; }
html[data-hub-mode="simple"] .card, html[data-hub-mode="simple"] .section-card { padding: 18px; }
.btn { min-height: 38px; }
.btn.sm { min-height: 34px; padding: 5px 11px; font-size: 12.5px; }
.hub-toolbar { margin-bottom: 16px; }
.hub-toolbar .field.grow { flex: 1 1 240px; }
.hub-toolbar label { font-size: 12px; }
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
.badge.cat-aguardando, .badge.cat-parado { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.badge.cat-pergunta { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.cat-sem-retomada { color: var(--muted); border-color: var(--line); background: var(--panel-2); }
.badge.type-topic { color: var(--accent-strong); border-color: #bcdcd6; background: var(--accent-soft); }
.badge.type-file { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.type-skill { color: var(--violet); border-color: #d9c8fb; background: var(--violet-soft); }
.badge.type-workspace { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.status-inline { display: inline-flex; align-items: center; gap: 6px; }
.status-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex: 0 0 auto; }
.status-dot.status-active { background: var(--green); }
.status-dot.status-paused { background: var(--amber); }
.status-dot.status-archived { background: var(--muted); }
.hub-section-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 28px 0 10px; }
.hub-section-head h2 { margin: 0; }
.hub-section-head .small { color: var(--muted); }
.hub-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); }
.project-card { display: flex; flex-direction: column; gap: 8px; }
.project-card .card-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.project-card .card-head h3 { margin: 0; font-size: 16px; }
.project-card .card-head h3 a { color: var(--ink); }
.project-card .last-handoff { background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px; padding: 9px 10px; font-size: 13px; }
.project-card .last-handoff .lh-title { font-weight: 600; margin-top: 2px; }
.project-card .actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: auto; padding-top: 4px; }
.kv-grid { display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)); }
.kv { background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; }
.kv .n { font-size: 18px; font-weight: 700; line-height: 1.15; font-variant-numeric: tabular-nums; }
.kv .l { font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .05em; font-weight: 600; margin-top: 2px; }
.two-col { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 900px) { .two-col { grid-template-columns: 1fr; } }
.hero-summary .resume { background: var(--panel-2); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 10px 0 4px; }
.hero-summary .resume .r-label { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 600; }
.hero-summary .resume .r-text { font-size: 17px; font-weight: 650; margin: 4px 0; line-height: 1.35; }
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
.event-card .meta h3 { margin: 0; font-size: 15px; }
.event-card .meta h3 a { color: var(--ink); }
.event-card p { margin: 4px 0; }
.event-card .excerpt { color: var(--ink-soft); font-size: 13.5px; }
.result-item { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 15px; margin: 8px 0; box-shadow: var(--shadow); }
.result-item .meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 3px; }
.result-item h3 { margin: 0; font-size: 15px; }
.result-item h3 a { color: var(--ink); }
.result-item p { margin: 3px 0 0; color: var(--ink-soft); font-size: 13.5px; }
.legend-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; color: var(--muted); font-size: 12px; margin: 6px 0 2px; }
.legend-row i { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 4px; }
.graph-shell { padding: 10px; }
.graph-shell svg { width: 100%; height: auto; display: block; }
.graph-shell .node-dim { opacity: .18; }
.graph-shell .edge-dim { opacity: .08; }
.graph-shell .node-label { font-size: 11px; fill: var(--ink-soft); pointer-events: none; }
.edge-row-dim { opacity: .35; }
.period-view[hidden] { display: none; }
.digest-list { margin: 4px 0 0 18px; padding: 0; }
.digest-list li { margin: 4px 0; }
.table-sub { color: var(--muted); font-size: 11.5px; }
.claim-card { background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--line-strong); border-radius: 12px; padding: 12px 15px; margin: 10px 0; box-shadow: var(--shadow); }
.claim-card.open { border-left-color: var(--green); }
.claim-card.expired { border-left-color: var(--amber); }
.claim-card.done { border-left-color: var(--line-strong); opacity: .82; }
.claim-card .meta { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 4px; }
.claim-card .meta h3 { margin: 0; font-size: 15px; }
.claim-card .conflict-note { background: var(--red-soft); border: 1px solid #f0c4bf; color: var(--red); border-radius: 8px; padding: 6px 9px; margin: 6px 0; font-size: 13px; }
.conflict-card { background: var(--panel); border: 1px solid #f0c4bf; border-left: 4px solid var(--red); border-radius: 12px; padding: 12px 15px; margin: 10px 0; }
.health-issues { margin: 4px 0 0 0; padding: 0; list-style: none; }
.health-issues li { margin: 3px 0; display: flex; gap: 6px; align-items: flex-start; flex-wrap: wrap; }
.health-store { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; margin: 10px 0; box-shadow: var(--shadow); }
.health-store .meta { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 4px; }
.health-store .meta h3 { margin: 0; font-size: 15px; }
.health-store .meta h3 a { color: var(--ink); }
.bar-stack { display: inline-flex; gap: 2px; height: 10px; vertical-align: middle; }
.bar-stack span { display: block; height: 100%; border-radius: 2px; }
.cmd { font-family: var(--mono); font-size: 11.5px; }
.filter-chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: -6px 0 14px; min-height: 0; }
.filter-chip { cursor: pointer; border: 1px solid var(--line-strong); background: var(--panel); border-radius: 999px; padding: 4px 10px; font-size: 12px; color: var(--ink-soft); }
.filter-chip:hover { border-color: var(--accent); color: var(--accent-strong); }
.filter-chip .x { color: var(--muted); margin-left: 4px; }
.hub-toast { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 80; background: #1b2429; color: #fff; padding: 11px 16px; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,.22); max-width: min(620px, 92vw); font-size: 13.5px; line-height: 1.4; }
.hub-toast.error { background: #8f1d14; }
.hub-toast.success { background: #0b5a54; }
.welcome-panel { background: var(--panel); border: 1px solid var(--accent); border-left: 5px solid var(--accent); border-radius: var(--radius); box-shadow: var(--shadow); padding: 16px 18px; margin-bottom: 18px; }
.welcome-panel h2 { margin: 0 0 4px; }
.welcome-panel .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.callout { background: var(--accent-soft); border: 1px solid #bcdcd6; border-radius: 10px; padding: 10px 12px; color: var(--ink-soft); font-size: 13.5px; }
.callout.plain { background: var(--panel-2); border-color: var(--line); }
.server-note { font-size: 12px; color: var(--muted); margin-top: 6px; }
.help-tip { display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; border-radius: 50%; border: 1px solid var(--line-strong); background: var(--panel-2); color: var(--muted); font-size: 11px; cursor: help; vertical-align: middle; margin-left: 3px; }
.plain-list { margin: 6px 0 0 18px; padding: 0; }
.plain-list li { margin: 5px 0; }
.action-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
details.tech-details { margin-top: 10px; }
details.tech-details > summary { cursor: pointer; color: var(--accent-strong); font-size: 12.5px; font-weight: 600; }
details.tech-details > div { margin-top: 8px; }
.issue-line { display: flex; gap: 6px; flex-wrap: wrap; align-items: flex-start; }
.recommend-card { border-left: 4px solid var(--accent); }
.empty-state { line-height: 1.5; }
@media (max-width: 720px) {
  .shell { padding: 0 12px; }
  .hub-grid { grid-template-columns: 1fr; }
  .event-card.child { margin-left: 4px; }
  .hero-summary .resume .r-text { font-size: 16px; }
  .toolbar .field { min-width: 140px; flex: 1 1 140px; }
}
@media print {
  header.top, footer.foot, .toolbar, .filter-chips, .load-more, .mode-toggle, .actions, .briefing-actions { display: none !important; }
  body { font-size: 11pt; }
  .hub-grid { display: block; }
  .project-card, .card, .event-card, .thread-card, .result-item { box-shadow: none; break-inside: avoid; margin-bottom: 10px; }
  .welcome-panel, .server-note, .hub-toast { display: none !important; }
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
  if (!ms) return "never";
  const d = new Date(Number(ms));
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function timeAgo(ms) {
  if (!ms) return "never";
  const diff = Math.max(0, Date.now() - Number(ms));
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return min + " minute" + (min === 1 ? "" : "s") + " ago";
  const hr = Math.floor(min / 60);
  if (hr < 24) return hr + " hour" + (hr === 1 ? "" : "s") + " ago";
  const days = Math.floor(hr / 24);
  if (days < 7) return days + " day" + (days === 1 ? "" : "s") + " ago";
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return weeks + " week" + (weeks === 1 ? "" : "s") + " ago";
  const months = Math.floor(days / 30);
  if (months < 12) return months + " month" + (months === 1 ? "" : "s") + " ago";
  const years = Math.floor(days / 365);
  return years + " year" + (years === 1 ? "" : "s") + " ago";
}
function debounce(fn, ms) {
  let t = null;
  return function () { const args = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(null, args), ms); };
}
function getToast() {
  let el = document.getElementById("hubToast");
  if (!el) { el = document.createElement("div"); el.id = "hubToast"; el.className = "hub-toast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); el.hidden = true; document.body.appendChild(el); }
  return el;
}
function showToast(message, kind, ms) {
  const el = getToast();
  el.textContent = message;
  el.className = "hub-toast" + (kind ? " " + kind : "");
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.hidden = true; }, ms || 4200);
}
function copyWithButton(btn, text) {
  const old = btn.dataset.label || btn.textContent;
  btn.dataset.label = old;
  const done = (ok) => {
    btn.textContent = ok ? "Copied" : "Copy failed";
    if (ok) showToast("Copied to clipboard.", "success", 1800);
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
function renderFilterChips(container, entries) {
  if (!container) return;
  container.innerHTML = "";
  const active = entries.filter((e) => e && e.value);
  for (const e of active) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "filter-chip";
    btn.title = "Remove this filter";
    btn.innerHTML = escHtml(e.label) + ": " + escHtml(e.text) + ' <span class="x" aria-hidden="true">×</span>';
    btn.addEventListener("click", () => { e.clear(); });
    container.appendChild(btn);
  }
}
function canUseServerActions() { return location.protocol === "http:" || location.protocol === "https:"; }
function runHubAction(action, payload, button) {
  if (!canUseServerActions()) {
    showToast("One-click actions need the local hub. Start it with: node hub.mjs serve", "", 5200);
    return Promise.resolve(false);
  }
  if (action === "archive" || action === "reactivate") {
    const q = action === "archive" ? "Archive this project? This only hides it from the main list. No files will be deleted." : "Reactivate this project and show it as active again?";
    if (!confirm(q)) return Promise.resolve(false);
  }
  const oldText = button ? button.textContent : "";
  if (button) { button.disabled = true; button.textContent = action === "update" ? "Updating..." : "Working..."; }
  const endpoint = action === "update" ? "/api/update" : "/api/archive";
  const body = action === "update" ? (payload || {}) : { key: payload.key, archived: action === "archive" };
  return fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
    .then(({ ok, data }) => {
      if (!ok) throw new Error((data && data.error) || "Action failed");
      showToast(action === "update" ? "Everything is up to date." : action === "archive" ? "Project archived." : "Project reactivated.", "success", 2600);
      setTimeout(() => location.reload(), 700);
      return true;
    })
    .catch((error) => {
      if (button) { button.disabled = false; button.textContent = oldText; }
      showToast("Could not complete the action: " + (error && error.message ? error.message : error), "error", 5200);
      return false;
    });
}
document.addEventListener("click", (ev) => {
  const copyBtn = ev.target.closest ? ev.target.closest("[data-copy]") : null;
  if (copyBtn) { ev.preventDefault(); copyWithButton(copyBtn, copyBtn.dataset.copy || ""); return; }
  const printBtn = ev.target.closest ? ev.target.closest("[data-print]") : null;
  if (printBtn) { ev.preventDefault(); window.print(); return; }
  const actionBtn = ev.target.closest ? ev.target.closest("[data-action]") : null;
  if (actionBtn) {
    ev.preventDefault();
    const action = actionBtn.dataset.action;
    const payload = action === "update" ? {} : { key: actionBtn.dataset.key || "" };
    runHubAction(action, payload, actionBtn);
  }
});
(function initHubCommon() {
  const modeBtn = document.getElementById("hubModeToggle");
  function currentMode() { return document.documentElement.dataset.hubMode === "advanced" ? "advanced" : "simple"; }
  function syncModeButton() {
    if (!modeBtn) return;
    const advanced = currentMode() === "advanced";
    modeBtn.textContent = advanced ? "Simple view" : "Advanced view";
    modeBtn.setAttribute("aria-pressed", advanced ? "true" : "false");
    modeBtn.title = advanced ? "Switch to the simpler view" : "Show more tools and details";
  }
  if (modeBtn) {
    syncModeButton();
    modeBtn.addEventListener("click", () => {
      const next = currentMode() === "advanced" ? "simple" : "advanced";
      document.documentElement.dataset.hubMode = next;
      try { localStorage.setItem("hubMode", next); } catch (e) {}
      setParam("mode", next === "advanced" ? "advanced" : "");
      syncModeButton();
    });
  }
  for (const el of document.querySelectorAll(".updated-at[data-ts]")) {
    const ts = Number(el.dataset.ts);
    if (ts) el.textContent = timeAgo(ts);
  }
  const welcome = document.getElementById("welcomePanel");
  if (welcome) {
    let seen = false;
    try { seen = localStorage.getItem("hubWelcomeSeen") === "1"; } catch (e) {}
    welcome.hidden = seen;
    const dismiss = document.getElementById("welcomeDismiss");
    if (dismiss) dismiss.addEventListener("click", () => {
      try { localStorage.setItem("hubWelcomeSeen", "1"); } catch (e) {}
      welcome.hidden = true;
    });
  }
  const serverNotes = document.querySelectorAll(".server-note");
  if (canUseServerActions()) serverNotes.forEach((n) => { n.hidden = true; });
})();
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

export function ago(ms, now = Date.now()) {
  if (!ms) return "no activity yet";
  const diff = Math.max(0, now - ms);
  const days = Math.floor(diff / DAY_MS);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}

export function timeTag(ms, now = Date.now()) {
  if (!ms) return '<span class="muted">never</span>';
  const iso = new Date(Number(ms)).toISOString();
  return `<time datetime="${esc(iso)}" title="${esc(fmt(ms))}">${esc(ago(ms, now))}</time>`;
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

export function humanizeKey(key) {
  const base = String(key || "").replace(/-[0-9a-f]{8}$/i, "").replace(/[-_]+/g, " ").trim();
  if (!base) return String(key || "Project");
  return base
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function nameFor(gl, key) {
  const name = gl && gl.projectNames ? gl.projectNames[key] : "";
  return name || humanizeKey(key);
}

export function statusLabel(status) {
  return status === "active" ? "Active" : status === "paused" ? "No recent activity" : status === "archived" ? "Archived" : String(status || "");
}

export function humanStatus(project, now = Date.now()) {
  if (!project) return statusLabel(project && project.status);
  if (project.status === "archived") return "Archived";
  if (project.status === "active") return "Active";
  const last = Number(project.lastActivityAt) || 0;
  if (!last) return "No activity yet";
  const days = Math.floor(Math.max(0, now - last) / DAY_MS);
  if (days < 14) return `No activity for ${days} day${days === 1 ? "" : "s"}`;
  if (days < 60) {
    const weeks = Math.floor(days / 7);
    return `No activity for ${weeks} week${weeks === 1 ? "" : "s"}`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return `No activity for ${months} month${months === 1 ? "" : "s"}`;
  }
  const years = Math.floor(days / 365);
  return `No activity for ${years} year${years === 1 ? "" : "s"}`;
}

export function statusBadge(status, project = null, now = Date.now()) {
  const text = project ? humanStatus(project, now) : statusLabel(status);
  return `<span class="badge status-${esc(status)}"><span class="status-dot status-${esc(status)}" aria-hidden="true"></span>${esc(text)}</span>`;
}

export function taskStatusBadge(status) {
  const raw = String(status || "").trim();
  if (!raw || raw === "unknown") return "";
  if (raw === "done") return badge("Done", "status-done");
  if (raw === "in progress") return badge("In progress", "status-progress");
  if (raw === "blocked") return badge("Blocked", "status-blocked");
  return badge(raw, "neutral");
}

export function kindLabel(kind) {
  return kind === "manual" ? "Handoff note" : "Session summary";
}

export function kindBadge(kind) {
  return badge(kind === "manual" ? "Handoff note" : "Session summary", `kind-${kind === "manual" ? "manual" : "retro"}`);
}

export function categoryLabel(category) {
  if (category === "retomar") return "Ready to pick up";
  if (category === "parado") return "Waiting";
  if (category === "sem-retomada") return "No follow-up yet";
  if (category === "aguardando") return "Waiting";
  if (category === "pergunta") return "Question";
  return String(category || "Open topic");
}

export function typeLabel(type) {
  return type === "file" ? "File" : type === "theme" ? "Topic" : type === "skill" ? "Skill" : type === "workspace" ? "Folder" : String(type || "Item");
}

export function typeClass(type) {
  return type === "file" ? "type-file" : type === "skill" ? "type-skill" : type === "workspace" ? "type-workspace" : "type-topic";
}

export function levelBadge(level) {
  const label = level === "error" ? "Error" : level === "warn" ? "Needs attention" : level === "ok" ? "Looks good" : "Note";
  return badge(label, `level-${level}`);
}

export function projectLink(glOrKey, keyOrExtra = "", extra = "") {
  // Backwards compatible with projectLink(key, extra) and new projectLink(gl, key, extra)
  let gl = null, key = glOrKey, suffix = keyOrExtra;
  if (glOrKey && typeof glOrKey === "object") { gl = glOrKey; key = keyOrExtra; suffix = extra || ""; }
  return `<a class="badge" href="../${encodeURIComponent(key)}/views/index.html" title="Open project notebook">${esc(gl ? nameFor(gl, key) : humanizeKey(key))}</a>${suffix}`;
}

export function projectFilterLink(gl, key) {
  return `<a href="index.html?project=${encodeURIComponent(key)}">${esc(nameFor(gl, key))}</a>`;
}

export function themeChips(themes, limit = 8) {
  const list = (themes || []).slice(0, limit);
  if (!list.length) return "";
  return `<div class="chips">${list
    .map((t) => `<a class="chip" href="index.html?tag=${encodeURIComponent(t)}" title="Show projects with this topic">${esc(t)}</a>`)
    .join("")}</div>`;
}

export function hubPage({ page, title, subtitle, body, script = "", extraCss = "", now = Date.now() }) {
  const headScript = `(function(){try{var p=new URLSearchParams(location.search).get('mode');var m=p||localStorage.getItem('hubMode')||'simple';if(p&&p!=='simple'&&p!=='advanced')m='simple';if(p)localStorage.setItem('hubMode',m);document.documentElement.dataset.hubMode=m;}catch(e){document.documentElement.dataset.hubMode='simple';}})();`;
  const headerExtra = `<button type="button" class="btn sm mode-toggle" id="hubModeToggle" aria-pressed="false">Advanced view</button>`;
  return htmlPage({
    title,
    subtitle,
    project: "Local handoff hub",
    active: page,
    body,
    script: `${CLIENT_COMMON}\n${script}`,
    extraCss: `${HUB_CSS}\n${extraCss}`,
    navItems: HUB_NAV_ITEMS,
    navLabel: "Main navigation",
    footerLeft: `Everything stays on this computer. Nothing is uploaded. <span class="updated-wrap">Updated <span class="updated-at" data-ts="${now}">just now</span>.</span>`,
    footerRight: "Plain-English local pages · Works offline",
    lang: "en",
    headScript,
    headerExtra,
  });
}

export function nowStamp(now) {
  return `<span class="small muted">Updated <span class="updated-at" data-ts="${now}">just now</span></span>`;
}

export function serverNote() {
  return `<p class="server-note small muted">Tip: one-click actions work when you open this hub with <span class="mono">node hub.mjs serve</span>.</p>`;
}

export function helpTip(text) {
  return `<span class="help-tip" title="${esc(text)}" aria-label="${esc(text)}">?</span>`;
}

export { localDateKey, localIsoWeek, localMonthKey };
