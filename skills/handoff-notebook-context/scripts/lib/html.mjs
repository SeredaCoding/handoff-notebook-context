// Self-contained light-theme HTML shell shared by the generated notebook views.
// No external assets, no CDN, no dark-mode switching.

import { escapeHtml } from "./common.mjs";

const BASE_CSS = `
:root {
  color-scheme: light;
  --bg: #f4f2ec;
  --bg-soft: #eceae2;
  --panel: #fffefb;
  --panel-2: #faf9f5;
  --ink: #1b2429;
  --ink-soft: #37464f;
  --muted: #68747d;
  --line: #e2ded4;
  --line-strong: #cfc9bc;
  --accent: #0f766e;
  --accent-strong: #0b5a54;
  --accent-soft: #e2f2ef;
  --blue: #1d4ed8;
  --blue-soft: #e8eefc;
  --violet: #6d28d9;
  --violet-soft: #f0e9fe;
  --amber: #9a5207;
  --amber-soft: #fdf0df;
  --red: #b42318;
  --red-soft: #fdecea;
  --green: #157347;
  --green-soft: #e7f4ec;
  --radius: 14px;
  --radius-sm: 9px;
  --shadow: 0 1px 2px rgba(16,24,40,.04), 0 10px 28px -22px rgba(16,24,40,.28);
  --font: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html { scroll-behavior: smooth; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
.skip-link { position: absolute; left: -9999px; top: 8px; z-index: 1000; background: var(--panel); color: var(--accent-strong); border: 1px solid var(--accent); border-radius: 8px; padding: 8px 12px; font-weight: 600; box-shadow: var(--shadow); }
.skip-link:focus { left: 12px; }
main:focus { outline: none; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 14.5px/1.55 var(--font); -webkit-font-smoothing: antialiased; overflow-wrap: anywhere; }
p, li, td, th, h1, h2, h3, code, pre, .badge, .chip { overflow-wrap: anywhere; }
img, svg, canvas, table { max-width: 100%; }
a { color: var(--accent-strong); text-decoration: none; }
a:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.shell { width: min(1360px, 100%); margin: 0 auto; padding: 0 28px; }
header.top { background: var(--panel); border-bottom: 1px solid var(--line); }
.top-inner { padding-top: 18px; padding-bottom: 0; }
.top-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; flex-wrap: wrap; }
header.top h1 { margin: 0 0 4px; font-size: 22px; line-height: 1.2; letter-spacing: -0.02em; font-weight: 700; color: var(--ink); }
header.top .subtitle { margin: 0; color: var(--muted); font-size: 13px; }
.project-chip { display: inline-flex; align-items: center; padding: 5px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel-2); color: var(--muted); font: 11px/1.4 var(--mono); white-space: nowrap; }
.top-side { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
nav.mainnav { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 14px; font-size: 13px; }
nav.mainnav a { padding: 9px 12px 10px; color: var(--muted); border-bottom: 2px solid transparent; border-radius: 8px 8px 0 0; font-weight: 550; }
nav.mainnav a:hover { color: var(--ink); background: var(--panel-2); text-decoration: none; }
nav.mainnav a.active { color: var(--accent-strong); border-bottom-color: var(--accent); }
main { padding: 22px 0 64px; }
h2 { font-size: 16px; line-height: 1.3; margin: 28px 0 10px; letter-spacing: -0.01em; color: var(--ink); }
h3 { font-size: 14px; margin: 0 0 4px; line-height: 1.35; color: var(--ink); }
p { margin: 6px 0; }
.grid { display: grid; gap: 14px; }
.cards { grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); margin-bottom: 16px; }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 16px; box-shadow: var(--shadow); }
.card.flat { box-shadow: none; }
.metric .n { font-size: 25px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.15; }
.metric .l { color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: 0.07em; margin-top: 4px; font-weight: 600; }
.metric .small { margin-top: 4px; }
.metric.compact .n { font-size: 19px; }
.badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 11px; line-height: 1.55; border: 1px solid var(--line); color: var(--muted); background: var(--panel-2); white-space: nowrap; font-weight: 550; }
.badge.agent { color: var(--blue); border-color: #cfdbf7; background: var(--blue-soft); }
.badge.status-done { color: var(--green); border-color: #bfe0cd; background: var(--green-soft); }
.badge.status-progress { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.badge.status-blocked { color: var(--red); border-color: #f0c4bf; background: var(--red-soft); }
.badge.neutral { color: var(--muted); }
.badge.accent { color: var(--accent-strong); border-color: #bcdcd6; background: var(--accent-soft); }
.muted { color: var(--muted); }
.small { font-size: 12px; }
.mono { font-family: var(--mono); font-size: 12px; }
.toolbar { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; margin: 0 0 18px; padding: 12px 14px; background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); }
.toolbar .field { display: flex; flex-direction: column; gap: 4px; min-width: 150px; }
.toolbar .field.grow { flex: 1 1 260px; }
.toolbar .field label, .field-label { font-size: 11px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
.toolbar .check { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--ink-soft); cursor: pointer; padding: 7px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-2); }
.toolbar .check input { accent-color: var(--accent); width: 15px; height: 15px; margin: 0; }
input, select, button, textarea { font: inherit; color: var(--ink); }
input[type="search"], input[type="text"], select { width: 100%; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 8px; padding: 8px 10px; min-height: 36px; }
input[type="search"]:focus, input[type="text"]:focus, select:focus { border-color: var(--accent); outline: 2px solid color-mix(in srgb, var(--accent) 22%, transparent); outline-offset: 0; }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 8px; padding: 8px 12px; min-height: 36px; font-weight: 550; color: var(--ink-soft); }
.btn:hover { border-color: var(--accent); color: var(--accent-strong); text-decoration: none; }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.btn.primary:hover { background: var(--accent-strong); color: #fff; }
.btn.ghost { background: transparent; border-color: transparent; color: var(--accent-strong); padding-left: 8px; padding-right: 8px; }
.btn.sm { min-height: 30px; padding: 4px 9px; font-size: 12px; }
.result-count { color: var(--muted); font-size: 12px; margin-left: auto; align-self: center; }
.chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.chip { display: inline-flex; align-items: center; font-size: 11px; padding: 2px 7px; border-radius: 6px; background: var(--accent-soft); color: var(--accent-strong); border: 1px solid #cfe7e3; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chip.mono { font-size: 11px; }
.chip.neutral { background: var(--panel-2); color: var(--muted); border-color: var(--line); }
.day { margin: 24px 0 10px; font-size: 12px; color: var(--muted); font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; position: sticky; top: 0; z-index: 2; background: color-mix(in srgb, var(--bg) 92%, transparent); backdrop-filter: blur(4px); padding: 8px 0 6px; border-bottom: 1px solid var(--line); }
.day .muted { font-weight: 500; letter-spacing: 0; text-transform: none; margin-left: 4px; }
.session { background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--line-strong); border-radius: 12px; padding: 14px 16px; margin: 10px 0; box-shadow: var(--shadow); }
.session.root { border-left-color: var(--accent); }
.session.child { margin: 8px 0 8px 18px; background: var(--panel-2); box-shadow: none; padding: 11px 14px; }
.session .meta { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin: 0 0 5px; }
.session .meta h3 { margin: 0; font-size: 15px; }
.session .meta h3 a { color: var(--ink); }
.session .meta h3 a:hover { color: var(--accent-strong); }
.session .when { color: var(--muted); font-size: 12px; }
.session p { margin: 6px 0; }
.session p.goal { color: var(--ink-soft); }
.session p.summary { color: var(--ink); }
.session ul { margin: 4px 0 8px 18px; padding: 0; }
.session li { margin: 2px 0; }
details.children-block { margin: 10px 0 0 22px; border-left: 2px dashed var(--line-strong); padding-left: 12px; }
details.children-block > summary { cursor: pointer; color: var(--accent-strong); font-size: 12px; font-weight: 600; padding: 4px 0; }
details.fold { margin-top: 8px; }
details.fold > summary { cursor: pointer; color: var(--muted); font-size: 12px; font-weight: 600; }
details.fold[open] > summary { color: var(--ink-soft); }
details.fold > div, details.fold > ul { margin-top: 5px; }
.thread-card { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; box-shadow: var(--shadow); }
.thread-card .thread-text { margin: 6px 0 8px; font-weight: 650; font-size: 14.5px; line-height: 1.45; }
.thread-card .meta-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 4px; }
.table-wrap { overflow: auto; background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); }
table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 13px; }
th, td { text-align: left; padding: 9px 11px; border-bottom: 1px solid var(--line); vertical-align: top; }
tr:last-child td, tr:last-child th { border-bottom: 0; }
th { color: var(--muted); font-weight: 650; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; background: var(--panel-2); position: sticky; top: 0; z-index: 1; }
td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
.sticky-col { position: sticky; left: 0; z-index: 1; background: var(--panel); }
th.sticky-col { z-index: 2; background: var(--panel-2); }
.heat-cell { text-align: center; min-width: 38px; border-left: 1px solid rgba(255,255,255,.4); }
.heat-cell.empty-period { min-width: 20px; width: 20px; padding: 9px 3px; color: var(--line-strong); }
.view-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 14px; }
.view-card { display: flex; flex-direction: column; gap: 8px; min-height: 170px; }
.view-card h3 { font-size: 16px; }
.view-card p { color: var(--muted); font-size: 13px; flex: 1; }
.view-card .btn { align-self: flex-start; }
.split { display: grid; grid-template-columns: minmax(0, 1fr) 350px; gap: 16px; align-items: start; }
.side-panel { position: sticky; top: 14px; }
.side-panel h3 { font-size: 15px; margin-bottom: 6px; }
.side-panel ul { margin: 6px 0 0 17px; padding: 0; }
.side-panel li { margin: 3px 0; }
.legend-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 4px; vertical-align: baseline; }
.tooltip { position: fixed; pointer-events: none; z-index: 20; max-width: 320px; padding: 8px 10px; border-radius: 8px; background: #1b2429; color: #fff; font-size: 12px; line-height: 1.35; box-shadow: 0 8px 24px rgba(0,0,0,.18); }
.tooltip .tt-sub { color: #c8d2d8; font-size: 11px; }
.graph-shell { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 0; overflow: hidden; box-shadow: var(--shadow); }
canvas#cv { display: block; width: 100%; height: 660px; background: #fdfcf9; cursor: grab; }
.graph-controls { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding: 10px 12px; border-bottom: 1px solid var(--line); background: var(--panel-2); }
.graph-controls .spacer { flex: 1; }
.zoom-group { display: inline-flex; gap: 4px; }
.zoom-group .btn { min-width: 34px; padding: 4px 8px; }
code, .code { font-family: var(--mono); font-size: 12px; background: var(--panel-2); border: 1px solid var(--line); border-radius: 6px; padding: 2px 6px; color: var(--ink-soft); }
pre { white-space: pre-wrap; background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px; padding: 11px 12px; overflow: auto; font: 12px/1.5 var(--mono); color: var(--ink-soft); }
.empty-state { padding: 22px; text-align: center; color: var(--muted); }
.hidden { display: none !important; }
.load-more { display: flex; justify-content: center; margin: 18px 0; }
footer.foot { border-top: 1px solid var(--line); background: var(--panel); padding: 14px 0; color: var(--muted); font-size: 12px; }
.footer-inner { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.chart { width: 100%; }
.chart svg { width: 100%; height: auto; display: block; overflow: visible; }
.chart-legend { display: flex; gap: 12px; flex-wrap: wrap; margin: 4px 0 8px; font-size: 12px; color: var(--muted); }
.legend-item { display: inline-flex; align-items: center; gap: 5px; }
.legend-item i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.legend-btn { background: transparent; border: 1px solid transparent; border-radius: 6px; padding: 2px 6px; cursor: pointer; color: var(--muted); font-size: 12px; }
.legend-btn:hover, .legend-btn.active { border-color: var(--accent); color: var(--accent-strong); background: var(--accent-soft); }
.chart-hit { cursor: pointer; }
.chart-panel { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 14px 16px; margin-bottom: 14px; }
.chart-panel h2 { margin: 0 0 2px; }
.chart-panel .hint { color: var(--muted); font-size: 12px; margin: 0 0 8px; }
.chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.chart-grid .chart-panel { margin-bottom: 0; }
@media (max-width: 900px) { .chart-grid { grid-template-columns: 1fr; } }
.mini-bar { display: inline-block; width: 64px; height: 7px; background: var(--bg-soft); border-radius: 99px; overflow: hidden; vertical-align: middle; }
.mini-bar > span { display: block; height: 100%; border-radius: 99px; }
.intensity { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; color: var(--muted); font-size: 11px; margin-top: 6px; }
.intensity .bar-label { display: inline-flex; align-items: center; gap: 4px; }
.detail-btn { margin-left: auto; }
.drawer-backdrop { position: fixed; inset: 0; background: rgba(20, 28, 33, 0.35); z-index: 30; }
.drawer-panel { position: fixed; top: 0; right: 0; width: min(520px, 94vw); height: 100%; overflow: auto; background: var(--panel); border-left: 1px solid var(--line-strong); box-shadow: -12px 0 40px rgba(16, 24, 40, 0.18); z-index: 31; padding: 20px 22px 40px; }
.drawer-panel h2 { margin: 0 0 4px; font-size: 18px; }
.drawer-close { position: sticky; top: 0; float: right; z-index: 1; }
.drawer-panel h4 { margin: 16px 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
.drawer-panel ul { margin: 4px 0 0 18px; padding: 0; }
.search-results { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; box-shadow: var(--shadow); margin-top: 6px; padding: 8px 12px; }
.search-results h4 { margin: 8px 0 4px; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
.search-results ul { margin: 0 0 6px 16px; padding: 0; font-size: 13px; }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 14px; }
.tab { cursor: pointer; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 999px; padding: 7px 12px; font-size: 12px; font-weight: 600; color: var(--ink-soft); }
.tab.active, .tab:hover { border-color: var(--accent); background: var(--accent-soft); color: var(--accent-strong); }
.hero-summary { background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--accent); border-radius: var(--radius); box-shadow: var(--shadow); padding: 18px 20px; margin-bottom: 16px; }
.hero-summary h2 { margin: 0 0 6px; font-size: 18px; }
.hero-summary p { margin: 4px 0; color: var(--ink-soft); }
.attention-item { display: flex; gap: 10px; align-items: flex-start; padding: 9px 0; border-bottom: 1px solid var(--line); }
.attention-item:last-child { border-bottom: 0; }
.attention-item .idx { font-size: 11px; color: var(--muted); min-width: 20px; padding-top: 2px; }
.section-card { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow); padding: 16px 18px; margin-bottom: 14px; }
.period-nav { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 0 0 12px; }
.period-nav .spacer { flex: 1; }
mark { background: #fde68a; color: var(--ink); border-radius: 3px; padding: 0 1px; }
@media (max-width: 900px) {
  .shell { padding: 0 16px; }
  .split { grid-template-columns: 1fr; }
  .side-panel { position: static; }
  canvas#cv { height: 520px; }
}
@media (max-width: 640px) {
  .shell { padding: 0 12px; }
  .cards { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
  .toolbar .field { min-width: 130px; flex: 1 1 130px; }
  .session { padding: 12px; }
  .session.child { margin-left: 6px; }
  details.children-block { margin-left: 6px; padding-left: 8px; }
}
@media print {
  header.top, footer.foot, .toolbar, .load-more, .graph-controls { display: none !important; }
  body { background: #fff; }
  .card, .session, .thread-card, .table-wrap { box-shadow: none; break-inside: avoid; }
}
`;

