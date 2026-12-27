#!/usr/bin/env node
// ask.mjs — local, offline search over handoff notes + ledger with citations.
//
// Usage:
//   node ask.mjs "<question or keywords>" [--root <dir>] [--since/--until] [--file <path>]
//                [--agent <name>] [--status <status>] [--area <area>] [--theme <tag>]
//                [--worktree <name>] [--root-only] [--limit N] [--format terminal|md|json]

import path from "node:path";
import { fail, formatLocal, oneLine, parseArgs, parseDateBound } from "./lib/common.mjs";
import { displayStatus, effectivePending, effectiveSummary, loadLedger, noteLink, projectContext } from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
import { searchRecords } from "./lib/insights.mjs";

const FLAGS = {
  "--root": "value",
  "--since": "value",
  "--until": "value",
  "--file": "value",
  "--agent": "value",
  "--status": "value",
  "--area": "value",
  "--theme": "value",
  "--worktree": "value",
  "--root-only": "bool",
  "--limit": "value",
  "--format": "value",
  "--help": "bool",
};

function usage() {
  return [
    "ask — query the handoff notebook locally (with citations)",
    "",
    'Usage: node ask.mjs "<question or keywords>" [filters] [--limit 8] [--format terminal|md|json]',
    "",
    "Filters: --since --until --file --agent --status --area --theme --worktree --root-only",
    "",
  ].join("\n");
}

function resultView(match, ctx) {
  const r = match.record;
  return {
    score: Number(match.score.toFixed(2)),
    id: r.id,
    title: noteTitleFor(r),
    date: formatLocal(r.created),
    agent: r.agent,
    status: displayStatus(r),
    worktree: r.worktree,
    note: noteLink(r),
    notePath: path.join(ctx.retroDir, r.noteFile || ""),
    snippet: match.snippet,
    pending: effectivePending(r).slice(0, 3),
    files: (r.filesTouched || []).slice(0, 5).map((f) => f.path),
    matched: match.matched,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2), FLAGS);
  if (args.help) {
    process.stdout.write(usage());
    return;
  }
  if (args.unknown && args.unknown.length) fail(`unknown argument: ${args.unknown[0]}`, 2);
  const query = (args._ || []).join(" ").trim();
  const root = path.resolve(args.root || process.cwd());
  const ctx = projectContext(root, { create: false });
  const ledger = loadLedger(ctx);
  const filters = {
    since: parseDateBound(args.since, false),
    until: parseDateBound(args.until, true),
    file: args.file,
    agent: args.agent,
    status: args.status,
    area: args.area,
    theme: args.theme,
    worktree: args.worktree,
    rootOnly: Boolean(args.rootOnly),
  };
  const limit = Number(args.limit || 8);
  const matches = searchRecords(ledger, query, filters, { limit, includeChildren: !args.rootOnly });
  const format = args.format || "terminal";
  const results = matches.map((m) => resultView(m, ctx));

  if (format === "json") {
    process.stdout.write(
      JSON.stringify({ project: ctx.key, query, filters, count: results.length, results }, null, 2) + "\n"
    );
    return;
  }
  if (format === "md") {
    const lines = [`# Ask — ${query || "(sem termo)"}`, "", `${results.length} resultado(s)`, ""];
    results.forEach((r, i) => {
      lines.push(`## ${i + 1}. ${r.title}`);
      lines.push(`- ${r.date} · ${r.agent || "agent ?"} · ${r.status} · \`${r.id}\`${r.worktree && r.worktree !== "main" ? ` · ${r.worktree}` : ""}`);
      lines.push(`- Nota: [${r.note}](../${r.note})`);
      lines.push(`- ${oneLine(r.snippet, 400)}`);
      if (r.pending.length) lines.push(`- Pendências: ${r.pending.map((p) => oneLine(p, 120)).join("; ")}`);
      lines.push("");
    });
    process.stdout.write(lines.join("\n"));
    return;
  }
  if (!query) process.stdout.write("(sem termo de busca — listando sessões mais recentes que atendem aos filtros)\n");
  process.stdout.write(`query: ${query || "(filtros apenas)"} | ${results.length} resultado(s)\n\n`);
  results.forEach((r, i) => {
    process.stdout.write(`${i + 1}. ${r.title}  [${r.id}]\n`);
    process.stdout.write(
      `   ${r.date} · ${r.agent || "agent ?"} · ${r.status}${r.worktree && r.worktree !== "main" ? ` · ${r.worktree}` : ""} · score ${r.score}\n`
    );
    process.stdout.write(`   nota: ${r.notePath}\n`);
    process.stdout.write(`   ${oneLine(r.snippet, 260)}\n`);
    if (r.pending.length) process.stdout.write(`   pendências: ${r.pending.map((p) => oneLine(p, 100)).join(" | ")}\n`);
    if (r.files.length) process.stdout.write(`   arquivos: ${r.files.join(", ")}\n`);
    process.stdout.write("\n");
  });
  if (!results.length) {
    process.stdout.write("Nenhuma sessão encontrada. Tente termos mais amplos ou remova filtros.\n");
  }
}

main().catch((error) => {
  process.stderr.write(`ask: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
