#!/usr/bin/env node
// retro.mjs — backfill project-scoped handoff notes from OpenCode session exports.
//
// Usage:
//   node retro.mjs [--root <dir>] [--apply] [--all] [--since YYYY-MM-DD] [--until YYYY-MM-DD]
//                  [--session <id>]... [--limit N] [--force] [--json]
//                  [--source opencode|json] [--input <file-or-dir>]
//
// Without --apply it is a read-only dry run.

import fs from "node:fs";
import path from "node:path";
import { fail, formatLocal, parseArgs, parseDateBound } from "./lib/common.mjs";
import { exportSession, listProjectSessions } from "./lib/opencode.mjs";
import { extractSession, noteFilenameFor, noteTitleFor } from "./lib/extract.mjs";
import {
  loadLedger,
  notePathFor,
  projectContext,
  recomputeRelations,
  recordsOf,
  renderAllNotes,
  saveLedger,
  summarizeLedger,
} from "./lib/ledger.mjs";

const FLAGS = {
  "--root": "value",
  "--apply": "bool",
  "--all": "bool",
  "--since": "value",
  "--until": "value",
  "--session": "multi",
  "--limit": "value",
  "--force": "bool",
  "--json": "bool",
  "--source": "value",
  "--input": "value",
  "--help": "bool",
};

function usage() {
  return [
    "retro — backfill handoff notes from OpenCode sessions (read-only unless --apply)",
    "",
    "Usage: node retro.mjs [options]",
    "",
    "Options:",
    "  --root <dir>        Project directory (default: cwd)",
    "  --apply             Write notes, ledger.json, ARCHIVE.md and INDEX.md",
    "  --all               Include subagent (child) sessions; default is root sessions only",
    "  --since <date>      Include sessions created on/after YYYY-MM-DD",
    "  --until <date>      Include sessions created on/before YYYY-MM-DD",
    "  --session <id>      Limit to a session id (repeatable)",
    "  --limit <n>         Process only the first N matching sessions",
    "  --force             Re-export and re-extract even when a note already exists",
    "  --source <kind>     opencode (default) or json (fixtures/testing)",
    "  --input <path>      JSON export file or directory (with --source json)",
    "  --json              Print machine-readable summary",
    "",
  ].join("\n");
}

function loadJsonExports(input) {
  if (!input) fail("--source json requires --input <file-or-dir>");
  const stat = fs.statSync(input);
  const files = stat.isDirectory()
    ? fs.readdirSync(input).filter((f) => f.toLowerCase().endsWith(".json")).sort().map((f) => path.join(input, f))
    : [input];
  const exports = [];
  for (const file of files) {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!data || !data.info) continue;
    exports.push(data);
  }
  return exports;
}

