#!/usr/bin/env node
// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Alinhar grafico de atividade a paleta azul do tema workbench (v0.3.0) | Antes: serie raiz teal #0f766e | Depois: azul #1f4fd8 e subagente #93b4f5
// overview.mjs — landing page (views/index.html) with summary, attention list, global search and activity chart.
//
// Usage:
//   node overview.mjs [--root <dir>] [--output <file>] [--json]

import fs from "node:fs";
import path from "node:path";
import { escapeHtml, fail, formatLocal, oneLine, parseArgs, writeFileAtomic } from "./lib/common.mjs";
import { stackedBars } from "./lib/charts.mjs";
import { htmlPage } from "./lib/html.mjs";
import {
  displayStatus,
  effectivePending,
  effectiveSummary,
  effectiveThemes,
  loadLedger,
  noteLink,
  projectContext,
  recordsOf,
} from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
import { activitySeries, attentionThreads, buildCanonicalThreads, buildFileStats } from "./lib/insights.mjs";

const FLAGS = { "--root": "value", "--output": "value", "--json": "bool", "--help": "bool" };

function usage() {
  return [
    "overview — generate views/index.html, the landing page for the notebook",
    "",
    "Usage: node overview.mjs [--root <dir>] [--output <file>] [--json]",
    "Default output: <handoff_dir>/views/index.html",
    "",
  ].join("\n");
}

function buildOverview(ledger) {
  const records = recordsOf(ledger, { descending: true });
  const roots = records.filter((r) => !r.parentId);
  const children = records.filter((r) => r.parentId);
  const files = buildFileStats(ledger);
  const rework = files.filter((f) => f.rework);
  const threads = buildCanonicalThreads(ledger);
  const times = records.map((r) => r.created).filter(Boolean);
  const maxTime = times.length ? Math.max(...times) : Date.now();
  const weekStart = maxTime - 6 * 86400000;
  const recent = records.filter((r) => (r.created || 0) >= weekStart);
  const recentThemes = new Map();
  for (const r of recent) for (const t of effectiveThemes(r)) recentThemes.set(t, (recentThemes.get(t) || 0) + 1);
  return {
    records, roots, children, files, rework, threads,
    llm: records.filter((r) => r.llm).length,
    pendingCount: records.reduce((n, r) => n + effectivePending(r).length, 0),
    period: times.length ? `${formatLocal(Math.min(...times)).slice(0, 10)} → ${formatLocal(Math.max(...times)).slice(0, 10)}` : "—",
    maxTime, weekStart, recent,
    recentThemes: [...recentThemes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4),
    attention: attentionThreads(ledger, { limit: 5 }),
    latest: roots.slice(0, 8),
    activity: activitySeries(records, { by: "week" }).slice(-8),
  };
}

function statusBadge(status) {
  const s = String(status || "").toLowerCase();
  const cls = s === "done" ? "status-done" : s === "in progress" ? "status-progress" : s === "blocked" ? "status-blocked" : "neutral";
  const label = { done: "concluída", "in progress": "em andamento", blocked: "bloqueada", unknown: "desconhecida" }[s] || s;
  return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
}

function categoryLabel(c) {
  return { retomar: "pronto para retomar", parado: "parado", "sem-retomada": "sem retomada" }[c] || c;
}

