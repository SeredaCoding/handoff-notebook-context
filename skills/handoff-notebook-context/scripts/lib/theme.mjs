// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 17:55 | Tipo: melhoria | Motivo: Icones Inbox/Settings, densidade compacta aplicada do config e CSS correspondente (v0.3.5) | Antes: sem esses icones/densidade | Depois: wbIcon inbox/settings, data-density=compact no shell e estilos compactos
// @hist 29-12-2026 14:30 criação — Motivo: Fonte unica de tokens, shell workbench e JS do tema para hub e views por projeto (v0.3.0) (Antes: BASE_CSS antigo (teal) nas views por projeto e HUB_CSS sobrescrevendo tokens no hub → Depois: tema compartilhado, shell workbench em todas as paginas e override final sem conflito) · 29-12-2026 16:15 melhoria — Motivo: Marca C3 monocromatica no rail e favicon inline no head (v0.3.1) (Antes: quadrado azul com camadas e subtitulo workbench, sem favicon → Depois: setas opostas + ponto central, wordmark Handoff e favicon SVG data URI)

// Shared design system for every generated view (global hub + per-project notebook).
// Single source of truth for tokens, workbench shell, final overrides and shell JS.

export const THEME_TOKENS = `
:root {
  color-scheme: light;
  --ink: #141b21; --ink-soft: #394750; --muted: #66757f;
  --bg: #edf1f2; --bg-soft: #e9eff1; --panel: #fdfefe; --panel-2: #f4f7f8;
  --line: #d5dde0; --line-strong: #b8c5cb;
  --accent: #1f4fd8; --accent-strong: #173fa8; --accent-soft: #e4eafc; --accent-line: #b9c8f5;
  --blue: #1f4fd8; --blue-soft: #e4eafc;
  --violet: #6a3fc7; --violet-soft: #eee8fb;
  --amber: #9a5b06; --amber-soft: #fbf0dd;
  --red: #b9372d; --red-soft: #f9e5e2;
  --green: #147a4b; --green-soft: #e2f3ea;
  --radius: 8px; --radius-sm: 6px;
  --shadow: 0 1px 2px rgba(9,18,24,.04);
  --font: "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif;
  --mono: "Cascadia Mono", "Cascadia Code", Consolas, "SFMono-Regular", monospace;
  --hub-display: "Bahnschrift", "Aptos Display", "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif;
  --rail: #12191f; --rail-2: #1b252d; --rail-ink: #e9eff2; --rail-muted: #93a3ad;
  --shadow-pop: 0 18px 48px -24px rgba(9,18,24,.45);
}
html[data-theme="dark"] {
  color-scheme: dark;
  --ink: #e9eff2; --ink-soft: #b9c6cc; --muted: #8d9da6;
  --bg: #0f151a; --bg-soft: #22303a; --panel: #151d23; --panel-2: #1b252d;
  --line: #28343d; --line-strong: #3b4a55;
  --accent: #3e66d4; --accent-strong: #9ab3ff; --accent-soft: #1b2947; --accent-line: #2c4170;
  --blue: #3e66d4; --blue-soft: #1b2947;
  --violet: #b095f0; --violet-soft: #2b2144;
  --amber: #e0a85a; --amber-soft: #34270f;
  --red: #ef8a80; --red-soft: #3a1c1a;
  --green: #52c08c; --green-soft: #143326;
  --rail: #0a1015; --rail-2: #131d24; --rail-muted: #8394a0;
  --shadow-pop: 0 20px 54px -20px rgba(0,0,0,.7);
}
`;

