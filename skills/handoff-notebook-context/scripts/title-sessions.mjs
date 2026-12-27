#!/usr/bin/env node
// title-sessions.mjs — propose and apply clearer titles for OpenCode sessions.
//
// Usage:
//   node title-sessions.mjs propose [--root <dir>] [--json]
//   node title-sessions.mjs apply   [--root <dir>] [--group rename|suggested|rename,suggested]
//                                   [--ids id1,id2] [--dry-run] [--limit N] [--json]
//
// `propose` only writes local plan files (title-proposals.json and rename-plan.md).
// `apply` calls OpenCode's PATCH /api/session/{id} and keeps a reversible title-changes.jsonl log.

import fs from "node:fs";
import path from "node:path";
import { fail, parseArgs, writeJsonAtomic, writeFileAtomic } from "./lib/common.mjs";
import { noteFilenameFor } from "./lib/extract.mjs";
import { renameSession } from "./lib/opencode.mjs";
import {
  loadLedger,
  projectContext,
  recomputeRelations,
  renderAllNotes,
  saveLedger,
} from "./lib/ledger.mjs";
import { buildTitlePlan, renderTitlePlanMarkdown } from "./lib/titles.mjs";

const FLAGS = {
  "--root": "value",
  "--json": "bool",
  "--group": "value",
  "--ids": "value",
  "--dry-run": "bool",
  "--limit": "value",
  "--help": "bool",
};

function usage() {
  return [
    "title-sessions — propose/apply clearer session titles from the handoff ledger",
    "",
    "Usage:",
    "  node title-sessions.mjs propose [--root <dir>] [--json]",
    "  node title-sessions.mjs apply [--root <dir>] [--group rename|suggested|rename,suggested]",
    "                                [--ids id1,id2] [--dry-run] [--limit N] [--json]",
    "",
    "Default apply group: rename (clearly deficient titles only).",
    "",
  ].join("\n");
}

function writePlan(ctx, plan) {
  writeJsonAtomic(ctx.proposalsPath, plan);
  writeFileAtomic(ctx.renamePlanPath, renderTitlePlanMarkdown(plan));
}

