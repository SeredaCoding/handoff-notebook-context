#!/usr/bin/env node
// heatmap.mjs — effort and rework map: topics by week/month + repeated-touch files.
//
// Usage:
//   node heatmap.mjs [--root <dir>] [--by week|month|day] [--since YYYY-MM-DD] [--until YYYY-MM-DD]
//                    [--format html|md|json] [--output <file>]

import path from "node:path";
import {
  escapeHtml,
  fail,
  formatLocal,
  mdCell,
  oneLine,
  parseArgs,
  parseDateBound,
  writeFileAtomic,
} from "./lib/common.mjs";
import { htmlPage } from "./lib/html.mjs";
import { loadLedger, projectContext, recordsOf } from "./lib/ledger.mjs";
import { buildHeatmapData } from "./lib/insights.mjs";

const FLAGS = {
  "--root": "value",
  "--by": "value",
  "--since": "value",
  "--until": "value",
  "--format": "value",
  "--output": "value",
  "--help": "bool",
};

function usage() {
  return [
    "heatmap — effort & rework map from the handoff ledger",
    "",
    "Usage: node heatmap.mjs [--root <dir>] [--by week|month|day] [--since/--until]",
    "                        [--format html|md|json] [--output <file>]",
    "Default output: <handoff_dir>/views/heatmap.html",
    "",
  ].join("\n");
}

function filteredLedger(ledger, args) {
  const since = parseDateBound(args.since, false);
  const until = parseDateBound(args.until, true);
  if (!since && !until) return ledger;
  const sessions = {};
  for (const r of recordsOf(ledger)) {
    if (since && r.created < since) continue;
    if (until && r.created > until) continue;
    sessions[r.id] = r;
  }
  return { ...ledger, sessions };
}