export const WORKBENCH_CSS = `
body.wb-body {
  background-color: var(--bg);
  background-image: radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--ink) 9%, transparent) 1px, transparent 0);
  background-size: 22px 22px;
  font: 13.5px/1.5 var(--font);
  color: var(--ink);
}
.wb-app { min-height: 100vh; }
.wb-rail { position: fixed; inset: 0 auto 0 0; width: 226px; z-index: 40; display: flex; flex-direction: column; background: var(--rail); color: var(--rail-ink); border-right: 1px solid rgba(255,255,255,.06); overflow-y: auto; }
.wb-rail-top { padding: 16px 14px 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.wb-brand { display: flex; align-items: center; gap: 10px; color: var(--rail-ink); text-decoration: none; }
.wb-brand:hover { text-decoration: none; }
.wb-brand-mark { width: 30px; height: 30px; border-radius: 0; background: transparent; display: grid; place-items: center; flex: 0 0 auto; color: var(--rail-ink); }
.wb-brand-mark svg { width: 26px; height: 26px; }
.wb-brand-name { font-family: var(--hub-display); font-size: 17px; font-weight: 600; line-height: 1.1; letter-spacing: .02em; }
.wb-rail-close { display: none; align-items: center; justify-content: center; background: transparent; border: 0; color: var(--rail-muted); padding: 6px; border-radius: 4px; font-size: 18px; line-height: 1; cursor: pointer; }
.wb-rail-close:hover { color: var(--rail-ink); background: rgba(255,255,255,.08); }
.wb-rail-nav { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; }
.wb-rail-link { display: flex; align-items: center; gap: 10px; min-height: 34px; padding: 0 9px; border-radius: 5px; color: var(--rail-muted); font-size: 13px; font-weight: 500; text-decoration: none; position: relative; }
.wb-rail-link svg { width: 16px; height: 16px; flex: 0 0 auto; }
.wb-rail-link:hover { color: var(--rail-ink); background: rgba(255,255,255,.06); text-decoration: none; }
.wb-rail-link.active, .wb-rail-link[aria-current="page"] { color: var(--rail-ink); background: rgba(255,255,255,.1); font-weight: 600; }
.wb-rail-link.active::before, .wb-rail-link[aria-current="page"]::before { content: ""; position: absolute; left: -10px; top: 7px; bottom: 7px; width: 3px; border-radius: 0 3px 3px 0; background: var(--accent); }
.wb-rail-count { margin-left: auto; min-width: 19px; height: 19px; padding: 0 5px; display: inline-grid; place-items: center; border-radius: 4px; font: 11px/1 var(--mono); background: rgba(255,255,255,.09); color: var(--rail-muted); }
.wb-rail-link.active .wb-rail-count, .wb-rail-link[aria-current="page"] .wb-rail-count { background: var(--accent); color: #fff; }
.wb-rail-count.alert { background: var(--red); color: #fff; }
.wb-rail-section { padding: 14px 10px 6px; border-top: 1px solid rgba(255,255,255,.07); margin-top: 8px; }
.wb-rail-section-title { display: flex; align-items: center; justify-content: space-between; padding: 0 9px 6px; font-size: 11px; font-weight: 600; color: var(--rail-muted); letter-spacing: .02em; }
.wb-rail-projects { display: flex; flex-direction: column; gap: 1px; }
.wb-rail-project { display: flex; align-items: center; gap: 8px; min-height: 31px; padding: 0 9px; border-radius: 5px; color: var(--rail-muted); font-size: 12.5px; text-decoration: none; }
.wb-rail-project:hover { color: var(--rail-ink); background: rgba(255,255,255,.06); text-decoration: none; }
.wb-rail-project.is-current { color: var(--rail-ink); background: rgba(255,255,255,.07); }
.wb-project-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto; background: var(--green); }
.wb-project-dot.paused { background: var(--amber); opacity: .75; }
.wb-project-dot.archived { background: var(--rail-muted); opacity: .55; }
.wb-rail-project-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.wb-rail-project .wb-rail-count { min-width: 18px; height: 17px; font-size: 10px; }
.wb-rail-more { display: block; padding: 5px 9px 0; font-size: 11.5px; color: var(--rail-muted); text-decoration: none; }
.wb-rail-more:hover { color: var(--rail-ink); text-decoration: none; }
.wb-rail-foot { margin-top: auto; padding: 12px 10px 14px; border-top: 1px solid rgba(255,255,255,.07); display: flex; flex-direction: column; gap: 4px; }
.wb-watch { display: flex; align-items: center; gap: 8px; padding: 4px 9px 10px; font-size: 11.5px; color: var(--rail-muted); }
.wb-pulse { width: 7px; height: 7px; border-radius: 50%; background: #4ecb8b; box-shadow: 0 0 0 3px rgba(78,203,139,.18); flex: 0 0 auto; }
.wb-rail-foot-btn { display: flex; align-items: center; gap: 9px; border: 0; background: transparent; color: var(--rail-muted); min-height: 31px; padding: 0 9px; border-radius: 5px; text-align: left; font-size: 12.5px; text-decoration: none; cursor: pointer; }
.wb-rail-foot-btn:hover { color: var(--rail-ink); background: rgba(255,255,255,.06); text-decoration: none; }
.wb-rail-foot-btn svg { width: 15px; height: 15px; flex: 0 0 auto; }
.wb-workspace { margin-left: 226px; min-width: 0; min-height: 100vh; display: flex; flex-direction: column; }
.wb-workspace main { flex: 1 0 auto; }
.wb-rail-backdrop { position: fixed; inset: 0; z-index: 35; background: rgba(9,15,20,.42); }
.wb-topbar { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; gap: 14px; height: 56px; padding: 0 24px; background: color-mix(in srgb, var(--panel) 88%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); flex: 0 0 auto; }
.wb-menu-btn { display: none; align-items: center; justify-content: center; width: 34px; height: 34px; border: 1px solid var(--line); background: var(--panel); border-radius: 5px; color: var(--ink-soft); cursor: pointer; flex: 0 0 auto; }
.wb-menu-btn svg { width: 18px; height: 18px; }
.wb-crumbs { display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--muted); min-width: 0; white-space: nowrap; }
.wb-crumbs a { color: var(--muted); text-decoration: none; }
.wb-crumbs a:hover { color: var(--ink); text-decoration: none; }
.wb-crumbs .wb-cr-sep { color: var(--line-strong); }
.wb-crumbs .wb-cr-current { color: var(--ink); font-weight: 600; overflow: hidden; text-overflow: ellipsis; max-width: 240px; }
.wb-cmdbar { margin: 0 auto; flex: 0 1 420px; min-width: 0; height: 34px; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 10px; border: 1px solid var(--line); border-radius: 5px; background: var(--panel-2); color: var(--muted); font-size: 12.5px; text-align: left; cursor: pointer; }
.wb-cmdbar:hover { border-color: var(--line-strong); color: var(--ink-soft); }
.wb-cmdbar svg { width: 15px; height: 15px; flex: 0 0 auto; }
.wb-cmdbar span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
.wb-cmdbar kbd { font: 11px/1 var(--mono); padding: 3px 5px; border: 1px solid var(--line); border-bottom-width: 2px; border-radius: 4px; background: var(--panel); color: var(--muted); white-space: nowrap; }
.wb-top-actions { display: flex; align-items: center; gap: 9px; flex: 0 0 auto; }
.wb-live-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--muted); white-space: nowrap; }
.wb-theme-btn { border: 1px solid var(--line); background: var(--panel); color: var(--ink-soft); border-radius: 5px; min-height: 30px; padding: 0 9px; font-size: 11.5px; font-weight: 600; cursor: pointer; }
.wb-theme-btn:hover { border-color: var(--accent); color: var(--accent-strong); }
.wb-topbar .mode-toggle { min-height: 30px; padding: 0 10px; font-size: 11.5px; border-radius: 5px; }
main { padding: 0; }
.wb-canvas { padding: 26px 30px 72px; }
.wb-page { max-width: 1200px; margin: 0 auto; }
.wb-foot { border-top: 1px solid var(--line); background: var(--panel); padding: 13px 24px; color: var(--muted); font-size: 11.5px; flex: 0 0 auto; }
.wb-foot-inner { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.wb-bottom-nav { display: none; }
@media (max-width: 860px) {
  .wb-rail { transform: translateX(-100%); transition: transform .18s ease; box-shadow: var(--shadow-pop); }
  body.wb-rail-open .wb-rail { transform: none; }
  body.wb-rail-open .wb-rail-backdrop { display: block; }
  .wb-rail-close { display: inline-flex; }
  .wb-workspace { margin-left: 0; }
  .wb-menu-btn { display: inline-flex; }
  .wb-topbar { padding: 0 12px; gap: 8px; }
  .wb-cmdbar { flex: 1 1 auto; margin: 0; }
  .wb-cmdbar span { display: none; }
  .wb-live-chip { display: none; }
  .wb-crumbs .wb-cr-sep, .wb-crumbs a { display: none; }
  .wb-canvas { padding: 16px 12px 84px; }
  .wb-foot { padding: 12px 12px 70px; }
  .wb-bottom-nav { display: flex; position: fixed; left: 0; right: 0; bottom: 0; z-index: 38; background: var(--panel); border-top: 1px solid var(--line); padding: 4px 6px calc(4px + env(safe-area-inset-bottom)); justify-content: space-around; }
  .wb-bottom-nav a, .wb-bottom-nav button { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 5px 2px; border: 0; background: transparent; color: var(--muted); font-size: 10px; font-weight: 600; text-decoration: none; cursor: pointer; }
  .wb-bottom-nav a.active { color: var(--accent-strong); }
  .wb-bottom-nav svg { width: 18px; height: 18px; }
}
@media (max-width: 380px) {
  .wb-cmdbar kbd { display: none; }
  .wb-crumbs { display: none; }
  .wb-topbar { gap: 6px; padding: 0 8px; }
  .wb-topbar .mode-toggle, .wb-theme-btn { padding: 0 7px; }
}
`;

