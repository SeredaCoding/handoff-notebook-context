#!/usr/bin/env node
// threads.mjs — open threads (pending items) inferred from the ledger, with possible continuations.
//
// Usage:
//   node threads.mjs [--root <dir>] [--all] [--limit N] [--format terminal|md|html|json] [--output <file>]
//   node threads.mjs --resume <thread-id> [--root <dir>] [--format terminal|md|json]

import path from "node:path";
import {
  escapeHtml,
  fail,
  formatLocal,
  localDateKey,
  oneLine,
  parseArgs,
  writeFileAtomic,
} from "./lib/common.mjs";
import { renderThreadsHtml } from "./lib/threadsview.mjs";
import { loadLedger, noteLink, projectContext, recordById } from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
import { buildThreads } from "./lib/insights.mjs";

const FLAGS = {
  "--root": "value",
  "--all": "bool",
  "--limit": "value",
  "--format": "value",
  "--output": "value",
  "--resume": "value",
  "--help": "bool",
};

function usage() {
  return [
    "threads — open threads and resumable briefings",
    "",
    "Usage:",
    "  node threads.mjs [--root <dir>] [--all] [--limit N] [--format terminal|md|html|json] [--output <file>]",
    "  node threads.mjs --resume <thread-id> [--root <dir>] [--format terminal|md|json]",
    "",
    "Default HTML output: <handoff_dir>/views/threads.html",
    "",
  ].join("\n");
}

function threadView(t, ledger) {
  const record = recordById(ledger, t.sessionId);
  return {
    id: t.id,
    text: t.text,
    sessionId: t.sessionId,
    sessionTitle: record ? noteTitleFor(record) : t.sessionId,
    date: formatLocal(t.createdAt),
    agent: t.agent,
    worktree: t.worktree,
    files: t.files,
    themes: t.themes,
    note: record ? noteLink(record) : null,
    related: t.related,
    possiblyResolvedBy: t.possiblyResolvedBy || null,
    inferred: true,
  };
}

function ageDays(ms) {
  return Math.max(0, Math.floor((Date.now() - ms) / 86400000));
}

function renderThreadsMd(threads, ledger) {
  const lines = ["# Open threads", "", `${threads.length} thread(s)`, ""];
  for (const t of threads) {
    const v = threadView(t, ledger);
    lines.push(`## ${t.id} — ${v.sessionTitle}`);
    lines.push(`- ${v.date} · ${v.agent || "agent ?"} · \`${t.sessionId}\` · ${ageDays(t.createdAt)} day(s)`);
    lines.push(`- **Pendência:** ${t.text}`);
    if (v.note) lines.push(`- **Nota:** [${v.note}](../${v.note})`);
    if (t.files.length) lines.push(`- **Arquivos:** ${t.files.join(", ")}`);
    if (t.related.length) {
      lines.push("- **Possível continuidade (inferida):**");
      for (const r of t.related) lines.push(`  - ${r.title} [${r.sessionId}] · confiança ${r.confidence} · ${r.evidence.join("; ")}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

function renderResume(t, ledger, ctx, format) {
  const v = threadView(t, ledger);
  const lines = [
    `# Retomada — ${v.sessionTitle}`,
    "",
    `- Fio: ${t.id}`,
    `- Sessão de origem: ${v.sessionTitle} (${t.sessionId}) — ${v.date}`,
    `- Nota: ${path.join(ctx.retroDir, recordById(ledger, t.sessionId)?.noteFile || "")}`,
    `- Pendência: ${t.text}`,
    `- Arquivos: ${v.files.join(", ") || "—"}`,
    t.related.length ? `- Possível continuidade (inferida):` : `- Possível continuidade: nenhuma detectada`,
    ...t.related.slice(0, 4).map((r) => `  - ${r.title} [${r.sessionId}] · confiança ${r.confidence} · ${r.evidence.join("; ")}`),
    "",
    "## Antes de editar",
    "- Confirme se a pendência ainda existe no código atual (git status / git log / git diff).",
    "- Rode o branch guard: `node scripts/branchguard.mjs check --json`.",
    "- Leia a nota de origem e, se útil, as sessões relacionadas.",
    "",
  ];
  if (format === "json") return JSON.stringify({ thread: v, ledger: ctx.ledgerPath }, null, 2) + "\n";
  return lines.join("\n");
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
  ctx.ledger = ledger;
  const threads = buildThreads(ledger);
  const format = args.format || (args.resume ? "terminal" : "html");

  if (args.resume) {
    const t = threads.find((x) => x.id === args.resume);
    if (!t) fail(`thread not found: ${args.resume}`, 1);
    const out = renderResume(t, ledger, ctx, format);
    if (args.output) { writeFileAtomic(args.output, out); process.stdout.write(`resume -> ${args.output}\n`); }
    else process.stdout.write(out);
    return;
  }

  let list = threads.slice().sort((a, b) => a.createdAt - b.createdAt);
  if (format === "terminal" && !args.all && !args.limit) list = list.slice(0, 40);
  if (args.limit) list = threads.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, Number(args.limit));

  if (format === "json") {
    process.stdout.write(JSON.stringify({ project: ctx.key, count: list.length, threads: list.map((t) => threadView(t, ledger)) }, null, 2) + "\n");
  } else if (format === "md") {
    process.stdout.write(renderThreadsMd(list, ledger));
  } else if (format === "html") {
    const output = args.output || path.join(ctx.viewsDir, "threads.html");
    writeFileAtomic(output, renderThreadsHtml(list, ctx));
    process.stdout.write(`html threads (${list.length}) -> ${output}\n`);
  } else {
    process.stdout.write(`${threads.length} thread(s) extraído(s)${list.length < threads.length ? `, mostrando ${list.length}` : ""}\n\n`);
    for (const t of list) {
      const v = threadView(t, ledger);
      process.stdout.write(`${t.id}  ${v.date}  ${v.agent || "agent ?"}  ${v.sessionTitle}\n`);
      process.stdout.write(`  pendência: ${oneLine(t.text, 180)}\n`);
      if (t.related.length) process.stdout.write(`  possível continuidade: ${t.related[0].title} (${t.related[0].confidence})\n`);
    }
  }
}

main().catch((error) => {
  process.stderr.write(`threads: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
