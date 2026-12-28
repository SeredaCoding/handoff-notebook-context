#!/usr/bin/env node
// threads.mjs — canonical open threads (deduplicated pending items), with pre-flight resume.
//
// Usage:
//   node threads.mjs [--root <dir>] [--all] [--limit N] [--format terminal|md|html|json] [--output <file>]
//   node threads.mjs --resume <thread-id> [--root <dir>] [--format terminal|md|json]

import path from "node:path";
import { escapeHtml, fail, formatLocal, oneLine, parseArgs, writeFileAtomic } from "./lib/common.mjs";
import { renderThreadsHtml } from "./lib/threadsview.mjs";
import { loadLedger, noteLink, projectContext, recordById } from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
import { buildCanonicalThreads } from "./lib/insights.mjs";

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
    "threads — canonical open threads and resumable briefings",
    "",
    "Usage:",
    "  node threads.mjs [--root <dir>] [--all] [--limit N] [--format terminal|md|html|json] [--output <file>]",
    "  node threads.mjs --resume <thread-id> [--root <dir>] [--format terminal|md|json]",
    "",
    "Thread ids are canonical (cth_...); legacy raw ids (th_...) are also accepted by --resume.",
    "",
  ].join("\n");
}

function view(t, ledger) {
  return {
    id: t.id, text: t.text, category: t.category, confidenceLabel: t.confidenceLabel, topConfidence: t.topConfidence,
    inferenceReason: t.inferenceReason, sourceCount: t.sourceCount, sourceIds: t.sourceIds, sourceTitle: t.sourceTitle,
    ageDays: t.ageDays, agent: t.agent, worktree: t.worktree, themes: t.themes, files: t.files, related: t.related,
    members: t.memberIds.length, memberIds: t.memberIds, possiblyResolvedBy: t.possiblyResolvedBy || null,
  };
}

function renderResume(t, ledger, ctx, format) {
  if (format === "json") return JSON.stringify({ thread: view(t, ledger), ledger: ctx.ledgerPath }, null, 2) + "\n";
  const relatedLines = t.related.length
    ? t.related.slice(0, 5).map((r) => `  - ${r.title} [${r.sessionId}] · confiança ${r.confidence} (${t.confidenceLabel}) · ${r.evidence.join("; ")}`)
    : ["  - nenhuma sessão posterior relacionada"];
  const sourceLines = t.sourceIds.slice(0, 6).map((id) => {
    const rec = recordById(ledger, id);
    return rec ? `  - ${noteTitleFor(rec)} [${id}] — ${formatLocal(rec.created)}` : `  - ${id}`;
  });
  return [
    `# Retomada — ${t.sourceTitle}`,
    "",
    `- Fio canônico: ${t.id} (${t.memberIds.length} pendência(s) agrupada(s) em ${t.sourceCount} sessão(ões))`,
    `- Situação: ${{ retomar: "pronto para retomar", parado: "parado há muito tempo", "sem-retomada": "sem retomada" }[t.category] || t.category} · confiança ${t.confidenceLabel}`,
    `- Origem: ${t.sourceTitle} (${t.sourceIds[0]}) — ${formatLocal(t.createdAt)}`,
    `- Nota de origem: ${t.sourceNote ? path.join(ctx.retroDir, path.basename(t.sourceNote)) : "—"}`,
    `- Pendência: ${t.text}`,
    `- Por que este fio existe: ${t.inferenceReason}`,
    `- Arquivos: ${t.files.join(", ") || "—"}`,
    "",
    "## Possível continuidade (inferida)",
    ...relatedLines,
    "",
    "## Sessões de origem",
    ...sourceLines,
    "",
    "## Antes de editar",
    "- Confirme se a pendência ainda existe no código atual (git status / git log / git diff).",
    "- Rode o branch guard: `node scripts/branchguard.mjs check --json`.",
    "- Leia a nota de origem e, se útil, as sessões relacionadas.",
    "",
  ].join("\n");
}

async function main() {
  const args = parseArgs(process.argv.slice(2), FLAGS);
  if (args.help) { process.stdout.write(usage()); return; }
  if (args.unknown && args.unknown.length) fail(`unknown argument: ${args.unknown[0]}`, 2);
  const root = path.resolve(args.root || process.cwd());
  const ctx = projectContext(root, { create: false });
  const ledger = loadLedger(ctx);
  const threads = buildCanonicalThreads(ledger);
  const format = args.format || (args.resume ? "terminal" : "html");

  if (args.resume) {
    const id = args.resume;
    const t = threads.find((x) => x.id === id) || threads.find((x) => x.memberIds.includes(id));
    if (!t) fail(`thread not found: ${id}`, 1);
    const out = renderResume(t, ledger, ctx, format);
    if (args.output) { writeFileAtomic(args.output, out); process.stdout.write(`resume -> ${args.output}\n`); } else process.stdout.write(out);
    return;
  }

  let list = threads.slice().sort((a, b) => a.createdAt - b.createdAt);
  if (format === "terminal" && !args.all && !args.limit) list = list.slice(0, 40);
  if (args.limit) list = threads.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, Number(args.limit));

  if (format === "json") {
    process.stdout.write(JSON.stringify({ project: ctx.key, count: list.length, total: threads.length, threads: list.map((t) => view(t, ledger)) }, null, 2) + "\n");
  } else if (format === "md") {
    const lines = ["# Open threads (canonical)", "", `${threads.length} canonical thread(s)`, ""];
    for (const t of list) {
      lines.push(`## ${t.id} — ${t.sourceTitle}`);
      lines.push(`- ${formatLocal(t.createdAt)} · ${t.agent || "agent ?"} · ${t.category} · confiança ${t.confidenceLabel} · ${t.memberIds.length} pendência(s) agrupada(s)`);
      lines.push(`- **Pendência:** ${t.text}`);
      lines.push(`- **Nota:** ${t.sourceNote || "—"}`);
      if (t.files.length) lines.push(`- **Arquivos:** ${t.files.join(", ")}`);
      if (t.related.length) lines.push(`- **Possível continuidade (inferida):** ${t.related.slice(0, 3).map((r) => `${r.title} [${r.sessionId}] (${r.confidence})`).join("; ")}`);
      lines.push("");
    }
    process.stdout.write(lines.join("\n"));
  } else if (format === "html") {
    const output = args.output || path.join(ctx.viewsDir, "threads.html");
    writeFileAtomic(output, renderThreadsHtml(threads, ctx, ledger));
    process.stdout.write(`html threads (${threads.length} canonical, ${threads.reduce((n, t) => n + t.memberIds.length, 0)} grouped pending) -> ${output}\n`);
  } else {
    process.stdout.write(`${threads.length} fio(s) canônico(s), ${threads.reduce((n, t) => n + t.memberIds.length, 0)} pendência(s) agrupada(s)${list.length < threads.length ? `, mostrando ${list.length}` : ""}\n\n`);
    for (const t of list) {
      process.stdout.write(`${t.id}  ${formatLocal(t.createdAt)}  [${t.category}]  confiança ${t.confidenceLabel}  ${t.sourceTitle}\n`);
      process.stdout.write(`  pendência: ${oneLine(t.text, 180)}\n`);
      if (t.related.length) process.stdout.write(`  possível continuidade: ${t.related[0].title} (${t.related[0].confidence})\n`);
    }
  }
}

main().catch((error) => {
  process.stderr.write(`threads: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