export const THEME_OVERRIDE_CSS = `
/* Workbench visual polish shared by hub and per-project notebook views */
.wb-page-head { margin-bottom: 18px; }
.wb-page-title { margin: 0; font-family: var(--hub-display); font-size: 25px; line-height: 1.15; letter-spacing: -.01em; font-weight: 600; color: var(--ink); }
.wb-page-sub { margin: 5px 0 0; color: var(--muted); font-size: 12.5px; }
h1, h2, h3, .hero-question, .hero-lead-card .lead-title, .group-head h3, .month-head, .peek-panel h2, .note-head h2 { font-family: var(--hub-display); font-weight: 600; letter-spacing: .005em; }
h2 { font-size: 16px; margin: 20px 0 8px; }
h3 { font-size: 14px; }
.hero-question { font-size: 25px; line-height: 1.15; letter-spacing: -.01em; font-weight: 600; }
.hero-lead-card { background: var(--panel); border: 1px solid var(--line); border-left: 5px solid var(--accent); border-radius: 9px; box-shadow: none; padding: 18px 20px; margin-bottom: 14px; }
.hero-lead-card .lead-title { font-size: 20px; line-height: 1.25; margin: 6px 0; }
.hero-lead-card .lead-kicker { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); font-weight: 700; }
.hero-lead-card .lead-meta { font-size: 12.5px; }
.card, .section-card, .event-card, .result-item, .claim-card, .health-store, .triage-panel, .welcome-panel, .project-card, .thread-card { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; box-shadow: none; }
.section-card { padding: 14px 16px; }
.card { padding: 14px 16px; }
.hub-section-head { margin: 20px 0 8px; }
.hub-section-head h2, .chart-panel h2 { font-size: 15px; font-weight: 600; }
.btn { min-height: 34px; padding: 0 12px; border-radius: 5px; border-color: var(--line-strong); background: var(--panel); color: var(--ink-soft); font-size: 12.5px; font-weight: 600; }
.btn:hover { border-color: var(--accent); color: var(--accent-strong); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.primary:hover { background: var(--accent-strong); border-color: var(--accent-strong); color: #fff; }
.btn.sm { min-height: 28px; padding: 0 9px; font-size: 11.5px; border-radius: 4px; }
.action-row .btn { min-height: 34px; }
.action-row .btn.sm, .card-actions .btn.sm { min-height: 28px; }
.card-menu > summary.btn { min-height: 34px; padding: 0 12px; }
.card-menu > summary.btn.sm { min-height: 28px; padding: 0 9px; }
.badge { border-radius: 4px; font-size: 11px; font-weight: 600; padding: 2px 7px; background: var(--panel-2); border-color: var(--line); color: var(--muted); }
.badge.status-active, .badge.status-paused, .badge.status-archived { border-radius: 4px; font-size: 11px; padding: 2px 7px; }
.chip { border-radius: 4px; font-size: 11px; border-color: var(--line); background: var(--panel-2); color: var(--ink-soft); }
.chip.neutral { background: var(--panel-2); color: var(--muted); border-color: var(--line); }
.kv { background: var(--panel-2); border: 1px solid var(--line); border-radius: 7px; padding: 8px 10px; }
.kv .n { font-family: var(--hub-display); font-size: 18px; font-weight: 600; }
.kv .l { font-size: 10px; letter-spacing: .04em; }
.hub-toolbar, .toolbar { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; box-shadow: none; padding: 10px 14px; }
input[type="search"], input[type="text"], select { border-radius: 5px; border-color: var(--line-strong); background: var(--panel); }
.toolbar .check, .filter-more { background: var(--panel-2); border-color: var(--line); border-radius: 5px; }
.filter-chip, .suggestion-chips button, .recent-searches button, .triage-tab { border-radius: 5px; }
.triage-tab.active { background: var(--accent); border-color: var(--accent); }
.thread-card, .event-card, .result-item, .claim-card, .health-store { border-radius: 9px; }
.thread-card .thread-text, .attention-item .thread-text { font-weight: 600; }
details.fold { border-top: 1px solid var(--line); padding-top: 7px; }
details.fold > summary { color: var(--ink-soft); }
.code, code { border-radius: 4px; }
.peek-panel, .palette-box, .note-modal { border-radius: 9px; }
.hub-toast { border-radius: 6px; }
.wb-tabs { display: flex; gap: 2px; flex-wrap: wrap; border-bottom: 1px solid var(--line); margin: 12px 0 14px; }
.wb-tab { border: 0; background: transparent; padding: 8px 10px; border-bottom: 2px solid transparent; border-radius: 0; font-size: 12.5px; font-weight: 600; color: var(--muted); cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
.wb-tab:hover { color: var(--ink); }
.wb-tab.active { color: var(--accent-strong); border-bottom-color: var(--accent); }
.wb-tab-count { font: 10.5px/1 var(--mono); background: var(--panel-2); border: 1px solid var(--line); border-radius: 4px; padding: 2px 5px; color: var(--muted); }
.wb-tab.active .wb-tab-count { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-strong); }
.wb-panel[hidden] { display: none !important; }
.wb-panel > .hub-section-head:first-child { margin-top: 0; }
html[data-theme="dark"] .wm-cell.lvl-1 { background: #1d3f5c; border-color: #24496a; }
html[data-theme="dark"] .wm-cell.lvl-2 { background: #2a628f; border-color: #3270a2; }
html[data-theme="dark"] .wm-cell.lvl-3 { background: #3a82bd; border-color: #4792cf; }
html[data-theme="dark"] .wm-cell.lvl-4 { background: #3e66d4; border-color: #5b7de0; }
html[data-density="compact"] .wb-canvas { padding-top: 16px; padding-bottom: 48px; }
html[data-density="compact"] .card, html[data-density="compact"] .section-card { padding: 10px 12px; }
html[data-density="compact"] h2 { margin: 14px 0 6px; }
@media (max-width: 720px) {
  .hero-question { font-size: 21px; }
  .hero-lead-card { padding: 14px 15px; }
  .hero-lead-card .lead-title { font-size: 17px; }
  .wb-page .two-col { grid-template-columns: 1fr; }
  .wb-page-title { font-size: 21px; }
}
@media print {
  header.top, footer.foot, .toolbar, .filter-chips, .load-more, .mode-toggle, .actions, .briefing-actions, .peek-panel, .peek-backdrop, .palette-backdrop, .note-backdrop, .note-modal, .wb-rail, .wb-topbar, .wb-bottom-nav, .wb-rail-backdrop { display: none !important; }
  body { font-size: 11pt; }
  .hub-grid { display: block; }
  .project-card, .card, .event-card, .thread-card, .result-item { box-shadow: none; break-inside: avoid; margin-bottom: 10px; }
  .welcome-panel, .server-note, .hub-toast { display: none !important; }
}
`;

