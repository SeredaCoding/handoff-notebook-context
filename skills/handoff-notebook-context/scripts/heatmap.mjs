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
import { renderHeatmapHtml } from "./lib/heatmapview.mjs";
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
    content = renderHeatmapHtml(data, ctx, by, ledger);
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