const NAV_ITEMS = [
  ["index.html", "Início"],
  ["timeline.html", "Timeline"],
  ["graph.html", "Grafo"],
  ["heatmap.html", "Heatmap"],
  ["threads.html", "Fios abertos"],
  ["digest.html", "Digest"],
];

// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples com modo Simple/Advanced (v1.2.0) | Antes: rotulos tecnicos em portugues | Depois: navegacao em ingles simples com grupos nav-simple/nav-advanced e pagina Help
// @hist 28-12-2026 11:10 melhoria — Motivo: Suportar navegacao do hub global (Antes: somente NAV_ITEMS por projeto → Depois: exporta HUB_NAV_ITEMS para as 9 paginas globais)
export const HUB_NAV_ITEMS = [
  ["index.html", "Home", "nav-simple"],
  ["index.html#projects", "Projects", "nav-simple"],
  ["timeline.html", "History", "nav-simple"],
  ["search.html", "Search", "nav-simple"],
  ["help.html", "Help", "nav-simple"],
  ["relations.html", "Connections", "nav-advanced"],
  ["decisions.html", "Decisions", "nav-advanced"],
  ["digest.html", "Period Summary", "nav-advanced"],
  ["claims.html", "Active Edits", "nav-advanced"],
  ["health.html", "Health", "nav-advanced"],
  ["archive.html", "Archive", "nav-advanced"],
];