export const SHELL_HEAD_SCRIPT = `(function(){try{var t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('hubTheme')||'light';if(t==='dark')document.documentElement.dataset.theme='dark';else document.documentElement.removeAttribute('data-theme');}catch(e){}})();`;

export const SHELL_JS = `
function wbIsPt() { return String(document.documentElement.lang || "en").toLowerCase().indexOf("pt") === 0; }
function wbSetParam(name, value) {
  try {
    const u = new URL(location.href);
    if (value === null || value === undefined || value === "") u.searchParams.delete(name);
    else u.searchParams.set(name, value);
    history.replaceState(null, "", u.toString());
  } catch (e) {}
}
function openWbRail() {
  document.body.classList.add("wb-rail-open");
  const b = document.getElementById("wbRailBackdrop");
  if (b) b.hidden = false;
}
function closeWbRail() {
  document.body.classList.remove("wb-rail-open");
  const b = document.getElementById("wbRailBackdrop");
  if (b) b.hidden = true;
}
function syncWbThemeBtn() {
  const btn = document.getElementById("wbThemeBtn");
  if (!btn) return;
  const dark = document.documentElement.dataset.theme === "dark";
  const pt = wbIsPt();
  btn.textContent = dark ? (pt ? "Claro" : "Light") : (pt ? "Escuro" : "Dark");
  const label = dark ? (pt ? "Mudar para tema claro" : "Switch to light mode") : (pt ? "Mudar para tema escuro" : "Switch to dark mode");
  btn.setAttribute("aria-label", label);
  btn.title = label;
}
function toggleWbTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  if (next === "dark") document.documentElement.dataset.theme = "dark";
  else document.documentElement.removeAttribute("data-theme");
  try { localStorage.setItem("hubTheme", next); } catch (e) {}
  wbSetParam("theme", next === "dark" ? "dark" : "");
  syncWbThemeBtn();
}
document.addEventListener("keydown", (ev) => {
  if (document.body.classList.contains("wb-rail-open") && ev.key === "Escape") { ev.preventDefault(); closeWbRail(); }
});
(function initWbShell() {
  try {
    var cfg = JSON.parse((document.getElementById("hub-config-data") || {}).textContent || "{}");
    if (cfg.settings && cfg.settings.density === "compact") document.documentElement.dataset.density = "compact";
  } catch (e) {}
  syncWbThemeBtn();
  const themeBtn = document.getElementById("wbThemeBtn");
  if (themeBtn) themeBtn.addEventListener("click", toggleWbTheme);
  const menuBtn = document.getElementById("wbMenuBtn");
  if (menuBtn) menuBtn.addEventListener("click", openWbRail);
  const bottomMenu = document.getElementById("wbBottomMenu");
  if (bottomMenu) bottomMenu.addEventListener("click", openWbRail);
  const railClose = document.getElementById("wbRailClose");
  if (railClose) railClose.addEventListener("click", closeWbRail);
  const backdrop = document.getElementById("wbRailBackdrop");
  if (backdrop) backdrop.addEventListener("click", closeWbRail);
  const rail = document.getElementById("wbRail");
  if (rail) rail.addEventListener("click", (ev) => { if (ev.target && ev.target.closest && ev.target.closest("a")) closeWbRail(); });
  const shortcuts = document.getElementById("wbShortcutsBtn");
  if (shortcuts) shortcuts.addEventListener("click", () => {
    if (typeof showToast === "function") showToast("Shortcuts: Ctrl/Cmd + K or / quick jump · ? this help · Esc close panels", "", 5200);
  });
  const cmd = document.getElementById("wbCmdBtn");
  if (cmd) cmd.addEventListener("click", () => { if (typeof openPalette === "function") openPalette(); });
})();
`;