function sessionItemFromExport(data) {
  const info = data.info;
  return {
    id: info.id,
    title: info.title ?? null,
    parentID: info.parentID || info.parentId || null,
    time: {
      created: info.time?.created,
      updated: info.time?.updated,
    },
    location: { directory: info.location?.directory || null },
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
  const source = args.source || "opencode";
  const ctx = projectContext(root, { create: Boolean(args.apply) });
  const ledger = loadLedger(ctx);
  const jsonExports = source === "json" ? loadJsonExports(args.input) : null;
  const jsonExportMap = jsonExports ? new Map(jsonExports.map((e) => [e.info.id, e])) : null;

  let items;
  let projectId = null;
  if (source === "json") {
    items = jsonExports.map(sessionItemFromExport);
  } else if (source === "opencode") {
    const listed = listProjectSessions({ cwd: root });
    projectId = listed.projectId;
    items = listed.sessions;
  } else {
    fail(`unsupported --source: ${source}`);
  }

  const allDirs = new Set([ctx.root]);
  for (const item of items) if (item.location?.directory) allDirs.add(item.location.directory);
  const roots = [...allDirs].map((d) => d.replace(/\\/g, "/"));

  const since = parseDateBound(args.since, false);
  const until = parseDateBound(args.until, true);
  const sessionFilter = args.session && args.session.length ? new Set(args.session) : null;
  const includeAll = Boolean(args.all);

  let targets = items.filter((item) => {
    if (sessionFilter) return sessionFilter.has(item.id);
    if (!includeAll && item.parentID) return false;
    const created = Number(item.time?.created) || 0;
    if (since && created < since) return false;
    if (until && created > until) return false;
    return true;
  });
  targets.sort((a, b) => (Number(a.time?.created) || 0) - (Number(b.time?.created) || 0));
  if (args.limit) targets = targets.slice(0, Number(args.limit));

  const extraction = {
    extracted: 0,
    skipped: 0,
    failed: [],
    planned: [],
  };

  for (const item of targets) {
    const existing = ledger.sessions[item.id];
    const noteExists = existing && existing.noteFile && fs.existsSync(path.join(ctx.retroDir, existing.noteFile));
    const unchanged =
      existing &&
      noteExists &&
      !args.force &&
      existing.sourceUpdated &&
      Number(existing.sourceUpdated) === Number(item.time?.updated);
    if (unchanged) {
      extraction.skipped++;
      continue;
    }
    let data;
    try {
      data = jsonExports ? jsonExportMap.get(item.id) : exportSession(item.id, { cwd: root });
      if (!data) throw new Error("export not found");
    } catch (error) {
      extraction.failed.push({ id: item.id, error: error.message || String(error) });
      continue;
    }
    let fresh;
    try {
      fresh = extractSession(data, { projectRoot: ctx.root, roots });
    } catch (error) {
      extraction.failed.push({ id: item.id, error: error.message || String(error) });
      continue;
    }

    const transcriptChanged = existing && existing.transcriptHash !== fresh.transcriptHash;
    const previousTitle = existing?.title ?? fresh.title ?? null;
    const merged = {
      ...(existing || {}),
      ...fresh,
      titleOriginal: existing?.titleOriginal !== undefined ? existing.titleOriginal : fresh.title,
      title: item.title !== undefined ? item.title : fresh.title,
      sourceUpdated: Number(item.time?.updated) || fresh.updated,
      sourceProjectId: projectId || existing?.sourceProjectId || null,
      noteFile: existing?.noteFile || null,
      llm: transcriptChanged ? null : existing?.llm || null,
      summarySource: transcriptChanged ? "deterministic" : existing?.summarySource || "deterministic",
      rename: existing?.rename || null,
      previousTitle: existing?.previousTitle ?? previousTitle,
    };
    if (!merged.noteFile) {
      merged.noteFile = noteFilenameFor(merged);
    }
    // Display title is computed from the fresh/merged record; make sure note filenames do not drift.
    merged.displayTitle = noteTitleFor(merged);
    extraction.extracted++;
    extraction.planned.push({
      id: merged.id,
      title: noteTitleFor(merged),
      noteFile: merged.noteFile,
      created: formatLocal(merged.created),
      parentId: merged.parentId,
    });
    if (args.apply) ledger.sessions[merged.id] = merged;
  }

  if (args.apply) {
    for (const dir of allDirs) {
      if (!ledger.project.dirs.includes(dir)) ledger.project.dirs.push(dir);
    }
    ledger.project.source = source;
    recomputeRelations(ledger, ctx);
    renderAllNotes(ctx, ledger);
    saveLedger(ctx, ledger);
  }

  const summary = {
    dryRun: !args.apply,
    project: ctx.key,
    dir: ctx.dir,
    ledger: ctx.ledgerPath,
    notesDir: ctx.retroDir,
    source,
    matched: targets.length,
    extracted: extraction.extracted,
    skipped: extraction.skipped,
    failed: extraction.failed,
    ledgerSummary: args.apply ? summarizeLedger(ledger) : null,
    sample: extraction.planned.slice(0, 12),
  };

  if (args.json) {
    process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  } else {
    const lines = [];
    lines.push(`project: ${ctx.key}`);
    lines.push(`store:   ${ctx.dir}`);
    lines.push(`mode:    ${args.apply ? "APPLY" : "DRY RUN (use --apply to write)"}`);
    lines.push(`source:  ${source}${projectId ? ` (project ${projectId})` : ""}`);
    lines.push(
      `matched: ${targets.length} | extracted: ${extraction.extracted} | skipped: ${extraction.skipped} | failed: ${
        extraction.failed.length
      }`
    );
    if (extraction.planned.length) {
      lines.push("planned notes:");
      for (const p of extraction.planned.slice(0, 12)) {
        lines.push(`  ${p.created}  ${p.id}  ${p.noteFile}`);
        lines.push(`      ${p.title}`);
      }
      if (extraction.planned.length > 12) lines.push(`  … +${extraction.planned.length - 12} more`);
    }
    for (const f of extraction.failed.slice(0, 10)) lines.push(`  FAILED ${f.id}: ${f.error}`);
    if (args.apply) {
      const s = summarizeLedger(ledger);
      lines.push(
        `ledger: ${s.total} sessions (${s.roots} roots, ${s.subagents} subagents), ${s.polished} llm-polished`
      );
      lines.push(`notes:  ${ctx.retroDir}`);
      lines.push(`index:  ${ctx.indexPath}`);
      lines.push(`archive: ${ctx.archivePath}`);
    }
    process.stdout.write(lines.join("\n") + "\n");
  }

  if (extraction.failed.length && targets.length === extraction.failed.length) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`retro: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
