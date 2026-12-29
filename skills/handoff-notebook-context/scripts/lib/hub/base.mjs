// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 13:30 | Tipo: melhoria | Motivo: Shell workbench com rail escuro, topbar, tema e bottom nav mobile (v0.2.9) | Antes: header.top e nav.mainnav com acento teal | Depois: rail/topbar/bottom nav, tokens azuis do mockup, tema claro/escuro e estilos das abas
// @hist 28-12-2026 11:10 criação — Motivo: Hub global entre projetos (v1.1.0) (Antes: inexistente → Depois: helpers, CSS, sanitizacao de caminhos e utilitarios client das paginas do hub) · 28-12-2026 11:44 melhoria — Motivo: Hub em ingles simples para leigos (v1.2.0) (Antes: textos e status tecnicos em portugues → Depois: helpers humanos em ingles, modo Simple/Advanced, chips, toast, acoes do servidor e acessibilidade) · 28-12-2026 13:31 melhoria — Motivo: Hub interativo artesanal (v1.3.0) (Antes: CSS/JS basico sem paleta, Quick Peek e triagem → Depois: CSS editorial, paleta Ctrl/Cmd+K, Quick Peek, toast com Undo, acoes topic/pin/rename) · 28-12-2026 13:48 melhoria — Motivo: Quick Peek sem duplicar JSON em decisoes (Antes: data-peek repetia o texto de cada decisao → Depois: data-peek-kind le o proprio cartao no cliente) · 28-12-2026 14:12 correção — Motivo: Correcao visual apos screenshots reais (v1.3.1) (Antes: titulos serifados, overflow mobile e cartoes pesados → Depois: reset visual sans, overflow-wrap, cartoes compactos e nomes UUID curtos) · 28-12-2026 14:30 correção — Motivo: Ajuste fino mobile e tipografia apos novas capturas (Antes: grid de projetos estourava 390px e texto de triagem pesado → Depois: min-width 0 no grid/cartoes, coluna unica mobile e texto de triagem mais leve) · 28-12-2026 15:24 melhoria — Motivo: Controles de granularidade e formatadores de metricas OpenCode (v1.4.0) (Antes: sem estilos para alternar graficos e sem formatadores compactos → Depois: chart-head, tl-chart e formatadores de tokens/custo/duracao) · 28-12-2026 16:46 melhoria — Motivo: Estilos da secao de contribuidores e faixa da Home (v0.1.3) (Antes: sem estilos para avatares/ranking/founder → Depois: cards, avatar fallback com iniciais, ranking com barras e faixa compacta) · 28-12-2026 17:00 correção — Motivo: Correcoes de atrito do audit de UX (v0.1.4) (Antes: botoes clear ativos sem filtro, paleta sem href e copy sem toast de erro → Depois: btn disabled, paleta busca href e falha de copia avisada) · 28-12-2026 17:23 melhoria — Motivo: Simple view oculta detalhes tecnicos recolhidos (v0.1.7) (Antes: Simple so escondia links do menu → Depois: details.tech-details oculto no modo simple) · 28-12-2026 17:35 melhoria — Motivo: Polimento de filtros agrupados, foco visivel e reduced motion (v0.1.9) (Antes: sem estilo para filter-more/focus-visible → Depois: bloco de filtros recolhivel, foco acessivel e motion reduzido) · 28-12-2026 17:46 correção — Motivo: Garantir que More filters fechado esconda o corpo e consolidar UX (v0.2.0) (Antes: display:flex do body vencia o details fechado → Depois: regra :not([open]) oculta o corpo) · 28-12-2026 17:51 melhoria — Motivo: Contrato unico de card-actions e alinhamento de botoes/summary (v0.2.1) (Antes: alturas e rodapes variados entre cards → Depois: card-actions padronizado e summary.btn alinhado em action-row) · 28-12-2026 18:00 melhoria — Motivo: Estilos do grafo nativo de arquivos por projeto (v0.2.2) (Antes: sem area de grafo de arquivos no hub → Depois: file-graph-shell responsivo com dim de hover e rotulos) · 28-12-2026 18:15 melhoria — Motivo: Helper de Copy resume prompt com projeto/topico/pendencias (v0.2.3) (Antes: apenas Copy summary curto → Depois: prompt pronto para continuar no agente) · 28-12-2026 18:15 melhoria — Motivo: Estilos dos hotspots de arquivos compartilhados (v0.2.4) (Antes: sem grid de arquivos compartilhados → Depois: hot-files-grid e hot-file cards responsivos) · 28-12-2026 18:25 melhoria — Motivo: Polimento visual workbench com superficies mais planas e hierarquia (v0.2.5) (Antes: sombras e cards pesados → Depois: superficies planas, titulos mais fortes e badges mais leves) · 28-12-2026 18:25 melhoria — Motivo: Acoes de servidor claim-done e refresh-contributors no cliente (v0.2.6) (Antes: sem botoes de manutencao no serve → Depois: runHubAction suporta /api/claim e /api/contributors com confirm/toast) · 29-12-2026 12:10 melhoria — Motivo: Modal global de notas Markdown com carregamento sob demanda e Work map no projeto (v0.2.8) (Antes: links .md abriam arquivo bruto e projeto sem mapa de trabalho → Depois: viewer seguro notes-data.js com TOC/prev-next/foco e estilos do Work map)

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
html[data-hub-mode="simple"] details.tech-details { display: none !important; }
html[data-hub-mode="simple"] body { font-size: 15.5px; }
html[data-hub-mode="simple"] .card, html[data-hub-mode="simple"] .section-card { padding: 18px; }
.btn { min-height: 38px; }
.btn.sm { min-height: 34px; padding: 5px 11px; font-size: 12.5px; }
.btn:disabled { opacity: .45; cursor: not-allowed; transform: none; }
.card-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: auto; padding-top: 8px; }
.action-row.card-actions { margin-top: 0; padding-top: 0; }
.card-actions .btn, .action-row .btn, .card-menu > summary.btn, details.card-menu > summary.btn {
  display: inline-flex; align-items: center; justify-content: center; line-height: 1.2;
}
.action-row .btn { min-height: 38px; }
.action-row .btn.sm, .card-actions .btn.sm { min-height: 34px; }
.card-menu > summary.btn { min-height: 38px; padding: 8px 12px; }
.card-menu > summary.btn.sm { min-height: 34px; padding: 5px 11px; }
details.card-menu > summary { list-style: none; }
details.card-menu > summary::-webkit-details-marker { display: none; }
details.card-menu > summary::marker { content: ""; }
.project-card .card-actions { margin-top: auto; padding-top: 4px; }
.health-store .card-actions { margin-top: 6px; padding-top: 0; }
.filter-more { flex: 1 1 100%; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-2); padding: 7px 10px; }
.filter-more > summary { cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--ink-soft); }
.filter-more-body { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; margin-top: 8px; }
.filter-more:not([open]) > .filter-more-body { display: none; }
.filter-more-body .field { margin: 0; }
:where(a, button, select, input, summary):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }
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
/* Artisanal editorial layer: serif headings, quiet seals, tactile controls */
:root { --hub-display: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif; }
header.top h1, h2, h3 { font-family: var(--hub-display); letter-spacing: -0.015em; }
header.top h1 { font-size: 28px; }
h2 { font-size: 21px; }
h3 { font-size: 16.5px; }
.badge.status-active, .badge.status-paused, .badge.status-archived {
  border-radius: 5px; text-transform: uppercase; letter-spacing: .045em; font-size: 10.5px; padding: 2px 7px;
}
.card, .section-card, .event-card, .result-item, .claim-card, .health-store, .project-card {
  transition: border-color .14s ease, box-shadow .14s ease, transform .14s ease;
}
.project-card { cursor: pointer; }
.project-card:hover { border-color: var(--line-strong); box-shadow: 0 2px 4px rgba(16,24,40,.05), 0 12px 26px -20px rgba(16,24,40,.32); }
.attention-item { transition: background .14s ease; border-radius: 8px; padding-left: 4px; padding-right: 4px; }
.attention-item:hover { background: var(--panel-2); }
.btn { transition: border-color .14s ease, background .14s ease, color .14s ease, transform .08s ease; }
.btn:active { transform: translateY(1px); }
a.badge { transition: border-color .14s ease, color .14s ease, background .14s ease; }
.hero-question { font-family: var(--hub-display); font-size: 30px; line-height: 1.12; margin: 0 0 4px; letter-spacing: -0.02em; }
.hero-lead-card { background: var(--panel); border: 1px solid var(--line); border-left: 5px solid var(--accent); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px 22px; margin-bottom: 16px; }
.hero-lead-card .lead-kicker { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); font-weight: 700; }
.hero-lead-card .lead-title { font-family: var(--hub-display); font-size: 26px; line-height: 1.15; margin: 6px 0; }
.hero-lead-card .lead-title a { color: var(--ink); }
.hero-lead-card .lead-meta { color: var(--muted); font-size: 13px; margin-bottom: 10px; }
.group-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; cursor: pointer; list-style: none; padding: 8px 0; border-bottom: 1px dashed var(--line-strong); margin-top: 18px; }
.group-head::-webkit-details-marker { display: none; }
.group-head h3 { margin: 0; font-size: 19px; }
.group-head .count { color: var(--muted); font-size: 12px; }
.project-group[open] .group-head { border-bottom-style: solid; }
.project-group .hub-grid { margin-top: 12px; }
.card-head .spacer { flex: 1; }
.icon-btn { border: 1px solid var(--line); background: var(--panel); border-radius: 7px; cursor: pointer; padding: 3px 7px; font-size: 13px; color: var(--muted); line-height: 1.2; }
.icon-btn:hover { border-color: var(--accent); color: var(--accent-strong); }
.icon-btn.pinned { color: var(--amber); border-color: #efd4ac; background: var(--amber-soft); }
.card-menu { position: relative; }
.card-menu > summary { list-style: none; cursor: pointer; }
.card-menu > summary::-webkit-details-marker { display: none; }
.card-menu .menu-list { position: absolute; right: 0; top: 32px; z-index: 15; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 10px; box-shadow: var(--shadow); padding: 6px; min-width: 190px; display: flex; flex-direction: column; gap: 2px; }
.card-menu .menu-list a, .card-menu .menu-list button { text-align: left; padding: 7px 9px; border-radius: 6px; border: 0; background: transparent; cursor: pointer; font-size: 13px; color: var(--ink-soft); }
.card-menu .menu-list a:hover, .card-menu .menu-list button:hover { background: var(--panel-2); color: var(--accent-strong); text-decoration: none; }
.sparkline { display: inline-flex; align-items: flex-end; gap: 2px; height: 18px; vertical-align: middle; }
.sparkline span { width: 4px; background: var(--accent); opacity: .55; border-radius: 1px; display: block; }
.peek-backdrop, .palette-backdrop { position: fixed; inset: 0; background: rgba(20,28,33,.35); z-index: 55; }
.peek-panel { position: fixed; top: 0; right: 0; width: min(480px, 94vw); height: 100%; overflow: auto; background: var(--panel); border-left: 1px solid var(--line-strong); box-shadow: -12px 0 40px rgba(16,24,40,.18); z-index: 56; padding: 20px 22px 40px; }
.peek-panel h2 { margin: 0 0 4px; font-size: 24px; }
.peek-panel .peek-close { position: sticky; top: 0; float: right; z-index: 2; }
.peek-panel .peek-meta { color: var(--muted); font-size: 13px; margin-bottom: 12px; }
.peek-panel .peek-section { margin-top: 14px; }
.peek-panel .peek-section h4 { margin: 0 0 5px; font-size: 13px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
.palette-backdrop { z-index: 65; background: rgba(20,28,33,.28); padding: 10vh 16px 0; }
.palette-box { width: min(640px, 100%); margin: 0 auto; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 14px; box-shadow: 0 24px 60px rgba(16,24,40,.25); overflow: hidden; }
.palette-head { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--line); }
.palette-head input { border: 0; min-height: 40px; font-size: 16px; padding: 4px 2px; outline: none; box-shadow: none; }
.palette-head input:focus { border: 0; outline: none; }
.palette-head kbd, .palette-foot kbd { font: 11px var(--mono); border: 1px solid var(--line); border-radius: 5px; padding: 2px 6px; color: var(--muted); background: var(--panel-2); }
.palette-results { max-height: 52vh; overflow: auto; padding: 6px; }
.palette-item { display: flex; align-items: baseline; gap: 9px; width: 100%; text-align: left; border: 0; background: transparent; border-radius: 8px; padding: 9px 10px; cursor: pointer; color: var(--ink); }
.palette-item:hover, .palette-item.active { background: var(--accent-soft); }
.palette-item .palette-type { flex: 0 0 92px; font-size: 10.5px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 700; }
.palette-item .palette-title { font-weight: 600; }
.palette-item .palette-sub { color: var(--muted); font-size: 12px; margin-left: auto; text-align: right; }
.palette-recent { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 12px 0; }
.palette-recent button { border: 1px solid var(--line); background: var(--panel-2); border-radius: 999px; padding: 3px 9px; cursor: pointer; font-size: 12px; color: var(--ink-soft); }
.palette-foot { display: flex; justify-content: space-between; gap: 8px; padding: 8px 14px; border-top: 1px solid var(--line); color: var(--muted); font-size: 11.5px; }
.hub-toast { display: flex; align-items: center; gap: 12px; }
.hub-toast .toast-btn { border: 1px solid rgba(255,255,255,.45); background: transparent; color: #fff; border-radius: 6px; padding: 3px 9px; cursor: pointer; font: inherit; font-weight: 600; }
.hub-toast .toast-btn:hover { background: rgba(255,255,255,.14); }
.month-head { margin: 22px 0 4px; padding-bottom: 4px; border-bottom: 1px dashed var(--line-strong); font-family: var(--hub-display); font-size: 18px; color: var(--ink-soft); }
.event-list.compact .event-card { padding: 8px 11px; margin: 6px 0; }
.event-list.compact .event-card .excerpt { display: none; }
.event-list.compact .event-card .meta h3 { font-size: 13.5px; }
.density-toggle { display: inline-flex; gap: 4px; }
.timeline-controls .check { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; padding: 7px 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel-2); }
.timeline-controls .check input { width: 15px; height: 15px; margin: 0; accent-color: var(--accent); }
.chart-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.chart-head h2 { margin: 0; }
.chart-head .field { display: flex; align-items: center; gap: 6px; margin: 0; }
.chart-head .field label { margin: 0; font-size: 12px; white-space: nowrap; }
.tl-chart[hidden] { display: none; }
.tl-chart .chart { overflow-x: auto; }
.tl-chart .chart svg { display: block; }
@media (max-width: 720px) {
  .tl-chart .chart svg { min-width: 920px; }
}
.work-facts { display: grid; gap: 10px; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
@media (max-width: 800px) { .work-facts { grid-template-columns: 1fr; } }
.checklist-items { margin: 6px 0 0; padding: 0; list-style: none; }
.checklist-items li { display: flex; gap: 6px; align-items: flex-start; flex-wrap: wrap; margin: 4px 0; font-size: 13px; }
.hot-files-grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
.hot-file { background: var(--panel-2); border: 1px solid var(--line); border-radius: 10px; padding: 9px 11px; min-width: 0; }
.hot-file-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 2px; }
.hot-file-head .mono { overflow-wrap: anywhere; }
.file-graph-layout { margin-top: 8px; }
.file-graph-shell { background: var(--panel-2); border: 1px solid var(--line); border-radius: 10px; padding: 6px; overflow-x: auto; min-width: 0; }
.file-graph-shell svg { display: block; width: 100%; height: auto; max-height: 360px; }
.file-graph-shell .file-edge { stroke: var(--accent); }
.file-graph-shell .file-node { transition: opacity .12s ease; }
.file-graph-shell .node-dim { opacity: .18; }
.file-graph-shell .edge-dim { opacity: .08; }
.file-graph-shell .file-label { font-size: 10px; fill: var(--ink-soft); pointer-events: none; }
@media (max-width: 720px) { .file-graph-shell svg { min-width: 640px; } }
.contributors-grid { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: start; }
.contributor-founder { display: flex; gap: 12px; align-items: center; background: var(--panel-2); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; }
.contributor-founder-body { min-width: 0; }
.contributor-founder-body h3 { font-size: 17px; }
.contributor-avatar { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 1px solid var(--line); flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; }
.contributor-avatar.lg { width: 64px; height: 64px; }
.contributor-avatar.md { width: 44px; height: 44px; }
.contributor-avatar.fallback { color: #fff; font-weight: 700; font-size: 13px; border-color: transparent; }
.contributor-avatar.fallback.lg { font-size: 22px; }
.contributor-avatar.fallback.md { font-size: 16px; }
.contributor-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 9px; }
.contributor-row { display: grid; grid-template-columns: 28px 36px minmax(0, 1fr) auto; gap: 8px; align-items: center; }
.contributor-row .rank { color: var(--muted); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.contributor-row .who { min-width: 0; overflow-wrap: anywhere; }
.contributor-row .bar { margin-top: 4px; height: 6px; border-radius: 99px; background: var(--bg-soft); overflow: hidden; max-width: 280px; }
.contributor-row .bar span { display: block; height: 100%; background: var(--accent); border-radius: 99px; }
.contributor-row .count { color: var(--muted); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.contributor-strip { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin: 16px 0 8px; }
.contributor-strip-who { display: flex; align-items: center; gap: 10px; min-width: 0; }
.contributor-strip-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.contributor-mini { display: inline-flex; align-items: center; }
.contributor-mini .contributor-avatar { margin-left: -6px; border: 2px solid var(--panel); width: 30px; height: 30px; font-size: 11px; }
.contributor-mini .contributor-avatar:first-child { margin-left: 0; }
@media (max-width: 800px) {
  .contributors-grid { grid-template-columns: 1fr; }
  .contributor-row { grid-template-columns: 24px 32px minmax(0, 1fr); }
  .contributor-row .count { grid-column: 3; justify-self: start; }
  .contributor-strip { align-items: flex-start; }
}
mark { background: #fde68a; color: var(--ink); border-radius: 2px; padding: 0 1px; }
.recent-searches { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: -6px 0 12px; }
.recent-searches button { border: 1px solid var(--line); background: var(--panel-2); border-radius: 999px; padding: 3px 9px; cursor: pointer; font-size: 12px; color: var(--ink-soft); }
.search-hint { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 8px; }
.result-item.active { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-soft), var(--shadow); }
.suggestion-chips { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.suggestion-chips button { border: 1px solid var(--line); background: var(--panel-2); border-radius: 999px; padding: 3px 9px; cursor: pointer; font-size: 12px; color: var(--ink-soft); }
.issue-groups { display: flex; gap: 8px; flex-wrap: wrap; margin: 10px 0 0; }
.issue-group { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); border-radius: 8px; padding: 5px 9px; background: var(--panel-2); font-size: 12.5px; }
.highlights { margin: 8px 0 12px; }
.highlights li { margin: 4px 0; }
.mini-bars { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 4px; }
.mini-bar-row { display: grid; grid-template-columns: minmax(120px, 190px) 1fr 28px; gap: 8px; align-items: center; font-size: 12.5px; }
.mini-bar-row .track { height: 9px; background: var(--bg-soft); border-radius: 99px; overflow: hidden; }
.mini-bar-row .fill { height: 100%; background: var(--accent); border-radius: 99px; opacity: .85; }
.mini-bar-row .num { text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; }
.archive-table td[data-label]::before { display: none; }
.triage-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; align-items: start; }
.triage-col { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; box-shadow: var(--shadow); }
.triage-col h3 { margin: 0 0 4px; font-size: 17px; }
.triage-col .triage-count { color: var(--muted); font-size: 11.5px; text-transform: uppercase; letter-spacing: .05em; font-weight: 700; }
.triage-col .attention-item { border-bottom: 1px solid var(--line); }
.triage-col .attention-item:last-child { border-bottom: 0; }
.hero-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.hero-row .spacer { flex: 1; }
.peek-trigger { cursor: pointer; }
.peek-trigger:hover { text-decoration: underline; text-underline-offset: 2px; }
@media (max-width: 900px) { .triage-grid { grid-template-columns: 1fr; } }
@media (max-width: 760px) {
  .archive-table thead { display: none; }
  .archive-table, .archive-table tbody, .archive-table tr, .archive-table td { display: block; width: 100%; }
  .archive-table tr { border: 1px solid var(--line); border-radius: 12px; margin: 10px 0; padding: 10px 12px; background: var(--panel); box-shadow: var(--shadow); }
  .archive-table td { border: 0; padding: 4px 0; }
  .archive-table td[data-label]::before { content: attr(data-label) ": "; display: inline; color: var(--muted); font-size: 11px; text-transform: uppercase; letter-spacing: .04em; font-weight: 700; }
  .archive-table td.archive-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .palette-box { margin-top: 0; }
  .peek-panel { width: 100vw; }
}
/* v1.3.1 calm visual reset: consistent sans type, tighter hierarchy, no newspaper look */
html, body { max-width: 100%; overflow-x: hidden; }
body { overflow-wrap: anywhere; }
input[type="search"]::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; }
header.top h1, h2, h3, .hero-question, .hero-lead-card .lead-title, .group-head h3, .month-head, .peek-panel h2 {
  font-family: var(--font); letter-spacing: -0.01em;
}
header.top { background: var(--panel); }
.top-inner { padding-top: 14px; }
header.top h1 { font-size: 21px; font-weight: 700; }
header.top .subtitle { font-size: 12.5px; }
main { padding: 18px 0 48px; }
h2 { font-size: 16px; margin: 22px 0 8px; }
h3 { font-size: 14.5px; }
.hero-question { font-size: 20px; font-weight: 700; line-height: 1.25; }
.hero-lead-card { padding: 14px 16px; margin-bottom: 12px; border-left-width: 4px; border-radius: 12px; }
.hero-lead-card .lead-kicker { font-size: 10.5px; }
.hero-lead-card .lead-title { font-size: 17px; line-height: 1.35; margin: 4px 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hero-lead-card .lead-meta { font-size: 12.5px; margin-bottom: 8px; }
.hero-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.welcome-panel { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 10px 14px; margin-bottom: 12px; border-left-width: 4px; }
.welcome-panel h2 { margin: 0 0 2px; font-size: 15px; }
.welcome-panel p { margin: 0; font-size: 12.5px; }
.welcome-panel .actions { margin-top: 0; }
.welcome-panel ul { display: none; }
.card, .section-card { padding: 13px 14px; border-radius: 11px; }
.card.metric { padding: 12px 14px; }
.card.metric .n { font-size: 22px; }
.kv-grid { gap: 6px; }
.kv { padding: 7px 9px; }
.kv .n { font-size: 17px; }
.badge.status-active, .badge.status-paused, .badge.status-archived {
  border-radius: 999px; text-transform: none; letter-spacing: 0; font-size: 11px; padding: 2px 8px;
}
.thread-text.clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.thread-text, .lead-title, .result-item h3, .event-card h3, .project-card h3 { overflow-wrap: anywhere; }
.triage-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 10px; }
.triage-tab { cursor: pointer; border: 1px solid var(--line-strong); background: var(--panel); border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 600; color: var(--ink-soft); }
.triage-tab:hover { border-color: var(--accent); color: var(--accent-strong); }
.triage-tab.active { background: var(--accent); border-color: var(--accent); color: #fff; }
.triage-panel { background: var(--panel); border: 1px solid var(--line); border-radius: 11px; box-shadow: var(--shadow); padding: 6px 14px; }
.triage-panel .attention-item { padding: 10px 0; }
.triage-panel .thread-text { font-size: 14px; font-weight: 500; line-height: 1.45; }
.triage-more { margin: 4px 0 8px; }
.triage-panel .briefing-actions .btn { min-height: 30px; padding: 4px 9px; font-size: 12px; }
.project-group .hub-grid { grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); }
.project-card { padding: 12px 14px; gap: 6px; min-width: 0; }
.project-card > *, .project-card .card-head > *, .project-card .last-handoff { min-width: 0; }
.project-card .card-head { gap: 6px; }
.project-card .card-head h3 { font-size: 15px; flex: 1; min-width: 0; }
.project-card .last-handoff { padding: 6px 9px; font-size: 12px; }
.project-card .last-handoff .lh-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.group-head { margin-top: 14px; padding: 6px 0; border-bottom: 1px solid var(--line); }
.group-head h3 { font-size: 15.5px; }
.project-group .hub-grid { margin-top: 8px; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); }
.project-card .card-head h3 { overflow-wrap: break-word; word-break: normal; }
.project-card .actions { margin-top: 2px; }
.project-card .actions .btn { min-height: 32px; padding: 4px 10px; }
.icon-btn { padding: 2px 6px; font-size: 12px; }
.health-store { padding: 10px 12px; margin: 8px 0; }
.health-store .meta { margin-bottom: 2px; }
.health-store .action-row .btn { min-height: 30px; padding: 4px 9px; font-size: 12px; }
details.tech-details { margin-top: 6px; }
details.tech-details > summary { font-size: 12px; }
.result-item { padding: 9px 12px; margin: 6px 0; }
.result-item h3 { font-size: 13.5px; font-weight: 600; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.result-item p { font-size: 12.5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.event-card { padding: 10px 12px; margin: 7px 0; }
.event-card .meta h3 { font-size: 14px; }
.event-card .excerpt { font-size: 12.5px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.month-head { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); border-bottom: 1px solid var(--line); margin: 16px 0 4px; padding-bottom: 5px; }
.period-nav { align-items: center; gap: 6px; }
.period-nav select, #periodSelect, .period-nav #periodSelect { min-width: 0 !important; width: 370px; max-width: 100%; }
.period-nav .spacer { display: none; }
.graph-shell { padding: 4px; }
.graph-shell svg { width: 100%; height: auto; max-height: 430px; }
.graph-shell .node-label { font-size: 11px; }
.claims .claim-card, .decision-item { padding: 10px 13px; }
.claim-card .meta h3 { font-size: 14px; }
.archive-table td, .archive-table th { padding: 8px 9px; font-size: 12.5px; }
.archive-table th { white-space: nowrap; }
.archive-table td[data-label="Suggestion"] { min-width: 170px; }
#projectPickerToolbar select { max-width: 100%; }
.project-view .hero-lead-card { padding: 13px 15px; }
.project-view .hero-lead-card .lead-title { font-size: 20px; -webkit-line-clamp: 1; }
.project-view .section-card { padding: 11px 13px; }
.project-view .thread-card .thread-text { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.peek-panel { padding: 16px 18px 30px; }
.peek-panel h2 { font-size: 19px; line-height: 1.3; }
.palette-box { border-radius: 12px; }
@media (max-width: 720px) {
  header.top h1 { font-size: 19px; }
  .hero-question { font-size: 18px; }
  .hero-lead-card .lead-title { font-size: 15.5px; }
  .project-group .hub-grid { grid-template-columns: minmax(0, 1fr); }
  .project-card .card-head h3 { flex: 1 1 100%; }
  .project-card .card-head { flex-wrap: wrap; }
  .hub-toolbar .field, .hub-toolbar .field.grow { min-width: 0; flex: 1 1 100%; }
  .hub-toolbar .field select, .hub-toolbar .field input { max-width: 100%; }
  .period-nav select, #periodSelect, .period-nav #periodSelect { width: 100%; }
  .triage-panel { padding: 4px 11px; }
}
/* v0.2.5 workbench polish: flatter surfaces, stronger page hierarchy, quieter chrome */
header.top h1 { font-size: 23px; letter-spacing: -0.02em; }
.hub-section-head h2, .chart-panel h2 { font-size: 17px; font-weight: 700; }
.card, .section-card, .event-card, .result-item, .claim-card, .health-store, .triage-panel, .welcome-panel, .hero-lead-card { box-shadow: none; }
.project-card:hover { box-shadow: 0 1px 2px rgba(16,24,40,.05); }
.badge { font-weight: 500; }
.thread-text { line-height: 1.5; }
.hub-toolbar { border-radius: 11px; }
@media (max-width: 720px) {
  header.top h1 { font-size: 21px; }
  .hub-section-head h2, .chart-panel h2 { font-size: 16px; }
}
/* v0.2.8 note viewer + project work map */
.note-backdrop { position: fixed; inset: 0; background: rgba(20,28,33,.42); z-index: 70; }
.note-modal { position: fixed; z-index: 71; top: 50%; left: 50%; transform: translate(-50%, -50%); width: min(940px, 94vw); max-height: 88vh; display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line-strong); border-radius: 14px; box-shadow: 0 24px 70px rgba(16,24,40,.28); overflow: hidden; }
.note-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 16px 20px 12px; border-bottom: 1px solid var(--line); }
.note-head-main { min-width: 0; }
.note-kicker { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); font-weight: 700; }
.note-head h2 { margin: 4px 0 0; font-size: 20px; line-height: 1.25; overflow-wrap: anywhere; }
.note-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; flex: 0 0 auto; }
.note-actions { display: flex; gap: 6px; flex-wrap: wrap; }
.note-body-wrap { display: grid; grid-template-columns: 200px minmax(0, 1fr); overflow: auto; flex: 1 1 auto; min-height: 0; }
.note-toc { border-right: 1px solid var(--line); padding: 14px 12px; position: sticky; top: 0; align-self: start; max-height: 100%; overflow: auto; }
.note-toc .toc-title { font-size: 10.5px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); font-weight: 700; margin-bottom: 6px; }
.note-toc button { display: block; width: 100%; text-align: left; border: 0; background: transparent; padding: 4px 6px; border-radius: 6px; cursor: pointer; color: var(--ink-soft); font-size: 12.5px; line-height: 1.35; }
.note-toc button:hover { background: var(--panel-2); color: var(--accent-strong); }
.note-toc button.toc-h3 { padding-left: 16px; font-size: 12px; color: var(--muted); }
.note-prose { padding: 16px 22px 26px; min-width: 0; font-size: 14px; line-height: 1.6; }
.note-prose h1 { font-size: 22px; margin: 0 0 10px; line-height: 1.25; }
.note-prose h2 { font-size: 17px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 1px solid var(--line); }
.note-prose h3 { font-size: 15px; margin: 16px 0 6px; }
.note-prose p { margin: 8px 0; }
.note-prose ul, .note-prose ol { margin: 8px 0; padding-left: 22px; }
.note-prose li { margin: 4px 0; }
.note-prose li.md-task { list-style: none; display: flex; gap: 7px; align-items: flex-start; margin-left: -18px; }
.note-prose .md-check { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; flex: 0 0 auto; margin-top: 3px; border: 1px solid var(--line-strong); border-radius: 4px; font-size: 11px; color: var(--accent-strong); background: var(--panel-2); }
.note-prose .md-check.checked { background: var(--accent-soft); border-color: var(--accent); }
.note-prose pre { background: var(--panel-2); border: 1px solid var(--line); border-radius: 9px; padding: 11px 12px; overflow: auto; font: 12px/1.5 var(--mono); white-space: pre-wrap; }
.note-prose pre code { border: 0; background: transparent; padding: 0; }
.note-prose blockquote { margin: 10px 0; padding: 6px 12px; border-left: 3px solid var(--accent); background: var(--panel-2); color: var(--ink-soft); border-radius: 0 8px 8px 0; }
.note-prose hr { border: 0; border-top: 1px solid var(--line); margin: 18px 0; }
.note-prose .md-table-wrap { overflow-x: auto; margin: 10px 0; }
.note-prose table { width: 100%; border-collapse: collapse; font-size: 13px; }
.note-prose th, .note-prose td { border: 1px solid var(--line); padding: 6px 9px; text-align: left; vertical-align: top; }
.note-prose th { background: var(--panel-2); }
.note-prose a { color: var(--accent-strong); text-decoration: underline; text-underline-offset: 2px; }
.note-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 20px; border-top: 1px solid var(--line); background: var(--panel-2); }
.note-nav { display: flex; gap: 6px; flex-wrap: wrap; }
@media (max-width: 760px) {
  .note-modal { top: 0; left: 0; transform: none; width: 100vw; max-height: none; height: 100vh; border-radius: 0; border: 0; }
  .note-body-wrap { grid-template-columns: 1fr; }
  .note-toc { position: static; border-right: 0; border-bottom: 1px solid var(--line); max-height: none; }
  .note-head { padding: 12px 14px 10px; }
  .note-prose { padding: 14px 14px 22px; }
  .note-foot { padding: 10px 14px; }
}
.workmap-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 14px; }
.workmap-panel { background: var(--panel-2); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; min-width: 0; }
.wm-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.wm-title { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 700; }
.wm-heatmap { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 12px); gap: 3px; overflow-x: auto; padding-bottom: 2px; }
.wm-cell { width: 12px; height: 12px; border-radius: 3px; background: var(--bg-soft); border: 1px solid var(--line); display: inline-block; }
.wm-cell.lvl-1 { background: #cdeae5; border-color: #b5ddd6; }
.wm-cell.lvl-2 { background: #8fd2c8; border-color: #78c3b8; }
.wm-cell.lvl-3 { background: #4fb0a3; border-color: #3d9d91; }
.wm-cell.lvl-4 { background: #0f766e; border-color: #0b5a54; }
.wm-cell.future { opacity: .25; }
.wm-legend { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-top: 8px; font-size: 11px; color: var(--muted); }
.wm-legend .spacer { flex: 1; }
.wm-thread-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.wm-thread-list li { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; }
.wm-deliveries { margin-top: 12px; }
@media (max-width: 800px) { .workmap-grid { grid-template-columns: 1fr; } }
/* v0.2.9 workbench shell: rail escuro, topbar, tokens do mockup aprovado */
:root {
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
.wb-brand-mark { width: 29px; height: 29px; border-radius: 5px; background: var(--accent); display: grid; place-items: center; flex: 0 0 auto; color: #fff; }
.wb-brand-mark svg { width: 17px; height: 17px; }
.wb-brand-name { font-family: var(--hub-display); font-size: 16px; font-weight: 600; line-height: 1.1; letter-spacing: .02em; }
.wb-brand-sub { display: block; font-size: 10.5px; color: var(--rail-muted); line-height: 1.25; }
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
.wb-workspace { margin-left: 226px; min-width: 0; }
.wb-rail-backdrop { position: fixed; inset: 0; z-index: 35; background: rgba(9,15,20,.42); }
.wb-topbar { position: sticky; top: 0; z-index: 30; display: flex; align-items: center; gap: 14px; height: 56px; padding: 0 24px; background: color-mix(in srgb, var(--panel) 88%, transparent); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); }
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
.wb-foot { border-top: 1px solid var(--line); background: var(--panel); padding: 13px 24px; color: var(--muted); font-size: 11.5px; }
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
/* Workbench visual polish over the existing hub components */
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
.hub-toolbar { background: var(--panel); border: 1px solid var(--line); border-radius: 9px; box-shadow: none; padding: 10px 14px; }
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
/* Project workbench tabs */
.wb-tabs { display: flex; gap: 2px; flex-wrap: wrap; border-bottom: 1px solid var(--line); margin: 12px 0 14px; }
.wb-tab { border: 0; background: transparent; padding: 8px 10px; border-bottom: 2px solid transparent; border-radius: 0; font-size: 12.5px; font-weight: 600; color: var(--muted); cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
.wb-tab:hover { color: var(--ink); }
.wb-tab.active { color: var(--accent-strong); border-bottom-color: var(--accent); }
.wb-tab-count { font: 10.5px/1 var(--mono); background: var(--panel-2); border: 1px solid var(--line); border-radius: 4px; padding: 2px 5px; color: var(--muted); }
.wb-tab.active .wb-tab-count { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-strong); }
.wb-panel[hidden] { display: none !important; }
.wb-panel > .hub-section-head:first-child { margin-top: 0; }
@media (max-width: 720px) {
  .hero-question { font-size: 21px; }
  .hero-lead-card { padding: 14px 15px; }
  .hero-lead-card .lead-title { font-size: 17px; }
  .wb-page .two-col { grid-template-columns: 1fr; }
}
@media print {
  header.top, footer.foot, .toolbar, .filter-chips, .load-more, .mode-toggle, .actions, .briefing-actions, .peek-panel, .peek-backdrop, .palette-backdrop, .note-backdrop, .note-modal, .wb-rail, .wb-topbar, .wb-bottom-nav, .wb-rail-backdrop { display: none !important; }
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
function showToast(message, kind, ms, action) {
  const el = getToast();
  el.innerHTML = "";
  const span = document.createElement("span");
  span.textContent = message;
  el.appendChild(span);
  if (action && action.label) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-btn";
    btn.textContent = action.label;
    btn.addEventListener("click", () => {
      clearTimeout(showToast._t);
      el.hidden = true;
      action.onClick();
    });
    el.appendChild(btn);
  }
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
    else showToast("Copy failed. Select the text and copy it manually.", "error", 4200);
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
function hubPost(endpoint, body) {
  return fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
    .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
    .then(({ ok, data }) => { if (!ok) throw new Error((data && data.error) || "Action failed"); return data; });
}
function toggleHubMode() {
  const next = document.documentElement.dataset.hubMode === "advanced" ? "simple" : "advanced";
  document.documentElement.dataset.hubMode = next;
  try { localStorage.setItem("hubMode", next); } catch (e) {}
  setParam("mode", next === "advanced" ? "advanced" : "");
  syncModeButton();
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
  btn.textContent = dark ? "Light" : "Dark";
  btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
}
function toggleWbTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  if (next === "dark") document.documentElement.dataset.theme = "dark";
  else document.documentElement.removeAttribute("data-theme");
  try { localStorage.setItem("hubTheme", next); } catch (e) {}
  setParam("theme", next === "dark" ? "dark" : "");
  syncWbThemeBtn();
}
function syncModeButton() {
  const modeBtn = document.getElementById("hubModeToggle");
  if (!modeBtn) return;
  const advanced = document.documentElement.dataset.hubMode === "advanced";
  modeBtn.textContent = advanced ? "Simple view" : "Advanced view";
  modeBtn.setAttribute("aria-pressed", advanced ? "true" : "false");
  modeBtn.title = advanced ? "Switch to the simpler view" : "Show more tools and details";
}
function runHubAction(action, payload, button) {
  if (!canUseServerActions()) {
    showToast("One-click actions need the local hub. Start it with: node hub.mjs serve", "", 5200);
    return Promise.resolve(false);
  }
  const data = payload || {};
  if (action === "archive" || action === "reactivate") {
    const who = data.name ? '"' + data.name + '"' : "this project";
    const q = action === "archive"
      ? "Archive " + who + "? This only hides it from the main list. No files will be deleted."
      : "Reactivate " + who + " and show it as active again?";
    if (!confirm(q)) return Promise.resolve(false);
  }
  if (action === "claim-done") {
    const who = data.task ? '"' + data.task + '"' : "this edit";
    if (!confirm("Mark " + who + " as done? This only changes its claim status.")) return Promise.resolve(false);
  }
  const oldText = button ? button.textContent : "";
  if (button) { button.disabled = true; button.textContent = action === "update" ? "Updating..." : action === "refresh-contributors" ? "Syncing..." : "Working..."; }
  let endpoint = "/api/archive";
  let body = { key: data.key, archived: action === "archive" };
  if (action === "update") { endpoint = "/api/update"; body = data.key ? { key: data.key } : {}; }
  else if (action === "claim-done") { endpoint = "/api/claim"; body = { key: data.key, file: data.file }; }
  else if (action === "refresh-contributors") { endpoint = "/api/contributors"; body = { refresh: true }; }
  else if (action === "topic-done" || action === "topic-snooze" || action === "topic-restore") {
    endpoint = "/api/topic";
    body = { gid: data.gid, action: action === "topic-done" ? "done" : action === "topic-snooze" ? "snooze" : "restore" };
  } else if (action === "pin" || action === "unpin") {
    endpoint = "/api/project";
    body = { key: data.key, pinned: action === "pin" };
  }
  return hubPost(endpoint, body)
    .then((result) => {
      if (action === "archive" || action === "reactivate") {
        const who = data.name ? '"' + data.name + '"' : "Project";
        const archiveUndo = () => hubPost("/api/archive", { key: data.key, archived: action !== "archive" }).then(() => location.reload()).catch(() => location.reload());
        showToast(action === "archive" ? "Archived " + who + "." : "Reactivated " + who + ".", "success", 6000, { label: "Undo", onClick: archiveUndo });
        setTimeout(() => location.reload(), 6200);
        return true;
      }
      if (action === "topic-done" || action === "topic-snooze") {
        const label = action === "topic-done" ? "Topic marked done." : "Topic snoozed for 7 days.";
        const undo = () => hubPost("/api/topic", { gid: data.gid, action: "restore" }).then(() => location.reload()).catch(() => location.reload());
        showToast(label, "success", 5500, { label: "Undo", onClick: undo });
        setTimeout(() => location.reload(), 5700);
        return true;
      }
      if (action === "topic-restore") {
        showToast("Topic restored.", "success", 1200);
        setTimeout(() => location.reload(), 500);
        return true;
      }
      if (action === "claim-done") {
        showToast("Edit marked done.", "success", 1400);
        setTimeout(() => location.reload(), 500);
        return true;
      }
      if (action === "refresh-contributors") {
        showToast(result && result.totalContributors ? "Contributors refreshed (" + result.totalContributors + ")." : "Contributors refreshed.", "success", 1800);
        setTimeout(() => location.reload(), 700);
        return true;
      }
      showToast(action === "update" ? (data.key ? "Project pages updated." : "Everything is up to date.") : action === "pin" ? "Project pinned." : "Project unpinned.", "success", 1600);
      setTimeout(() => location.reload(), 500);
      return true;
    })
    .catch((error) => {
      if (button) { button.disabled = false; button.textContent = oldText; }
      showToast("Could not complete the action: " + (error && error.message ? error.message : error), "error", 5200);
      return false;
    });
}
function renameProject(button, key, currentName) {
  if (!canUseServerActions()) {
    showToast("Renaming needs the local hub. Start it with: node hub.mjs serve", "", 5200);
    return;
  }
  const name = prompt("Project name", currentName || "");
  if (name === null) return;
  if (button) button.disabled = true;
  hubPost("/api/project", { key: key, displayName: name })
    .then(() => { showToast("Project renamed.", "success", 900); setTimeout(() => location.reload(), 500); })
    .catch((error) => {
      if (button) button.disabled = false;
      showToast("Could not rename: " + (error && error.message ? error.message : error), "error", 5200);
    });
}
function openPeek(data) {
  const backdrop = document.getElementById("peekBackdrop");
  const panel = document.getElementById("peekPanel");
  const body = document.getElementById("peekBody");
  if (!backdrop || !panel || !body || !data) return;
  const title = escHtml(data.title || "");
  const subtitle = escHtml(data.subtitle || "");
  const meta = escHtml(data.meta || "");
  body.innerHTML = '<h2>' + title + '</h2>' + (subtitle ? '<div class="peek-meta">' + subtitle + (meta ? " · " + meta : "") + '</div>' : meta ? '<div class="peek-meta">' + meta + '</div>' : "") + (data.bodyHtml || "");
  backdrop.hidden = false;
  panel.hidden = false;
  document.body.style.overflow = "hidden";
  const closeBtn = document.getElementById("peekClose");
  if (closeBtn) closeBtn.focus();
}
function closePeek() {
  const backdrop = document.getElementById("peekBackdrop");
  const panel = document.getElementById("peekPanel");
  if (backdrop) backdrop.hidden = true;
  if (panel) panel.hidden = true;
  document.body.style.overflow = "";
}
function openPalette() {
  const el = document.getElementById("hubPalette");
  if (!el) return;
  el.hidden = false;
  const input = document.getElementById("hubPaletteInput");
  if (input) { input.value = ""; input.focus(); }
  window.__hubPaletteRender("");
  document.body.style.overflow = "hidden";
}
function closePalette() {
  const el = document.getElementById("hubPalette");
  if (el) el.hidden = true;
  document.body.style.overflow = "";
}
let __hubNotesPromise = null;
let __hubNoteCurrent = null;
let __hubNoteReturnFocus = null;
function loadHubNotes() {
  if (window.HUB_NOTES) return Promise.resolve(window.HUB_NOTES);
  if (__hubNotesPromise) return __hubNotesPromise;
  __hubNotesPromise = new Promise(function (resolve, reject) {
    const s = document.createElement("script");
    s.src = "notes-data.js";
    s.async = true;
    s.onload = function () { resolve(window.HUB_NOTES || {}); };
    s.onerror = function () { __hubNotesPromise = null; reject(new Error("Could not load notes-data.js")); };
    document.head.appendChild(s);
  });
  return __hubNotesPromise;
}
function noteHrefTarget(href, base) {
  const rawClean = String(href || "").split("#")[0].split("?")[0].trim();
  if (!rawClean || /^(?:https?:|mailto:|data:|javascript:)/i.test(rawClean)) return null;
  let decoded = rawClean;
  try { decoded = decodeURIComponent(rawClean); } catch (e) {}
  const explicitRel = /^\\.\\.?\\//.test(decoded);
  const rawParts = decoded.replace(/\\\\/g, "/").split("/").filter(function (p) { return p && p !== "."; });
  const parts = [];
  for (const part of rawParts) {
    if (part === "..") { parts.pop(); continue; }
    parts.push(part);
  }
  if (!parts.length) return null;
  if (base && base.project) {
    const dir = base.file && base.file.indexOf("/") >= 0 ? base.file.split("/").slice(0, -1) : [];
    if (!explicitRel || decoded.indexOf("./") === 0) return { project: base.project, file: dir.concat(parts).join("/") };
    if (parts.length >= 2) return { project: parts[0], file: parts.slice(1).join("/") };
    return { project: base.project, file: parts[0] };
  }
  if (parts.length >= 2) return { project: parts[0], file: parts.slice(1).join("/") };
  return null;
}
function trapNoteFocus(ev, modal) {
  const focusables = Array.prototype.slice.call(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
}
function closeHubNote() {
  const modal = document.getElementById("noteModal");
  const backdrop = document.getElementById("noteBackdrop");
  if (modal) modal.hidden = true;
  if (backdrop) backdrop.hidden = true;
  __hubNoteCurrent = null;
  document.body.style.overflow = "";
  if (__hubNoteReturnFocus && __hubNoteReturnFocus.focus) { try { __hubNoteReturnFocus.focus(); } catch (e) {} }
  __hubNoteReturnFocus = null;
}
function renderHubNote(note) {
  const modal = document.getElementById("noteModal");
  const backdrop = document.getElementById("noteBackdrop");
  const body = document.getElementById("noteBody");
  const tocEl = document.getElementById("noteToc");
  const metaEl = document.getElementById("noteMeta");
  const titleEl = document.getElementById("noteTitle");
  const actionsEl = document.getElementById("noteActions");
  const navEl = document.getElementById("noteNav");
  if (!modal || !body || !note) return;
  if (!__hubNoteReturnFocus) __hubNoteReturnFocus = document.activeElement;
  __hubNoteCurrent = { project: note.project, file: note.file };
  if (metaEl) metaEl.textContent = [note.kind === "manual" ? "Handoff note" : "Session summary", note.projectName || note.project, note.date ? fmtDate(note.date) : ""].filter(Boolean).join(" · ");
  if (titleEl) titleEl.textContent = note.title || note.file || "Note";
  body.innerHTML = note.html || '<p class="muted">This note is empty.</p>';
  const headings = Array.prototype.slice.call(body.querySelectorAll("h2, h3"));
  const toc = [];
  headings.forEach(function (h, i) {
    const id = "note-h-" + (i + 1);
    h.id = id;
    toc.push({ id: id, text: h.textContent || "", level: h.tagName.toLowerCase() });
  });
  if (tocEl) {
    if (toc.length >= 2) {
      tocEl.hidden = false;
      tocEl.innerHTML = '<div class="toc-title">On this note</div>' + toc.map(function (t) {
        return '<button type="button" class="toc-' + t.level + '" data-note-toc="' + escHtml(t.id) + '">' + escHtml(t.text) + '</button>';
      }).join("");
    } else {
      tocEl.hidden = true;
      tocEl.innerHTML = "";
    }
  }
  if (actionsEl) actionsEl.innerHTML = '<a class="btn sm" href="project.html?key=' + encodeURIComponent(note.project) + '">Open project page</a>';
  if (navEl) {
    const all = window.HUB_NOTES || {};
    const siblings = Object.keys(all).filter(function (k) { return all[k] && all[k].project === note.project; }).map(function (k) { return all[k]; }).sort(function (a, b) { return (Number(b.date) || 0) - (Number(a.date) || 0) || String(a.file).localeCompare(String(b.file)); });
    const idx = siblings.findIndex(function (n) { return n.file === note.file; });
    const nav = [];
    if (idx > 0) nav.push('<button type="button" class="btn sm" data-note-project="' + escHtml(siblings[idx - 1].project) + '" data-note-file="' + escHtml(siblings[idx - 1].file) + '">Newer note</button>');
    if (idx >= 0 && idx < siblings.length - 1) nav.push('<button type="button" class="btn sm" data-note-project="' + escHtml(siblings[idx + 1].project) + '" data-note-file="' + escHtml(siblings[idx + 1].file) + '">Older note</button>');
    navEl.innerHTML = nav.join("");
  }
  modal.hidden = false;
  if (backdrop) backdrop.hidden = false;
  document.body.style.overflow = "hidden";
  const closeBtn = document.getElementById("noteClose");
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}
function openHubNote(project, file) {
  const modal = document.getElementById("noteModal");
  if (!modal) return;
  if (typeof closePeek === "function") closePeek();
  if (!__hubNoteReturnFocus) __hubNoteReturnFocus = document.activeElement;
  const missing = function (message) {
    renderHubNote({ project: project, projectName: project, file: file, title: String(file || "Note").replace(/\\.md$/i, ""), date: 0, kind: "retro", html: '<p>' + message + '</p>' });
  };
  loadHubNotes().then(function (notes) {
    const note = notes && notes[project + "/" + file];
    if (note) { renderHubNote(note); return; }
    missing('This note could not be found in the generated notes data. Run <span class="mono">node hub.mjs build</span> to refresh the hub.');
  }).catch(function () {
    missing('Notes data could not be loaded. Keep <span class="mono">notes-data.js</span> next to the hub pages and run <span class="mono">node hub.mjs build</span> again.');
  });
}
function openHubNoteFromHref(href, base) {
  const target = noteHrefTarget(href, base);
  if (!target) return;
  openHubNote(target.project, target.file);
}
document.addEventListener("click", (ev) => {
  const tocBtn = ev.target.closest ? ev.target.closest("[data-note-toc]") : null;
  if (tocBtn) {
    ev.preventDefault();
    const heading = document.getElementById(tocBtn.dataset.noteToc || "");
    if (heading) heading.scrollIntoView({ block: "start" });
    return;
  }
  const noteOpenBtn = ev.target.closest ? ev.target.closest("[data-note-project][data-note-file]") : null;
  if (noteOpenBtn) {
    ev.preventDefault();
    openHubNote(noteOpenBtn.dataset.noteProject || "", noteOpenBtn.dataset.noteFile || "");
    return;
  }
  const noteLink = ev.target.closest ? ev.target.closest("a[href]") : null;
  if (noteLink) {
    const rawHref = noteLink.getAttribute("href") || "";
    const pathPart = rawHref.split("#")[0].split("?")[0];
    if (/\\.md$/i.test(pathPart) && !/^(?:https?:|mailto:)/i.test(rawHref)) {
      ev.preventDefault();
      const insideNote = Boolean(noteLink.closest("#noteBody"));
      openHubNoteFromHref(rawHref, insideNote ? __hubNoteCurrent : null);
      return;
    }
  }
  const copyBtn = ev.target.closest ? ev.target.closest("[data-copy]") : null;
  if (copyBtn) { ev.preventDefault(); copyWithButton(copyBtn, copyBtn.dataset.copy || ""); return; }
  const printBtn = ev.target.closest ? ev.target.closest("[data-print]") : null;
  if (printBtn) { ev.preventDefault(); window.print(); return; }
  const actionBtn = ev.target.closest ? ev.target.closest("[data-action]") : null;
  if (actionBtn) {
    ev.preventDefault();
    const action = actionBtn.dataset.action;
    let payload = { key: actionBtn.dataset.key || "" };
    if (action === "update") payload = actionBtn.dataset.key ? { key: actionBtn.dataset.key } : {};
    else if (action.startsWith("topic-")) payload = { gid: actionBtn.dataset.gid || "" };
    else if (action === "archive" || action === "reactivate") payload = { key: actionBtn.dataset.key || "", name: actionBtn.dataset.name || "" };
    else if (action === "claim-done") payload = { key: actionBtn.dataset.key || "", file: actionBtn.dataset.file || "", task: actionBtn.dataset.task || "" };
    else if (action === "refresh-contributors") payload = {};
    else if (action === "rename") { renameProject(actionBtn, actionBtn.dataset.key || "", actionBtn.dataset.name || ""); return; }
    else if (action === "toggle-mode") { toggleHubMode(); return; }
    else if (action === "peek") { try { openPeek(JSON.parse(actionBtn.dataset.peek || "{}")); } catch (e) {} return; }
    runHubAction(action, payload, actionBtn);
    return;
  }
  const openEl = ev.target.closest ? ev.target.closest("[data-open-href]") : null;
  if (openEl && !ev.target.closest("a,button,summary,input,select,textarea,label,details")) {
    location.href = openEl.dataset.openHref;
    return;
  }
  const peekEl = ev.target.closest ? ev.target.closest("[data-peek],[data-peek-kind]") : null;
  if (peekEl && !ev.target.closest("a,button,summary,input,select,textarea,label")) {
    if (peekEl.dataset.peekKind === "decision") {
      const textEl = peekEl.querySelector(".thread-text");
      const metaEl = peekEl.querySelector(".meta-row");
      const linkEl = peekEl.querySelector("a.small");
      const text = textEl ? textEl.textContent.trim() : "";
      const meta = metaEl ? metaEl.textContent.replace(/\\s+/g, " ").trim() : "";
      const href = linkEl ? linkEl.getAttribute("href") : "";
      openPeek({
        title: text,
        subtitle: meta,
        bodyHtml: '<div class="peek-section"><h4>Decision</h4><p>' + escHtml(text) + '</p></div><div class="peek-section"><h4>Source</h4><p class="small">' + escHtml(meta) + '</p></div><div class="action-row" style="margin-top:12px">' + (href ? '<a class="btn primary" href="' + escHtml(href) + '">Open note</a>' : "") + '</div>',
      });
    } else {
      try { openPeek(JSON.parse(peekEl.dataset.peek)); } catch (e) {}
    }
    return;
  }
});
document.addEventListener("keydown", (ev) => {
  if (document.body.classList.contains("wb-rail-open") && ev.key === "Escape") { ev.preventDefault(); closeWbRail(); return; }
  const noteModal = document.getElementById("noteModal");
  if (noteModal && !noteModal.hidden) {
    if (ev.key === "Escape") { ev.preventDefault(); closeHubNote(); return; }
    if (ev.key === "Tab") { trapNoteFocus(ev, noteModal); return; }
  }
  const palette = document.getElementById("hubPalette");
  if (palette && !palette.hidden) return;
  const target = ev.target;
  const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
  if (typing) return;
  if ((ev.key === "k" || ev.key === "K") && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); openPalette(); return; }
  if (ev.key === "/") { ev.preventDefault(); openPalette(); return; }
  if (ev.key === "?" ) { ev.preventDefault(); showToast("Shortcuts: Ctrl/Cmd + K or / quick jump · ? this help · Esc close panels", "", 5200); return; }
  if (ev.key === "Escape") { closePeek(); }
});
(function initHubCommon() {
  const modeBtn = document.getElementById("hubModeToggle");
  if (modeBtn) {
    syncModeButton();
    modeBtn.addEventListener("click", toggleHubMode);
  }
  syncWbThemeBtn();
  const themeBtn = document.getElementById("wbThemeBtn");
  if (themeBtn) themeBtn.addEventListener("click", toggleWbTheme);
  const wbCmd = document.getElementById("wbCmdBtn");
  if (wbCmd) wbCmd.addEventListener("click", openPalette);
  const wbMenu = document.getElementById("wbMenuBtn");
  if (wbMenu) wbMenu.addEventListener("click", openWbRail);
  const wbBottomMenu = document.getElementById("wbBottomMenu");
  if (wbBottomMenu) wbBottomMenu.addEventListener("click", openWbRail);
  const wbRailClose = document.getElementById("wbRailClose");
  if (wbRailClose) wbRailClose.addEventListener("click", closeWbRail);
  const wbRailBackdrop = document.getElementById("wbRailBackdrop");
  if (wbRailBackdrop) wbRailBackdrop.addEventListener("click", closeWbRail);
  const wbShortcuts = document.getElementById("wbShortcutsBtn");
  if (wbShortcuts) wbShortcuts.addEventListener("click", () => showToast("Shortcuts: Ctrl/Cmd + K or / quick jump · ? this help · Esc close panels", "", 5200));
  const wbRail = document.getElementById("wbRail");
  if (wbRail) wbRail.addEventListener("click", (ev) => { if (ev.target && ev.target.closest && ev.target.closest("a")) closeWbRail(); });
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
  const peekClose = document.getElementById("peekClose");
  if (peekClose) peekClose.addEventListener("click", closePeek);
  const peekBackdrop = document.getElementById("peekBackdrop");
  if (peekBackdrop) peekBackdrop.addEventListener("click", closePeek);
  const noteClose = document.getElementById("noteClose");
  if (noteClose) noteClose.addEventListener("click", closeHubNote);
  const noteBackdrop = document.getElementById("noteBackdrop");
  if (noteBackdrop) noteBackdrop.addEventListener("click", closeHubNote);
  const palette = document.getElementById("hubPalette");
  if (palette) {
    const input = document.getElementById("hubPaletteInput");
    const results = document.getElementById("hubPaletteResults");
    const recentEl = document.getElementById("hubPaletteRecent");
    let items = [];
    try { items = JSON.parse(document.getElementById("hub-palette-data").textContent || "[]"); } catch (e) { items = []; }
    let filtered = [];
    let active = 0;
    function recentQueries() { try { return JSON.parse(localStorage.getItem("hubRecentQueries") || "[]"); } catch (e) { return []; } }
    function rememberQuery(q) {
      if (!q) return;
      const list = [q].concat(recentQueries().filter((x) => x !== q)).slice(0, 5);
      try { localStorage.setItem("hubRecentQueries", JSON.stringify(list)); } catch (e) {}
    }
    function select(item) {
      if (!item) return;
      const q = input.value.trim();
      rememberQuery(q);
      closePalette();
      if (item.action === "update") { runHubAction("update", {}, null); return; }
      if (item.action === "toggle-mode") { toggleHubMode(); return; }
      if (item.action === "print") { window.print(); return; }
      if (item.href) location.href = item.href;
    }
    function render(q) {
      const terms = norm(q).split(/\\s+/).filter(Boolean);
      filtered = items.filter((it) => {
        if (!terms.length) return true;
        const hay = norm((it.title || "") + " " + (it.sub || "") + " " + (it.type || "") + " " + (it.href || ""));
        return terms.every((t) => hay.includes(t));
      }).slice(0, 40);
      active = 0;
      results.innerHTML = "";
      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "Nothing matched. Try a project name or a short action word.";
        results.appendChild(empty);
      }
      filtered.forEach((item, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "palette-item" + (idx === active ? " active" : "");
        btn.dataset.index = String(idx);
        btn.innerHTML = '<span class="palette-type">' + escHtml(item.type || "") + '</span><span class="palette-title">' + escHtml(item.title || "") + '</span><span class="palette-sub">' + escHtml(item.sub || "") + '</span>';
        btn.addEventListener("click", () => select(item));
        results.appendChild(btn);
      });
      if (recentEl) {
        recentEl.innerHTML = "";
        if (!q) {
          for (const r of recentQueries()) {
            const b = document.createElement("button");
            b.type = "button"; b.textContent = r;
            b.addEventListener("click", () => { input.value = r; render(r); input.focus(); });
            recentEl.appendChild(b);
          }
        }
      }
    }
    window.__hubPaletteRender = render;
    window.__hubPaletteSelect = select;
    input.addEventListener("input", () => render(input.value));
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") { closePalette(); return; }
      if (ev.key === "ArrowDown") { ev.preventDefault(); active = Math.min(filtered.length - 1, active + 1); renderKeep(input.value); return; }
      if (ev.key === "ArrowUp") { ev.preventDefault(); active = Math.max(0, active - 1); renderKeep(input.value); return; }
      if (ev.key === "Enter") { ev.preventDefault(); select(filtered[active]); return; }
    });
    function renderKeep(q) {
      const saved = active;
      render(q);
      active = Math.min(saved, Math.max(0, filtered.length - 1));
      const nodes = results.querySelectorAll(".palette-item");
      nodes.forEach((n, i) => n.classList.toggle("active", i === active));
      const activeNode = nodes[active];
      if (activeNode && activeNode.scrollIntoView) activeNode.scrollIntoView({ block: "nearest" });
    }
    palette.addEventListener("click", (ev) => { if (ev.target === palette) closePalette(); });
  }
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

export function compactNumber(n) {
  const value = Number(n) || 0;
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (abs >= 1e4) return `${(value / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(value));
}

export function formatTokens(n) {
  const value = Number(n) || 0;
  if (!value) return "0";
  return compactNumber(value);
}

export function formatCost(n) {
  const value = Number(n) || 0;
  if (value <= 0) return "$0.00";
  if (value < 0.01) return "<$0.01";
  return `$${value.toFixed(2)}`;
}

export function formatDurationShort(ms) {
  const value = Number(ms) || 0;
  if (value <= 0) return "—";
  const sec = Math.round(value / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const hours = value / 3600000;
  if (hours < 48) return `${hours.toFixed(hours < 10 ? 1 : 0)} h`;
  return `${(hours / 24).toFixed(1)} d`;
}

export function openCodeForProject(gl, key) {
  if (!gl || !gl.opencode || !gl.opencode.available) return null;
  const project = gl.opencode.projects && gl.opencode.projects[key];
  return project && project.sessions > 0 ? project : null;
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
  let base = String(key || "").replace(/-[0-9a-f]{8}$/i, "").replace(/[-_]+/g, " ").trim();
  if (!base) return String(key || "Project");
  const agent = base.match(/^agent ([0-9a-f]{8})\b/i);
  if (agent) return `Agent ${agent[1]}`;
  if (base.length > 38) base = `${base.slice(0, 36).trimEnd()}…`;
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

export function projectPageHref(key, anchor = "") {
  return `project.html?key=${encodeURIComponent(key)}${anchor ? `#${anchor}` : ""}`;
}

export function projectLink(glOrKey, keyOrExtra = "", extra = "") {
  // Backwards compatible with projectLink(key, extra) and new projectLink(gl, key, extra)
  let gl = null, key = glOrKey, suffix = keyOrExtra;
  if (glOrKey && typeof glOrKey === "object") { gl = glOrKey; key = keyOrExtra; suffix = extra || ""; }
  return `<a class="badge" href="${projectPageHref(key)}" title="Open project page">${esc(gl ? nameFor(gl, key) : humanizeKey(key))}</a>${suffix}`;
}

export function peekData(value) {
  return esc(JSON.stringify(value));
}

export function buildPalette(gl, now = Date.now()) {
  const items = [];
  const pages = [
    ["Home", "index.html", "Go to Home"],
    ["Projects", "index.html#projects", "Jump to project cards"],
    ["History", "timeline.html", "All work sessions and handoff notes"],
    ["Search", "search.html", "Search everything"],
    ["Connections", "relations.html", "How projects are linked"],
    ["Decisions", "decisions.html", "Decisions from earlier work"],
    ["Period Summary", "digest.html", "Week or month summary"],
    ["Active Edits", "claims.html", "Current folder or branch edits"],
    ["Health", "health.html", "Check project notebooks"],
    ["Archive", "archive.html", "Archive and reactivate projects"],
    ["Help", "help.html", "Guide, glossary, and FAQ"],
  ];
  for (const [title, href, sub] of pages) items.push({ type: "Page", title, sub, href });
  items.push({ type: "Action", title: "Update project pages", sub: "Refresh changed pages", action: "update" });
  items.push({ type: "Action", title: "Toggle Simple / Advanced view", sub: "Switch menu density", action: "toggle-mode" });
  items.push({ type: "Action", title: "Print current page", sub: "Open print dialog", action: "print" });
  if (gl) {
    for (const p of gl.projects || []) {
      items.push({
        type: "Project",
        title: p.name || nameFor(gl, p.key),
        sub: `${humanStatus(p, now)} · ${p.counts.pending} open item${p.counts.pending === 1 ? "" : "s"}`,
        href: projectPageHref(p.key),
      });
    }
    for (const t of (gl.attention || []).slice(0, 20)) {
      items.push({
        type: "Open topic",
        title: oneLine(t.text, 90),
        sub: nameFor(gl, t.project),
        href: projectPageHref(t.project, "topics"),
      });
    }
  }
  return items;
}

function oneLine(text, max = 100) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function sparkline(dates, now = Date.now(), days = 21) {
  const buckets = new Array(days).fill(0);
  const start = now - days * DAY_MS;
  for (const ms of dates || []) {
    if (ms >= start && ms <= now) {
      const idx = Math.min(days - 1, Math.floor((ms - start) / DAY_MS));
      buckets[idx]++;
    }
  }
  const max = Math.max(1, ...buckets);
  if (!buckets.some((n) => n > 0)) return "";
  return `<span class="sparkline" aria-label="Activity in the last ${days} days" title="Activity in the last ${days} days">${buckets
    .map((n) => `<span style="height:${Math.max(2, Math.round((n / max) * 18))}px"></span>`)
    .join("")}</span>`;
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

export function buildResumePrompt(gl, key, { topic = null, now = (gl && gl.now) || Date.now() } = {}) {
  const project = (gl && Array.isArray(gl.projects) ? gl.projects.find((item) => item.key === key) : null) || { key };
  const name = nameFor(gl, key);
  const threads = ((gl && gl.threads) || [])
    .filter((item) => item.project === key && !item.topicState?.done && !(item.topicState?.snoozedUntil > now))
    .slice()
    .sort((a, b) => (Number(b.lastAt) || 0) - (Number(a.lastAt) || 0) || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  const pending = ((gl && gl.pending) || []).filter((item) => item.project === key).slice(0, 6);
  const last = project.lastHandoff || null;
  const lines = [`Continue work on "${name}" (${key}).`];
  if (project.status) lines.push(`Status: ${humanStatus(project, now)}.`);
  const focus = topic || threads[0] || null;
  if (focus) {
    lines.push(`Focus topic: ${focus.text}${focus.category ? ` (${categoryLabel(focus.category)}` : ""}${focus.sourceTitle ? `${focus.category ? ", " : " ("}from "${focus.sourceTitle}"` : ""}${focus.category || focus.sourceTitle ? ")." : "."}`);
  }
  if (last) lines.push(`Last work: ${last.title}${last.date ? ` (${formatLocal(last.date)})` : ""}.`);
  if (threads.length) {
    lines.push("Open topics:");
    for (const thread of threads.slice(0, 4)) lines.push(`- ${thread.text}`);
  }
  if (pending.length) {
    lines.push("Open items:");
    for (const item of pending) lines.push(`- ${item.text}`);
  }
  lines.push("Verify current git status, relevant notes, and branch claims before editing.");
  return lines.join("\n");
}

function wbIcon(name) {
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
  };
  return `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.projects}</svg>`;
}

const WB_NAV = [
  ["index.html", "Home", "home", "nav-simple"],
  ["index.html#projects", "Projects", "projects", "nav-simple"],
  ["timeline.html", "History", "history", "nav-simple"],
  ["search.html", "Search", "search", "nav-simple"],
  ["help.html", "Help", "help", "nav-simple"],
  ["relations.html", "Connections", "relations", "nav-advanced"],
  ["decisions.html", "Decisions", "decisions", "nav-advanced"],
  ["digest.html", "Period Summary", "digest", "nav-advanced"],
  ["claims.html", "Active Edits", "claims", "nav-advanced"],
  ["health.html", "Health", "health", "nav-advanced"],
  ["archive.html", "Archive", "archive", "nav-advanced"],
];

function buildWorkbenchRail(gl, page) {
  const projects = (gl && Array.isArray(gl.projects) ? gl.projects : []).slice();
  const openClaims = (gl && Array.isArray(gl.claims) ? gl.claims : []).filter((c) => c.state === "open").length;
  const counts = { "index.html": "", "index.html#projects": projects.length || "", "claims.html": openClaims || "" };
  const link = ([href, label, icon, extra]) => {
    const active = href === page;
    const count = counts[href] ? `<span class="wb-rail-count${href === "claims.html" ? " alert" : ""}">${esc(String(counts[href]))}</span>` : "";
    return `<a class="wb-rail-link ${extra}${active ? " active" : ""}" href="${href}"${active ? ' aria-current="page"' : ""}>${wbIcon(icon)}<span>${esc(label)}</span>${count}</a>`;
  };
  const top = projects
    .filter((p) => p.status !== "archived")
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || Number(b.lastActivityAt) - Number(a.lastActivityAt))
    .slice(0, 6);
  const projectLinks = top
    .map((p) => `<a class="wb-rail-project" data-project-key="${esc(p.key)}" href="project.html?key=${encodeURIComponent(p.key)}" title="${esc(p.name || nameFor(gl, p.key))}"><span class="wb-project-dot ${esc(p.status)}"></span><span class="wb-rail-project-name">${esc(p.name || nameFor(gl, p.key))}</span>${p.counts && p.counts.pending ? `<span class="wb-rail-count">${esc(String(p.counts.pending))}</span>` : ""}</a>`)
    .join("");
  const activeCount = projects.filter((p) => p.status === "active").length;
  return `<div class="wb-rail-top">
    <a class="wb-brand" href="index.html"><span class="wb-brand-mark">${wbIcon("layers")}</span><span><span class="wb-brand-name">Handoff</span><span class="wb-brand-sub">workbench</span></span></a>
    <button type="button" class="wb-rail-close" id="wbRailClose" aria-label="Close menu">×</button>
  </div>
  <nav class="wb-rail-nav" aria-label="Main navigation">${WB_NAV.map(link).join("")}</nav>
  ${top.length ? `<div class="wb-rail-section">
    <div class="wb-rail-section-title"><span>Projects</span><span>${activeCount} active</span></div>
    <div class="wb-rail-projects">${projectLinks}</div>
    <a class="wb-rail-more" href="index.html#projects">All ${projects.length} projects →</a>
  </div>` : ""}
  <div class="wb-rail-foot">
    <div class="wb-watch"><span class="wb-pulse"></span><span>${projects.length} stores · local only</span></div>
    <button type="button" class="wb-rail-foot-btn" id="wbShortcutsBtn">? Keyboard shortcuts</button>
    <a class="wb-rail-foot-btn" href="help.html">${wbIcon("help")}<span>Help and glossary</span></a>
  </div>`;
}

function buildWorkbenchTopbar(page, title) {
  return `<button type="button" class="wb-menu-btn" id="wbMenuBtn" aria-label="Open menu" aria-controls="wbRail">${wbIcon("menu")}</button>
  <div class="wb-crumbs"><a href="index.html">Handoff</a><span class="wb-cr-sep">/</span><span class="wb-cr-current">${esc(title)}</span></div>
  <button type="button" class="wb-cmdbar" id="wbCmdBtn" aria-label="Search or jump to anything">${wbIcon("search")}<span>Search or jump to anything</span><kbd>Ctrl K</kbd></button>
  <div class="wb-top-actions">
    <span class="wb-live-chip"><span class="wb-pulse"></span>Local only</span>
    <button type="button" class="wb-theme-btn" id="wbThemeBtn" aria-label="Switch to dark mode">Dark</button>
    <button type="button" class="btn sm mode-toggle" id="hubModeToggle" aria-pressed="false">Advanced view</button>
  </div>`;
}

function buildWorkbenchBottomNav(page) {
  const items = [
    ["index.html", "Home", "home"],
    ["index.html#projects", "Projects", "projects"],
    ["timeline.html", "History", "history"],
    ["search.html", "Search", "search"],
  ];
  const links = items
    .map(([href, label, icon]) => `<a href="${href}"${href === page ? ' class="active"' : ""}>${wbIcon(icon)}<span>${label}</span></a>`)
    .join("");
  return `<nav class="wb-bottom-nav" aria-label="Mobile navigation">${links}<button type="button" id="wbBottomMenu">${wbIcon("more")}<span>More</span></button></nav>`;
}

export function hubPage({ page, title, subtitle, body, script = "", extraCss = "", now = Date.now(), gl = null }) {
  const headScript = `(function(){try{var p=new URLSearchParams(location.search).get('mode');var m=p||localStorage.getItem('hubMode')||'simple';if(p&&p!=='simple'&&p!=='advanced')m='simple';if(p)localStorage.setItem('hubMode',m);document.documentElement.dataset.hubMode=m;var t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('hubTheme')||'light';if(t==='dark')document.documentElement.dataset.theme='dark';else document.documentElement.removeAttribute('data-theme');}catch(e){document.documentElement.dataset.hubMode='simple';}})();`;
  const headerExtra = `<button type="button" class="btn sm mode-toggle" id="hubModeToggle" aria-pressed="false">Advanced view</button>`;
  const paletteData = buildPalette(gl, now);
  const overlays = `<div id="peekBackdrop" class="peek-backdrop" hidden></div>
<aside id="peekPanel" class="peek-panel" aria-label="Quick look" hidden>
  <button type="button" class="btn sm peek-close" id="peekClose">Close</button>
  <div id="peekBody"></div>
</aside>
<div id="noteBackdrop" class="note-backdrop" hidden></div>
<div id="noteModal" class="note-modal" role="dialog" aria-modal="true" aria-labelledby="noteTitle" hidden>
  <div class="note-head">
    <div class="note-head-main">
      <div class="note-kicker" id="noteMeta"></div>
      <h2 id="noteTitle"></h2>
    </div>
    <div class="note-head-actions">
      <div id="noteActions" class="note-actions"></div>
      <button type="button" class="btn sm note-close" id="noteClose">Close</button>
    </div>
  </div>
  <div class="note-body-wrap">
    <aside class="note-toc" id="noteToc" aria-label="On this note" hidden></aside>
    <article class="note-prose" id="noteBody"></article>
  </div>
  <div class="note-foot">
    <div class="note-nav" id="noteNav"></div>
    <span class="small muted">Read-only note · rendered locally</span>
  </div>
</div>
<div id="hubPalette" class="palette-backdrop" hidden>
  <div class="palette-box" role="dialog" aria-modal="true" aria-label="Quick jump">
    <div class="palette-head">
      <input id="hubPaletteInput" type="search" placeholder="Jump to a project, page, or action..." autocomplete="off" aria-label="Quick jump search">
      <kbd>Esc</kbd>
    </div>
    <div id="hubPaletteRecent" class="palette-recent"></div>
    <div id="hubPaletteResults" class="palette-results" role="listbox" aria-label="Quick jump results"></div>
    <div class="palette-foot"><span>↑ ↓ navigate · Enter open · Esc close</span><span>Ctrl/Cmd + K · or /</span></div>
  </div>
</div>
<script id="hub-palette-data" type="application/json">${safeJson(paletteData)}</script>`;
  return htmlPage({
    title,
    subtitle,
    project: "Local handoff hub",
    active: page,
    body: `${body}\n${overlays}`,
    script: `${CLIENT_COMMON}\n${script}`,
    extraCss: `${HUB_CSS}\n${extraCss}`,
    navItems: HUB_NAV_ITEMS,
    navLabel: "Main navigation",
    footerLeft: `Everything stays on this computer. Nothing is uploaded. <span class="updated-wrap">Updated <span class="updated-at" data-ts="${now}">just now</span>.</span>`,
    footerRight: "Plain-English local pages · Works offline",
    lang: "en",
    headScript,
    headerExtra,
    workbench: {
      railLabel: "Main navigation",
      railHtml: buildWorkbenchRail(gl, page),
      topbarHtml: buildWorkbenchTopbar(page, title),
      bottomNavHtml: buildWorkbenchBottomNav(page),
    },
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