const C3_MARK = `<path d="M4 7h10"/><path d="m11.4 4.4 2.6 2.6-2.6 2.6"/><path d="M20 17H10"/><path d="m12.6 14.4-2.6 2.6 2.6 2.6"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>`;

export function wbBrandMark() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${C3_MARK}</svg>`;
}

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1f4fd8"/><g transform="translate(4 4)" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h10"/><path d="m11.4 4.4 2.6 2.6-2.6 2.6"/><path d="M20 17H10"/><path d="m12.6 14.4-2.6 2.6 2.6 2.6"/><circle cx="12" cy="12" r="1.5" fill="#fff" stroke="none"/></g></svg>`;

export const FAVICON_DATA_URI = "data:image/svg+xml," + encodeURIComponent(FAVICON_SVG);

export function wbIcon(name) {
  const paths = {
    home: '<path d="M2.5 8.2 8 3.2l5.5 5V13a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8z"/><path d="M6.2 13.8V9.4h3.6v4.4"/>',
    projects: '<rect x="2.5" y="3" width="11" height="10" rx="1.2"/><path d="M5.2 6.2h5.6M5.2 8.8h5.6M5.2 11.2h3.2"/>',
    history: '<path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8"/><path d="M2.5 3.2v2.9h2.9"/><path d="M8 5.2v3l2 1.2"/>',
    search: '<circle cx="7" cy="7" r="3.8"/><path d="m10 10 3.3 3.3"/>',
    help: '<circle cx="8" cy="8" r="5.4"/><path d="M6.2 6.2a1.8 1.8 0 1 1 2.6 1.6c-.5.3-.8.6-.8 1.2"/><circle cx="8" cy="11.4" r=".5" fill="currentColor" stroke="none"/>',
    relations: '<circle cx="4" cy="4.2" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="8" cy="12" r="1.6"/><path d="m5.4 4.5 5 .4M4.7 5.7l2.4 4.8M11.3 6.3l-2.4 4.2"/>',
    decisions: '<path d="m3.2 8.4 2.6 2.6 6.6-6.8"/>',
    digest: '<rect x="2.5" y="3.2" width="11" height="10" rx="1.2"/><path d="M2.5 6.4h11M5.4 2.2v2.2M10.6 2.2v2.2M5.2 9h5.6M5.2 11.2h3.4"/>',
    claims: '<path d="M8 2.4 13 4.6v3.2c0 2.8-1.9 4.7-5 5.8-3.1-1.1-5-3-5-5.8V4.6z"/><path d="m5.8 8 1.6 1.6 2.8-3"/>',
    health: '<path d="M1.8 8h2.6l1.3-3.4 2 6.8 1.5-4.2 1 1.4h3.8"/>',
    archive: '<rect x="2.2" y="3" width="11.6" height="3" rx=".8"/><path d="M3.2 6v6.2a.8.8 0 0 0 .8.8h8a.8.8 0 0 0 .8-.8V6M6.4 8.8h3.2"/>',
    layers: '<path d="m8 2.2 5.6 2.8L8 7.8 2.4 5z"/><path d="m2.4 8 5.6 2.8L13.6 8"/><path d="m2.4 11 5.6 2.8L13.6 11"/>',
    menu: '<path d="M2.5 4.2h11M2.5 8h11M2.5 11.8h11"/>',
    more: '<circle cx="3.4" cy="8" r="1"/><circle cx="8" cy="8" r="1"/><circle cx="12.6" cy="8" r="1"/>',
    file: '<path d="M4 2.5h5l3 3v8H4z"/><path d="M9 2.5v3h3"/>',
    inbox: '<path d="M2.5 9.5 4.4 3.5h7.2l1.9 6v3.5h-11z"/><path d="M2.5 9.5h3.2l.8 1.6h3l.8-1.6h3.2"/>',
    settings: '<circle cx="8" cy="8" r="2.1"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1"/>',
  };
  return `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.projects}</svg>`;
}

