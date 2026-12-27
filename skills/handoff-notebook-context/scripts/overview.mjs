#!/usr/bin/env node
// overview.mjs — landing page (views/index.html) linking all notebook views.
//
// Usage:
//   node overview.mjs [--root <dir>] [--output <file>] [--json]

import fs from "node:fs";
import path from "node:path";
import { escapeHtml, fail, formatLocal, oneLine, parseArgs, writeFileAtomic } from "./lib/common.mjs";
import { htmlPage } from "./lib/html.mjs";
import {
  displayStatus,
  effectivePending,
  effectiveSummary,
  loadLedger,
  noteLink,
  projectContext,
  recordsOf,
} from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
import { buildFileStats, buildThreads } from "./lib/insights.mjs";

const FLAGS = {
  "--root": "value",
  "--output": "value",
  "--json": "bool",
  "--help": "bool",
};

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
  const threads = buildThreads(ledger);
  const times = records.map((r) => r.created).filter(Boolean);
  return {
    records,
    roots,
    children,
    files,
    rework,
    threads,
    llm: records.filter((r) => r.llm).length,
    pendingCount: records.reduce((n, r) => n + effectivePending(r).length, 0),
    period: times.length ? `${formatLocal(Math.min(...times)).slice(0, 10)} → ${formatLocal(Math.max(...times)).slice(0, 10)}` : "—",
    latest: roots.slice(0, 10),
  };
}

function statusBadge(status) {
  const s = String(status || "").toLowerCase();
  const cls = s === "done" ? "status-done" : s === "in progress" ? "status-progress" : s === "blocked" ? "status-blocked" : "neutral";
  const label = { done: "concluída", "in progress": "em andamento", blocked: "bloqueada", unknown: "desconhecida" }[s] || s;
  return `<span class="badge ${cls}">${escapeHtml(label)}</span>`;
}

