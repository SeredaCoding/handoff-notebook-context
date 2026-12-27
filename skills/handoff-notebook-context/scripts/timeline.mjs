#!/usr/bin/env node
// timeline.mjs — narrative timeline of retro handoff sessions (HTML, Markdown or JSON).
//
// Usage:
//   node timeline.mjs [--root <dir>] [--since YYYY-MM-DD] [--until YYYY-MM-DD]
//                     [--agent <name>] [--status <status>] [--area <area>] [--theme <tag>]
//                     [--file <path>] [--worktree <name>] [--root-only] [--limit N]
//                     [--format html|md|json] [--output <file>]

import path from "node:path";
import {
  escapeHtml,
  fail,
  formatLocal,
  formatLocalWithOffset,
  localDateKey,
  oneLine,
  parseArgs,
  parseDateBound,
  writeFileAtomic,
} from "./lib/common.mjs";
import { renderTimelineHtml } from "./lib/timelineview.mjs";
import {
  displayStatus,
  effectiveDecisions,
  effectivePending,
  effectiveSummary,
  effectiveThemes,
  loadLedger,
  noteLink,
  projectContext,
  recordsOf,
} from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
import { buildFilterOptions, passesFilters, recordText, normalizeText } from "./lib/insights.mjs";

const FLAGS = {
  "--root": "value",
  "--since": "value",
  "--until": "value",
  "--agent": "value",
  "--status": "value",
  "--area": "value",
  "--theme": "value",
  "--file": "value",
  "--worktree": "value",
  "--session": "value",
  "--root-only": "bool",
  "--limit": "value",
  "--format": "value",
  "--output": "value",
  "--help": "bool",
};

function usage() {
  return [
    "timeline — narrative timeline of the handoff ledger",
    "",
    "Usage: node timeline.mjs [filters] [--format html|md|json] [--output <file>]",
    "",
    "Filters: --since --until --agent --status --area --theme --file --worktree --root-only --limit",
    "Default output: <handoff_dir>/views/timeline.html",
    "",
  ].join("\n");
}

function statusClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "done") return "status-done";
  if (s === "in progress") return "status-progress";
  if (s === "blocked") return "status-blocked";
  return "";
}

function statusLabel(status) {
  const map = { done: "concluída", "in progress": "em andamento", blocked: "bloqueada", unknown: "desconhecida" };
  return map[status] || status;
}

function renderTimelineMarkdown(records) {
  const lines = ["# Timeline — OpenCode sessions", ""];
  let day = null;
  for (const r of records) {
    const d = localDateKey(r.created);
    if (d !== day) {
      day = d;
      lines.push("", `## ${d}`, "");
    }
    const link = `../${noteLink(r)}`;
    lines.push(`### ${formatLocal(r.created).slice(11)} — [${noteTitleFor(r)}](${link})`);
    lines.push(
      `- \`${r.id}\` · ${r.agent || "agent ?"} · ${displayStatus(r)}${r.worktree && r.worktree !== "main" ? ` · ${r.worktree}` : ""}${r.parentId ? " · subagente" : ""}`
    );
    if (r.goal) lines.push(`- **Pedido:** ${oneLine(r.goal, 400)}`);
    if (effectiveSummary(r)) lines.push(`- ${oneLine(effectiveSummary(r), 500)}`);
    const pending = effectivePending(r);
    if (pending.length) lines.push(`- **Pendências:** ${pending.map((p) => oneLine(p, 120)).join("; ")}`);
    lines.push("");
  }
  return lines.join("\n");
}

function slim(record) {
  return {
    id: record.id,
    parentId: record.parentId,
    title: noteTitleFor(record),
    agent: record.agent,
    status: displayStatus(record),
    worktree: record.worktree,
    createdAt: record.created,
    date: formatLocal(record.created),
    goal: record.goal,
    summary: effectiveSummary(record),
    pending: effectivePending(record),
    decisions: effectiveDecisions(record),
    themes: effectiveThemes(record),
    files: (record.filesTouched || []).map((f) => f.path),
    note: noteLink(record),
    outcome: record.outcome,
  };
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
  const format = args.format || "html";
  if (!["html", "md", "json"].includes(format)) fail(`unsupported format: ${format}`, 2);
  const filters = {
    since: parseDateBound(args.since, false),
    until: parseDateBound(args.until, true),
    agent: args.agent,
    status: args.status,
    area: args.area,
    theme: args.theme,
    file: args.file,
    worktree: args.worktree,
    rootOnly: Boolean(args.rootOnly),
    session: args.session,
  };
  let records = recordsOf(ledger, { descending: true }).filter((r) => passesFilters(r, filters, ledger));
  if (args.limit) records = records.slice(0, Number(args.limit));
  let output = args.output;
  let content;
  if (format === "html") {
    content = renderTimelineHtml(ledger, ctx, records);
    output = output || path.join(ctx.viewsDir, "timeline.html");
  } else if (format === "md") {
    content = renderTimelineMarkdown(records);
  } else {
    content = JSON.stringify({ project: ctx.key, generatedAt: new Date().toISOString(), count: records.length, sessions: records.map(slim) }, null, 2) + "\n";
  }
  if (output) {
    writeFileAtomic(output, content);
    process.stdout.write(`${format} timeline (${records.length} sessions) -> ${output}\n`);
  } else {
    process.stdout.write(content);
  }
}

main().catch((error) => {
  process.stderr.write(`timeline: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