function wbNavIcon(href) {
  if (href.startsWith("index.html")) return "home";
  if (href.startsWith("timeline.html")) return "history";
  if (href.startsWith("graph.html")) return "relations";
  if (href.startsWith("heatmap.html")) return "digest";
  if (href.startsWith("threads.html")) return "claims";
  if (href.startsWith("digest.html")) return "digest";
  if (href.startsWith("search.html")) return "search";
  if (href.startsWith("inbox.html")) return "inbox";
  if (href.startsWith("settings.html")) return "settings";
  if (href.startsWith("help.html")) return "help";
  return "file";
}

export function buildDefaultWorkbench({ title, active = "", navItems = [], project = "", lang = "pt-BR" }) {
  const pt = String(lang || "").toLowerCase().startsWith("pt");
  const links = (navItems || []).map(([href, label]) => {
    const on = href === active;
    return `<a class="wb-rail-link${on ? " active" : ""}" href="${href}"${on ? ' aria-current="page"' : ""}>${wbIcon(wbNavIcon(href))}<span>${label}</span></a>`;
  }).join("");
  const rail = `<div class="wb-rail-top">
    <a class="wb-brand" href="${(navItems[0] && navItems[0][0]) || "index.html"}"><span class="wb-brand-mark">${wbBrandMark()}</span><span class="wb-brand-name">Handoff</span></a>
    <button type="button" class="wb-rail-close" id="wbRailClose" aria-label="${pt ? "Fechar menu" : "Close menu"}">×</button>
  </div>
  <nav class="wb-rail-nav" aria-label="${pt ? "Navegação do caderno" : "Main navigation"}">${links}</nav>
  ${project ? `<div class="wb-rail-section">
    <div class="wb-rail-section-title"><span>${pt ? "Projeto" : "Project"}</span></div>
    <div class="wb-rail-projects"><span class="wb-rail-project is-current" title="${project}"><span class="wb-project-dot"></span><span class="wb-rail-project-name">${project}</span></span></div>
  </div>` : ""}
  <div class="wb-rail-foot">
    <div class="wb-watch"><span class="wb-pulse"></span><span>${pt ? "Local · offline" : "Local · offline"}</span></div>
    <a class="wb-rail-foot-btn" href="../../views/index.html">${wbIcon("layers")}<span>${pt ? "Hub global" : "Global hub"}</span></a>
  </div>`;
  const topbar = `<button type="button" class="wb-menu-btn" id="wbMenuBtn" aria-label="${pt ? "Abrir menu" : "Open menu"}" aria-controls="wbRail">${wbIcon("menu")}</button>
  <div class="wb-crumbs"><a href="${(navItems[0] && navItems[0][0]) || "index.html"}">${project || "Handoff"}</a><span class="wb-cr-sep">/</span><span class="wb-cr-current">${title}</span></div>
  <div class="wb-top-actions">
    <span class="wb-live-chip"><span class="wb-pulse"></span>${pt ? "Local" : "Local only"}</span>
    <button type="button" class="wb-theme-btn" id="wbThemeBtn" aria-label="${pt ? "Mudar para tema escuro" : "Switch to dark mode"}">${pt ? "Escuro" : "Dark"}</button>
  </div>`;
  const bottomItems = (navItems || []).slice(0, 4).map(([href, label]) => `<a href="${href}"${href === active ? ' class="active"' : ""}>${wbIcon(wbNavIcon(href))}<span>${label}</span></a>`).join("");
  const bottom = `<nav class="wb-bottom-nav" aria-label="${pt ? "Navegação" : "Mobile navigation"}">${bottomItems}<button type="button" id="wbBottomMenu">${wbIcon("more")}<span>${pt ? "Mais" : "More"}</span></button></nav>`;
  return { railHtml: rail, topbarHtml: topbar, bottomNavHtml: bottom };
}