export function renderOverviewHtml(ledger, ctx, data) {
  let extraDigests = [];
  try {
    extraDigests = fs
      .readdirSync(ctx.viewsDir)
      .filter((f) => /^digest-.+\.html$/.test(f))
      .sort()
      .reverse()
      .slice(0, 3);
  } catch {
    extraDigests = [];
  }
  const viewCards = [
    ["timeline.html", "Timeline narrativa", "Linha do tempo por dia com o pedido, o que foi entregue, decisões e pendências. Filtros por agente, status, área, tema, worktree e mês; subagentes recolhidos sob o pai.", `${data.records.length} sessões`],
    ["graph.html", "Grafo — constelação do trabalho", "Grafo interativo de sessões, arquivos, specs, skills e linhagem. Abre com raízes + arquivos/specs; ligue subagentes e skills nos filtros. Busca, zoom, destaque de vizinhos e painel de detalhes.", "interativo"],
    ["heatmap.html", "Heatmap de esforço e retrabalho", "Temas por período e arquivos revisitados por 2+ sessões raiz, com atividade, falhas e tokens por período.", `${data.rework.length} arquivos com retrabalho`],
    ["threads.html", "Fios abertos", "Pendências extraídas dos handoffs, com possíveis continuações inferidas. Busca, filtros, carregar mais e briefing de retomada por fio.", `${data.threads.length} fios`],
    ["digest.html", "Retrospectiva do turno", "Resumo da semana/mês: entregas, decisões, fios abertos, retrabalho e falhas.", "semana atual"],
  ];
  for (const file of extraDigests) {
    const period = file.replace(/^digest-/, "").replace(/\.html$/, "");
    viewCards.push([file, `Retrospectiva — ${period}`, `Retrospectiva consolidada do período ${period}.`, period]);
  }
  const cards = viewCards
    .map(
      ([href, title, desc, meta]) =>
        `<article class="card view-card"><div class="meta" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h3>${escapeHtml(
          title
        )}</h3><span class="badge neutral">${escapeHtml(meta)}</span></div><p>${escapeHtml(desc)}</p><a class="btn primary sm" href="${escapeHtml(
          href
        )}">Abrir →</a></article>`
    )
    .join("");
  const latest = data.latest
    .map(
      (r) =>
        `<li><div><a href="../${escapeHtml(noteLink(r))}">${escapeHtml(noteTitleFor(r))}</a> ${statusBadge(displayStatus(r))} <span class="badge agent">${escapeHtml(
          r.agent || "?"
        )}</span> <span class="muted small mono">${escapeHtml(formatLocal(r.created))}</span></div><div class="small muted">${escapeHtml(
          oneLine(effectiveSummary(r), 220)
        )}</div></li>`
    )
    .join("");

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${data.records.length}</div><div class="l">sessões no caderno</div><div class="small muted">${data.roots.length} raízes · ${data.children.length} subagentes</div></div>
  <div class="card metric compact"><div class="n">${escapeHtml(data.period)}</div><div class="l">período coberto</div><div class="small muted">${data.llm} sessão(ões) com resumo LLM</div></div>
  <div class="card metric"><div class="n">${data.files.length}</div><div class="l">arquivos tocados</div><div class="small muted">${data.rework.length} com retrabalho</div></div>
  <div class="card metric"><div class="n">${data.pendingCount}</div><div class="l">pendências extraídas</div><div class="small muted">${data.threads.length} fio(s)</div></div>
</div>
<h2>Explorar o caderno</h2>
<div class="view-grid">${cards}</div>
<h2>Últimas sessões raiz</h2>
<div class="card"><ul class="digest-list">${latest || '<li class="muted">Nenhuma sessão no ledger.</li>'}</ul></div>
<h2>Consultas rápidas pelo terminal</h2>
<div class="card">
  <p class="small muted" style="margin-top:0">Troque <code>&lt;skill_dir&gt;</code> pela pasta da skill instalada (ex.: <code>~/.agents/skills/handoff-notebook-context</code>).</p>
  <pre>node "&lt;skill_dir&gt;/scripts/ask.mjs" "o que ficou pendente no billing?" --limit 5
node "&lt;skill_dir&gt;/scripts/brief.mjs" app/Http/Controllers/AccountController.php
node "&lt;skill_dir&gt;/scripts/threads.mjs" --resume &lt;thread-id&gt;
node "&lt;skill_dir&gt;/scripts/digest.mjs" --week
node "&lt;skill_dir&gt;/scripts/retro.mjs" --all --apply</pre>
  <p class="small muted" style="margin-bottom:0">Para atualizar as páginas depois de novas sessões: rode <code>retro.mjs --all --apply</code>, <code>polish.mjs --llm-model ... --apply</code> (opcional), depois <code>timeline.mjs</code>, <code>graph.mjs</code>, <code>heatmap.mjs</code>, <code>threads.mjs</code>, <code>digest.mjs --format html</code> e <code>overview.mjs</code>.</p>
</div>
<p class="small muted" style="margin-top:18px">Tema claro fixo. Páginas autocontidas geradas localmente a partir de <span class="mono">ledger.json</span>; nenhum dado sai da máquina. Relações e temas marcados como inferidos são pistas — confirme o estado atual do repositório antes de agir.</p>`;
  return htmlPage({
    title: "Caderno de sessões — visão geral",
    subtitle: "Contexto entre sessões do OpenCode: o que foi feito, decidido e o que ficou aberto",
    project: ctx.key,
    active: "index.html",
    body,
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2), FLAGS);
  if (args.help) {
    process.stdout.write(usage());
    return;
  }
  if (args.unknown && args.unknown.length) fail(`unknown argument: ${args.unknown[0]}`, 2);
  const root = path.resolve(args.root || process.cwd());
  const ctx = projectContext(root, { create: false });
  const ledger = loadLedger(ctx);
  const data = buildOverview(ledger);
  const output = args.output || path.join(ctx.viewsDir, "index.html");
  writeFileAtomic(output, renderOverviewHtml(ledger, ctx, data));
  if (args.json) {
    process.stdout.write(
      JSON.stringify(
        {
          project: ctx.key,
          output,
          sessions: data.records.length,
          roots: data.roots.length,
          subagents: data.children.length,
          files: data.files.length,
          rework: data.rework.length,
          threads: data.threads.length,
          llm: data.llm,
        },
        null,
        2
      ) + "\n"
    );
  } else {
    process.stdout.write(`overview (${data.records.length} sessions, ${data.threads.length} threads) -> ${output}\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`overview: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