const DEFAULT_FOOTER_LEFT =
  'Caderno local gerado a partir de <span class="mono">ledger.json</span> — nenhum dado foi enviado.';
const DEFAULT_FOOTER_RIGHT = "Tema claro · HTML autocontido";

// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 13:30 | Tipo: melhoria | Motivo: Layout workbench com rail, topbar e bottom nav para o hub (v0.2.9) | Antes: shell unico com header.top e nav principal | Depois: opcao workbench retrocompativel com rail escuro, topbar e bottom nav mobile
// @hist 28-12-2026 11:10 melhoria — Motivo: Suportar navegacao e rodape do hub global (Antes: htmlPage fixo em NAV_ITEMS e rodape padrao → Depois: navItems/navLabel/footerLeft/footerRight retrocompativeis) · 28-12-2026 11:44 melhoria — Motivo: Hub em ingles simples com modo Simple/Advanced e onboarding (v1.2.0) (Antes: html fixo em pt-BR sem classes de nav/acoes → Depois: lang, headScript, headerExtra, classes de nav e top-side retrocompativeis) · 28-12-2026 18:45 melhoria — Motivo: Acessibilidade do shell com skip link, main focavel e motion reduzido (v0.2.7) (Antes: sem atalho para o conteudo e scroll suave sem respeitar reduced motion → Depois: skip-link para #main-content, main tabindex=-1 e scroll auto em reduced motion)
export function htmlPage({
  title,
  subtitle = "",
  project = "",
  active = "",
  body = "",
  script = "",
  extraCss = "",
  navItems = NAV_ITEMS,
  navLabel = "Navegação do caderno",
  footerLeft = "",
  footerRight = "",
  lang = "pt-BR",
  headScript = "",
  headerExtra = "",
  workbench = null,
}) {
  if (workbench) {
    return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)}</title>