async function main() {
  const args = parseArgs(process.argv.slice(2), FLAGS);
  if (args.help) {
    process.stdout.write(usage());
    return;
  }
  if (args.unknown && args.unknown.length) fail(`unknown argument: ${args.unknown[0]}`, 2);
  const command = args._[0] || "propose";
  if (!["propose", "apply"].includes(command)) fail(`unknown command: ${command}`, 2);
  const root = path.resolve(args.root || process.cwd());
  const ctx = projectContext(root, { create: command === "apply" && !args.dryRun });
  const ledger = loadLedger(ctx);
  const plan = buildTitlePlan(ledger);

  if (command === "propose") {
    writePlan(ctx, plan);
    const out = {
      plan: ctx.proposalsPath,
      markdown: ctx.renamePlanPath,
      total: plan.total,
      counts: plan.counts,
      rename: plan.entries
        .filter((e) => e.group === "rename")
        .slice(0, 80)
        .map((e) => ({ id: e.id, from: e.currentTitle, to: e.proposedTitle, issues: e.issues })),
      suggested: plan.entries
        .filter((e) => e.group === "suggested")
        .slice(0, 20)
        .map((e) => ({ id: e.id, from: e.currentTitle, to: e.proposedTitle })),
    };
    if (args.json) process.stdout.write(JSON.stringify(out, null, 2) + "\n");
    else {
      process.stdout.write(`title plan: ${ctx.renamePlanPath}\n`);
      process.stdout.write(
        `evaluated: ${plan.total} | rename (necessary): ${plan.counts.rename} | suggested (optional): ${plan.counts.suggested} | keep: ${plan.counts.keep}\n`
      );
      for (const e of plan.entries.filter((x) => x.group === "rename").slice(0, 15)) {
        process.stdout.write(`  [rename] ${e.id}\n    ${JSON.stringify(e.currentTitle)} -> ${JSON.stringify(e.proposedTitle)}\n`);
      }
      if (plan.counts.rename > 15) process.stdout.write(`  … +${plan.counts.rename - 15} more in the plan file\n`);
    }
    return;
  }

  // apply
  const selectedIds = args.ids ? new Set(args.ids.split(",").map((s) => s.trim()).filter(Boolean)) : null;
  const groups = new Set((args.group || "rename").split(",").map((s) => s.trim()).filter(Boolean));
  let targets = plan.entries.filter((e) => {
    if (selectedIds) return selectedIds.has(e.id);
    return groups.has(e.group) && e.changed;
  });
  if (args.limit) targets = targets.slice(0, Number(args.limit));
  const results = [];
  for (const entry of targets) {
    const record = ledger.sessions[entry.id];
    if (!record) continue;
    const oldTitle = entry.currentTitle;
    if (!entry.proposedTitle || entry.proposedTitle === oldTitle) continue;
    if (args.dryRun) {
      results.push({ id: entry.id, ok: true, dryRun: true, from: oldTitle, to: entry.proposedTitle });
      continue;
    }
    try {
      renameSession(entry.id, entry.proposedTitle, { cwd: root });
      record.title = entry.proposedTitle;
      record.titleOriginal = record.titleOriginal ?? oldTitle ?? null;
      record.rename = {
        ...(record.rename || {}),
        applied: true,
        previousTitle: oldTitle,
        newTitle: entry.proposedTitle,
        group: entry.group,
        appliedAt: new Date().toISOString(),
      };
      // Keep note filenames readable after a meaningful title change.
      if (record.noteFile) {
        const oldPath = path.join(ctx.retroDir, record.noteFile);
        const previousFile = record.noteFile;
        const nextFile = noteFilenameFor(record);
        if (nextFile !== previousFile && !fs.existsSync(path.join(ctx.retroDir, nextFile))) {
          if (fs.existsSync(oldPath)) fs.renameSync(oldPath, path.join(ctx.retroDir, nextFile));
          record.noteFile = nextFile;
        }
      }
      fs.appendFileSync(
        ctx.titleLogPath,
        JSON.stringify({ id: entry.id, from: oldTitle, to: entry.proposedTitle, at: new Date().toISOString() }) + "\n",
        "utf8"
      );
      results.push({ id: entry.id, ok: true, from: oldTitle, to: entry.proposedTitle });
    } catch (error) {
      results.push({ id: entry.id, ok: false, error: error.message || String(error) });
    }
  }
  if (!args.dryRun && results.some((r) => r.ok)) {
    recomputeRelations(ledger, ctx);
    renderAllNotes(ctx, ledger);
    saveLedger(ctx, ledger);
    const updatedPlan = buildTitlePlan(ledger);
    writePlan(ctx, updatedPlan);
    if (args.json) writeJsonAtomic(ctx.ledgerPath, ledger);
  }
  const summary = {
    dryRun: Boolean(args.dryRun),
    selected: targets.length,
    applied: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok),
    results,
    plan: ctx.renamePlanPath,
  };
  if (args.json) process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  else {
    process.stdout.write(
      `${args.dryRun ? "DRY RUN" : "APPLIED"} rename: ${summary.applied}/${summary.selected} ok, ${summary.failed.length} failed\n`
    );
    for (const r of results.filter((x) => x.ok).slice(0, 15)) {
      process.stdout.write(`  ${r.id}: ${JSON.stringify(r.from)} -> ${JSON.stringify(r.to)}\n`);
    }
    if (summary.applied > 15) process.stdout.write(`  … +${summary.applied - 15} more\n`);
    for (const f of summary.failed) process.stdout.write(`  FAILED ${f.id}: ${f.error}\n`);
  }
  if (results.length && results.every((r) => !r.ok)) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`title-sessions: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