function renderHeatmapHtml(data, ctx, by) {
  const periods = data.periods.map((p) => p.period);
  const maxCell = Math.max(1, ...data.areas.flatMap((a) => periods.map((p) => a.byPeriod[p] || 0)));
  const heatClass = (v) => {
    if (!v) return "background:transparent;color:var(--muted)";
    const alpha = 0.12 + (v / maxCell) * 0.72;
    return `background:color-mix(in srgb, var(--accent) ${Math.round(alpha * 100)}%, transparent);color:var(--ink)`;
  };
  const areaRows = data.areas
    .slice(0, 24)
    .map((a) => {
      const cells = periods
        .map((p) => {
          const v = a.byPeriod[p] || 0;
          return `<td style="${heatClass(v)};text-align:center;min-width:42px">${v || ""}</td>`;
        })
        .join("");
      return `<tr><th style="font-weight:500;text-transform:none;letter-spacing:0;color:var(--ink)">${escapeHtml(a.area)}</th>${cells}<td class="mono" style="text-align:right">${a.total}</td></tr>`;
    })
    .join("");
  const periodHead = periods.map((p) => `<th style="text-align:center">${escapeHtml(p)}</th>`).join("");
  const periodRows = data.periods
    .slice()
    .reverse()
    .map(
      (p) =>
        `<tr><td class="mono">${escapeHtml(p.period)}</td><td>${p.sessions}</td><td>${p.children}</td><td>${p.failed}</td><td class="mono">${p.tokens.toLocaleString("pt-BR")}</td></tr>`
    )
    .join("");
  const reworkRows = data.rework
    .slice(0, 30)
    .map(
      (f) =>
        `<tr><td class="mono">${escapeHtml(f.path)}</td><td>${f.rootSessionCount}</td><td>${f.sessionCount}</td><td>${f.total}</td><td>${escapeHtml([...f.areas].join(", "))}</td></tr>`
    )
    .join("");

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${data.totals.sessions}</div><div class="l">sessões</div><div class="small muted">${data.totals.roots} raízes</div></div>
  <div class="card metric"><div class="n">${data.totals.files}</div><div class="l">arquivos distintos</div></div>
  <div class="card metric"><div class="n">${data.totals.reworkFiles}</div><div class="l">arquivos com retrabalho</div><div class="small muted">tocados por 2+ sessões raiz</div></div>
  <div class="card metric"><div class="n">${data.totals.failed}</div><div class="l">falhas/interrupções</div></div>
</div>
<h2>Mapa de esforço por tema (${by === "week" ? "semana" : by === "month" ? "mês" : "dia"})</h2>
<div class="card" style="overflow:auto"><table><thead><tr><th>Tema / área</th>${periodHead}<th style="text-align:right">Total</th></tr></thead><tbody>${areaRows || '<tr><td colspan="99" class="muted">Sem dados.</td></tr>'}</tbody></table></div>
<h2>Retrabalho — arquivos revisitados</h2>
<div class="card" style="overflow:auto"><table><thead><tr><th>Arquivo</th><th>Sessões raiz</th><th>Sessões</th><th>Operações</th><th>Áreas</th></tr></thead><tbody>${reworkRows || '<tr><td colspan="9" class="muted">Nenhum arquivo tocado por mais de uma sessão raiz.</td></tr>'}</tbody></table></div>
<h2>Atividade por período</h2>
<div class="card" style="overflow:auto"><table><thead><tr><th>Período</th><th>Raízes</th><th>Subagentes</th><th>Falhas/interrupções</th><th>Tokens (in+out+reasoning)</th></tr></thead><tbody>${periodRows || '<tr><td colspan="5" class="muted">Sem dados.</td></tr>'}</tbody></table></div>`;
  return htmlPage({
    title: "Heatmap — esforço e retrabalho",
    subtitle: "Onde o tempo foi e quais artefatos foram revisitados",
    project: ctx.key,
    active: "heatmap.html",
    body,
  });
}

function renderHeatmapMd(data, by) {
  const periods = data.periods.map((p) => p.period);
  const lines = ["# Heatmap — effort & rework", "", `By: ${by}`, ""];
  lines.push(`Sessions: ${data.totals.sessions} (${data.totals.roots} roots) · files: ${data.totals.files} · rework files: ${data.totals.reworkFiles} · failed: ${data.totals.failed}`, "");
  lines.push(`| Tema | ${periods.join(" | ")} | Total |`);
  lines.push(`|---|${periods.map(() => "---").join("|")}|---|`);
  for (const a of data.areas.slice(0, 24)) {
    lines.push(`| ${mdCell(a.area)} | ${periods.map((p) => a.byPeriod[p] || "").join(" | ")} | ${a.total} |`);
  }
  lines.push("", "## Rework files", "", "| File | Root sessions | Sessions | Ops | Areas |", "|---|---|---|---|---|");
  for (const f of data.rework.slice(0, 40)) {
    lines.push(`| ${mdCell(f.path)} | ${f.rootSessionCount} | ${f.sessionCount} | ${f.total} | ${mdCell([...f.areas].join(", "))} |`);
  }
  lines.push("", "## Periods", "", "| Period | Roots | Subagents | Failed | Tokens |", "|---|---|---|---|---|");
  for (const p of data.periods) lines.push(`| ${p.period} | ${p.sessions} | ${p.children} | ${p.failed} | ${p.tokens} |`);
  lines.push("");
  return lines.join("\n");
}

async function main() {
  const args = parseArgs(process.argv.slice(2), FLAGS);
  if (args.help) {
    process.stdout.write(usage());
    return;
  }
  if (args.unknown && args.unknown.length) fail(`unknown argument: ${args.unknown[0]}`, 2);
  const by = args.by || "week";
  if (!["week", "month", "day"].includes(by)) fail(`unsupported --by: ${by}`, 2);
  const format = args.format || "html";
  if (!["html", "md", "json"].includes(format)) fail(`unsupported format: ${format}`, 2);
  const root = path.resolve(args.root || process.cwd());
  const ctx = projectContext(root, { create: false });
  const ledger = filteredLedger(loadLedger(ctx), args);
  const data = buildHeatmapData(ledger, { by });
  let content;
  let output = args.output;
  if (format === "html") {
    content = renderHeatmapHtml(data, ctx, by);
    output = output || path.join(ctx.viewsDir, "heatmap.html");
  } else if (format === "md") content = renderHeatmapMd(data, by);
  else
    content = JSON.stringify(
      {
        project: ctx.key,
        generatedAt: new Date().toISOString(),
        by,
        totals: data.totals,
        periods: data.periods,
        areas: data.areas,
        rework: data.rework.slice(0, 80).map((f) => ({
          path: f.path,
          rootSessionCount: f.rootSessionCount,
          sessionCount: f.sessionCount,
          total: f.total,
          areas: [...f.areas],
        })),
      },
      null,
      2
    ) + "\n";
  if (output) {
    writeFileAtomic(output, content);
    process.stdout.write(`${format} heatmap (${data.totals.sessions} sessions, ${data.totals.reworkFiles} rework files) -> ${output}\n`);
  } else process.stdout.write(content);
}

main().catch((error) => {
  process.stderr.write(`heatmap: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