${headScript ? `<script>${headScript}</script>` : ""}
<style>${BASE_CSS}${extraCss}</style>
</head>
<body class="wb-body" data-page="${escapeHtml(active)}">
<a class="skip-link" href="#main-content">${escapeHtml(lang.toLowerCase().startsWith("pt") ? "Pular para o conte\u00fado" : "Skip to main content")}</a>
<div class="wb-app">
  <aside class="wb-rail" id="wbRail" aria-label="${escapeHtml(workbench.railLabel || "Main navigation")}">
    ${workbench.railHtml || ""}
  </aside>
  <div class="wb-rail-backdrop" id="wbRailBackdrop" hidden></div>
  <div class="wb-workspace">
    <header class="wb-topbar">
      ${workbench.topbarHtml || ""}
    </header>
    <main id="main-content" tabindex="-1"><div class="wb-canvas"><div class="wb-page">${body}</div></div></main>
    <footer class="foot wb-foot">
      <div class="wb-foot-inner">
        <span>${footerLeft || DEFAULT_FOOTER_LEFT}</span>
        <span>${footerRight || DEFAULT_FOOTER_RIGHT}</span>
      </div>
    </footer>
  </div>
</div>
${workbench.bottomNavHtml || ""}
<script>${script}</script>
</body>
</html>
`;
  }
  const nav = navItems
    .map(([href, label, extraClass = ""]) => {
      const classes = [extraClass, href === active ? "active" : ""].filter(Boolean).join(" ");
      return `<a href="${href}"${classes ? ` class="${escapeHtml(classes)}"` : ""}${href === active ? ' aria-current="page"' : ""}>${escapeHtml(label)}</a>`;
    })
    .join("");
  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(title)}</title>
${headScript ? `<script>${headScript}</script>` : ""}
<style>${BASE_CSS}${extraCss}</style>
</head>
<body>
<a class="skip-link" href="#main-content">${escapeHtml(lang.toLowerCase().startsWith("pt") ? "Pular para o conte\u00fado" : "Skip to main content")}</a>
<header class="top">
  <div class="shell top-inner">
    <div class="top-row">
      <div>
        <h1>${escapeHtml(title)}</h1>
        <p class="subtitle">${escapeHtml(subtitle)}</p>
      </div>
      ${headerExtra || project ? `<div class="top-side">${headerExtra}${project ? `<span class="project-chip" title="Project">${escapeHtml(project)}</span>` : ""}</div>` : ""}
    </div>
    <nav class="mainnav" aria-label="${escapeHtml(navLabel)}">${nav}</nav>
  </div>
</header>
<main id="main-content" tabindex="-1"><div class="shell">${body}</div></main>
<footer class="foot">
  <div class="shell footer-inner">
    <span>${footerLeft || DEFAULT_FOOTER_LEFT}</span>
    <span>${footerRight || DEFAULT_FOOTER_RIGHT}</span>
  </div>
</footer>
<script>${script}</script>
</body>
</html>
`;
}