export function renderOverviewHtml(ledger, ctx, data) {
  let extraDigests = [];
  try {
    extraDigests = fs.readdirSync(ctx.viewsDir).filter((f) => /^digest-.+\.html$/.test(f)).sort().reverse().slice(0, 3);
  } catch {}
  const viewCards = [
    ["timeline.html", "Timeline narrativa", "Gráficos de atividade e temas, cartões legíveis com resumo primeiro, filtros por agente/status/área/tema/worktree/mês e drawer de detalhes.", `${data.records.length} sessões`],
    ["graph.html", "Grafo — constelação do trabalho", "Modos guiados, clusters por área, busca, foco, painel lateral rico e toggles de raízes/subagentes/arquivos/specs/skills.", "interativo"],
    ["heatmap.html", "Onde o tempo foi", "Esforço por tema/período com filtros de janela e granularidade; clique para ver sessões; arquivos revisitados em sessões diferentes.", `${data.rework.length} revisitados`],
    ["threads.html", "Fios abertos", "Pendências agrupadas por situação, deduplicadas em fios canônicos, com confiança explicada e ações de retomada.", `${data.threads.length} fios`],
    ["digest.html", "Retrospectiva do turno", "Resumo em 30 segundos, gráficos clicáveis, navegação de período e ‘para retomar agora’.", "semana / mês"],
  ];
  for (const file of extraDigests) {
    const period = file.replace(/^digest-/, "").replace(/\.html$/, "");
    viewCards.push([file, `Retrospectiva — ${period}`, `Retrospectiva consolidada do período ${period}.`, period]);
  }
  const cards = viewCards.map(([href, title, desc, meta]) => `<article class="card view-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h3>${escapeHtml(title)}</h3><span class="badge neutral">${escapeHtml(meta)}</span></div><p>${escapeHtml(desc)}</p><a class="btn primary sm" href="${escapeHtml(href)}">Abrir →</a></article>`).join("");

  const recentThemes = data.recentThemes.length ? data.recentThemes.map(([t, n]) => `${escapeHtml(t)} (${n})`).join(", ") : "sem temas registrados";
  const lastSession = data.roots[0];
  const summaryHtml = data.recent.length
    ? `<p><strong>Últimos 7 dias (${escapeHtml(formatLocal(data.weekStart).slice(0, 10))} → ${escapeHtml(formatLocal(data.maxTime).slice(0, 10))}):</strong> ${data.recent.length} sessão(ões) — ${data.recent.filter((r) => !r.parentId).length} raiz(es) e ${data.recent.filter((r) => r.parentId).length} subagente(s).</p>
       <p>Temas mais presentes: ${recentThemes}. ${lastSession ? `Última sessão raiz: <a href="../${escapeHtml(noteLink(lastSession))}">${escapeHtml(noteTitleFor(lastSession))}</a> (${escapeHtml(formatLocal(lastSession.created))}).` : ""}</p>
       <p>No caderno completo há <strong>${data.pendingCount}</strong> pendências extraídas em <strong>${data.threads.length}</strong> fios canônicos${data.attention.length ? `; ${data.attention.length} pedem atenção primeiro` : ""}.</p>`
    : "<p>Nenhuma sessão recente no ledger.</p>";

  const attentionHtml = data.attention.length
    ? data.attention.map((t, i) => `<div class="attention-item"><span class="idx">${i + 1}</span><div><div><a href="threads.html#${encodeURIComponent(t.id)}"><strong>${escapeHtml(oneLine(t.text, 170))}</strong></a> <span class="badge ${t.category === "retomar" ? "accent" : "neutral"}">${escapeHtml(categoryLabel(t.category))}</span></div><div class="small muted">${t.ageDays} dia(s) · origem: ${escapeHtml(oneLine(t.sourceTitle, 80))} · ${t.sourceCount > 1 ? `${t.sourceCount} sessões` : "1 sessão"} · confiança ${escapeHtml(t.confidenceLabel)}</div></div></div>`).join("")
    : '<p class="small muted">Nenhum fio aberto encontrado.</p>';

  const activity = data.activity.length
    ? stackedBars({
        rows: data.activity.map((r) => ({ key: r.key, label: r.label, values: { roots: r.roots, subagents: r.subagents }, href: `timeline.html?week=${encodeURIComponent(r.key)}`, title: `${r.key} · ${r.roots} raiz, ${r.subagents} subagente(s) — clique para ver a semana` })),
        series: [{ key: "roots", label: "Sessões raiz", color: "#1f4fd8" }, { key: "subagents", label: "Subagentes", color: "#93b4f5" }],
        width: 900, height: 180, ariaLabel: "Atividade nas últimas 8 semanas", legend: true,
      })
    : '<p class="small muted">Sem atividade.</p>';

  const latest = data.latest.map((r) => `<li><div><a href="timeline.html?session=${encodeURIComponent(r.id)}">${escapeHtml(noteTitleFor(r))}</a> ${statusBadge(displayStatus(r))} <span class="badge agent">${escapeHtml(r.agent || "?")}</span> <span class="muted small mono">${escapeHtml(formatLocal(r.created))}</span></div><div class="small muted">${escapeHtml(oneLine(effectiveSummary(r), 220))}</div></li>`).join("");

  // Slim search index for the global search on the landing page.
  const searchIndex = [
    ...data.records.map((r) => ({
      kind: "Sessão",
      title: noteTitleFor(r),
      href: r.parentId ? `timeline.html?session=${encodeURIComponent(r.id)}` : `timeline.html?session=${encodeURIComponent(r.id)}`,
      hay: `${noteTitleFor(r)} ${r.goal || ""} ${effectiveSummary(r)} ${(r.filesTouched || []).map((f) => f.path).join(" ")} ${effectiveThemes(r).join(" ")} ${r.agent || ""}`.toLowerCase().slice(0, 700),
    })),
    ...data.threads.map((t) => ({
      kind: "Fio",
      title: t.text,
      href: `threads.html#${encodeURIComponent(t.id)}`,
      hay: `${t.text} ${t.sourceTitle} ${(t.files || []).join(" ")} ${(t.themes || []).join(" ")}`.toLowerCase().slice(0, 500),
    })),
  ];

  const body = `
<section class="hero-summary">
  <h2>Resumo do momento</h2>
  ${summaryHtml}
  <p style="margin-top:10px"><a class="btn sm primary" href="timeline.html">Ver Timeline</a> <a class="btn sm" href="threads.html">Ver fios abertos</a> <a class="btn sm" href="graph.html">Abrir Grafo</a></p>
</section>
<div class="grid cards">
  <a class="card metric link-card" href="timeline.html"><div class="n">${data.records.length}</div><div class="l">sessões no caderno</div><div class="small muted">${data.roots.length} raízes · ${data.children.length} subagentes · abrir Timeline →</div></a>
  <a class="card metric compact link-card" href="timeline.html"><div class="n">${escapeHtml(data.period)}</div><div class="l">período coberto</div><div class="small muted">${data.llm} com resumo LLM</div></a>
  <a class="card metric link-card" href="heatmap.html"><div class="n">${data.files.length}</div><div class="l">arquivos tocados</div><div class="small muted">${data.rework.length} revisitados · abrir Heatmap →</div></a>
  <a class="card metric link-card" href="threads.html"><div class="n">${data.threads.length}</div><div class="l">fios canônicos</div><div class="small muted">${data.pendingCount} pendências extraídas</div></a>
</div>

<div class="chart-grid">
  <div class="chart-panel">
    <h2>Precisa da sua atenção</h2>
    <p class="hint">Fios priorizados por possível retomada e idade. Clique para abrir o fio.</p>
    ${attentionHtml}
  </div>
  <div class="chart-panel">
    <h2>Atividade nas últimas 8 semanas</h2>
    <p class="hint">Clique numa barra para abrir a Timeline filtrada naquela semana.</p>
    ${activity}
  </div>
</div>

<div class="section-card">
  <h2 style="margin-top:0">Buscar no caderno</h2>
  <p class="hint" style="color:var(--muted);font-size:12px;margin:0 0 8px">Procure por sessão, arquivo, tema, decisão ou pendência. Resultados abrem a tela filtrada.</p>
  <input id="globalSearch" type="search" placeholder="Ex.: billing, cartões, IRPF, onboarding..." autocomplete="off" aria-label="Busca global no caderno">
  <div id="searchResults" class="search-results" hidden></div>
</div>

<h2>Explorar o caderno</h2>
<div class="view-grid">${cards}</div>

<h2>Últimas sessões raiz</h2>
<div class="section-card"><ul class="digest-list">${latest || '<li class="muted">Nenhuma sessão no ledger.</li>'}</ul></div>

<h2>Consultas rápidas pelo terminal</h2>
<div class="section-card">
  <p class="small muted" style="margin-top:0">Troque <code>&lt;skill_dir&gt;</code> pela pasta da skill instalada (ex.: <code>~/.agents/skills/handoff-notebook-context</code>).</p>
  <pre>node "&lt;skill_dir&gt;/scripts/ask.mjs" "o que ficou pendente no billing?" --limit 5
node "&lt;skill_dir&gt;/scripts/brief.mjs" app/Http/Controllers/AccountController.php
node "&lt;skill_dir&gt;/scripts/threads.mjs" --resume &lt;thread-id&gt;
node "&lt;skill_dir&gt;/scripts/digest.mjs" --week
node "&lt;skill_dir&gt;/scripts/retro.mjs" --all --apply</pre>
  <p class="small muted" style="margin-bottom:0">Para atualizar as páginas: <code>retro.mjs --all --apply</code>, <code>polish.mjs --llm-model ... --apply</code> (opcional), depois <code>timeline.mjs</code>, <code>graph.mjs</code>, <code>heatmap.mjs</code>, <code>threads.mjs</code>, <code>digest.mjs --format html</code> e <code>overview.mjs</code>.</p>
</div>
<p class="small muted" style="margin-top:18px">Tema claro fixo. Páginas autocontidas geradas localmente a partir de <span class="mono">ledger.json</span>; nenhum dado sai da máquina. Relações e temas inferidos são pistas — confirme o estado atual do repositório.</p>`;

  const script = `(() => {
  const INDEX = ${JSON.stringify(searchIndex).replace(/</g, "\\u003c")};
  const input = document.getElementById('globalSearch');
  const box = document.getElementById('searchResults');
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function render() {
    const q = (input.value || '').trim().toLowerCase();
    if (!q) { box.hidden = true; box.innerHTML = ''; return; }
    const terms = q.split(/\\s+/).filter(Boolean);
    const hits = INDEX.filter((x) => terms.every((t) => x.hay.includes(t)));
    const sessions = hits.filter((x) => x.kind === 'Sessão').slice(0, 5);
    const threads = hits.filter((x) => x.kind === 'Fio').slice(0, 5);
    box.hidden = false;
    if (!hits.length) { box.innerHTML = '<p class="small muted" style="margin:6px 0">Nada encontrado. Tente outro termo.</p>'; return; }
    const group = (label, list) => list.length ? '<h4>' + label + ' (' + hits.filter((x) => x.kind === label).length + ')</h4><ul>' + list.map((x) => '<li><a href="' + esc(x.href) + '">' + esc(x.title.slice(0, 120)) + '</a></li>').join('') + '</ul>' : '';
    box.innerHTML = group('Sessão', sessions) + group('Fio', threads) + (hits.length > 10 ? '<p class="small muted" style="margin:2px 0 6px">Mostrando 10 de ' + hits.length + '; refine a busca ou use ask.mjs para consultas detalhadas.</p>' : '');
  }
  input.addEventListener('input', render);
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { const first = box.querySelector('a'); if (first) location.href = first.getAttribute('href'); } });
})();`;

  return htmlPage({
    title: "Caderno de sessões — visão geral",
    subtitle: "Contexto entre sessões do OpenCode: o que foi feito, decidido e o que ficou aberto",
    project: ctx.key,
    active: "index.html",
    body,
    script,
    extraCss: `.link-card { display:block; color:inherit; text-decoration:none; } .link-card:hover { border-color: var(--accent); text-decoration:none; }`,
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2), FLAGS);
  if (args.help) { process.stdout.write(usage()); return; }
  if (args.unknown && args.unknown.length) fail(`unknown argument: ${args.unknown[0]}`, 2);
  const root = path.resolve(args.root || process.cwd());
  const ctx = projectContext(root, { create: false });
  const ledger = loadLedger(ctx);
  const data = buildOverview(ledger);
  const output = args.output || path.join(ctx.viewsDir, "index.html");
  writeFileAtomic(output, renderOverviewHtml(ledger, ctx, data));
  if (args.json) {
    process.stdout.write(JSON.stringify({ project: ctx.key, output, sessions: data.records.length, roots: data.roots.length, subagents: data.children.length, files: data.files.length, rework: data.rework.length, threads: data.threads.length, llm: data.llm }, null, 2) + "\n");
  } else {
    process.stdout.write(`overview (${data.records.length} sessions, ${data.threads.length} canonical threads) -> ${output}\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`overview: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
