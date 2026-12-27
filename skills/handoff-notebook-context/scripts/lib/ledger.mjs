// Project-scoped ledger, handoff note rendering and INDEX/ARCHIVE maintenance.

import fs from "node:fs";
import path from "node:path";
import { ensureProject, projectInfo } from "../projkey.mjs";
import {
  ensureDir,
  filenameStamp,
  formatLocal,
  formatLocalWithOffset,
  localDateKey,
  mdCell,
  oneLine,
  readJson,
  slugify,
  toPosix,
  writeFileAtomic,
  writeJsonAtomic,
} from "./common.mjs";
import { isPlaceholderTitle, noteTitleFor } from "./extract.mjs";

export function projectContext(root, { create = false } = {}) {
  const info = create ? ensureProject(root) : projectInfo(root);
  return {
    ...info,
    retroDir: path.join(info.dir, "retro"),
    viewsDir: path.join(info.dir, "views"),
    ledgerPath: path.join(info.dir, "ledger.json"),
    archivePath: path.join(info.dir, "ARCHIVE.md"),
    indexPath: path.join(info.dir, "INDEX.md"),
    renamePlanPath: path.join(info.dir, "rename-plan.md"),
    proposalsPath: path.join(info.dir, "title-proposals.json"),
    titleLogPath: path.join(info.dir, "title-changes.jsonl"),
  };
}

export function emptyLedger(ctx) {
  const now = new Date().toISOString();
  return {
    version: 1,
    project: { key: ctx.key, root: ctx.root, identity: ctx.identity, dirs: [] },
    generatedAt: now,
    updatedAt: now,
    sessions: {},
  };
}

export function loadLedger(ctx) {
  const ledger = readJson(ctx.ledgerPath, null);
  if (!ledger) return emptyLedger(ctx);
  if (!ledger.sessions || typeof ledger.sessions !== "object") ledger.sessions = {};
  ledger.version = ledger.version || 1;
  ledger.project = ledger.project || {};
  ledger.project.key = ctx.key;
  ledger.project.root = ledger.project.root || ctx.root;
  ledger.project.dirs = Array.isArray(ledger.project.dirs) ? ledger.project.dirs : [];
  return ledger;
}

export function saveLedger(ctx, ledger) {
  ledger.updatedAt = new Date().toISOString();
  ensureDir(ctx.dir);
  writeJsonAtomic(ctx.ledgerPath, ledger);
}

export function recordsOf(ledger, { descending = false } = {}) {
  const list = Object.values(ledger.sessions || {});
  list.sort((a, b) => (a.created || 0) - (b.created || 0) || String(a.id).localeCompare(String(b.id)));
  return descending ? list.reverse() : list;
}

export function recordById(ledger, id) {
  return ledger.sessions && ledger.sessions[id] ? ledger.sessions[id] : null;
}

export function sameDirectory(a, b) {
  if (!a || !b) return false;
  return toPosix(a).replace(/\/+$/, "").toLowerCase() === toPosix(b).replace(/\/+$/, "").toLowerCase();
}

export function worktreeLabel(directory, mainRoot) {
  if (!directory) return "unknown";
  if (sameDirectory(directory, mainRoot)) return "main";
  const clean = toPosix(directory).replace(/\/+$/, "");
  const base = clean.split("/").filter(Boolean).pop() || clean;
  return base === path.basename(toPosix(mainRoot).replace(/\/+$/, "")) ? "main" : base;
}

export function recomputeRelations(ledger, ctx) {
  const records = recordsOf(ledger);
  const byId = new Map(records.map((r) => [r.id, r]));
  for (const record of records) {
    record.childIds = [];
    record.worktree = worktreeLabel(record.directory, ctx.root);
    record.goodTitle = !isPlaceholderTitle(record.title);
    record.noteTitle = noteTitleFor(record);
  }
  for (const record of records) {
    if (record.parentId && byId.has(record.parentId)) {
      const parent = byId.get(record.parentId);
      if (!parent.childIds.includes(record.id)) parent.childIds.push(record.id);
    }
  }
  for (const record of records) {
    record.childIds.sort((a, b) => (byId.get(a)?.created || 0) - (byId.get(b)?.created || 0));
  }
  return records;
}

export function notePathFor(ctx, record) {
  if (!record.noteFile) {
    const stamp = filenameStamp(record.created);
    const short = String(record.id).replace(/^ses_/, "").slice(-6);
    const slug = slugify(noteTitleFor(record), 44);
    record.noteFile = `${stamp}-${slug}-${short}.md`;
  }
  return path.join(ctx.retroDir, record.noteFile);
}

export function noteLink(record) {
  return `retro/${record.noteFile || ""}`;
}

export function displayStatus(record) {
  return (record.llm && record.llm.status) || record.status || "unknown";
}

export function effectiveSummary(record) {
  return (record.llm && record.llm.summary) || record.summary || "";
}

export function effectiveDecisions(record) {
  return (record.llm && Array.isArray(record.llm.decisions) && record.llm.decisions) || record.decisions || [];
}

export function effectivePending(record) {
  return (record.llm && Array.isArray(record.llm.pending) && record.llm.pending) || record.pending || [];
}

export function effectiveThemes(record) {
  const themes = (record.llm && Array.isArray(record.llm.themes) && record.llm.themes) || [];
  const cleaned = themes.map((t) => oneLine(t, 28)).filter(Boolean);
  if (cleaned.length) return [...new Set(cleaned)].slice(0, 4);
  const areas = Array.isArray(record.areas) && record.areas.length ? record.areas : ["conversation"];
  return areas.slice(0, 3);
}

function bulletList(items, fallback, max = 6) {
  const list = (items || []).filter(Boolean).slice(0, max);
  if (!list.length) return [`- ${fallback}`];
  return list.map((item) => `- ${oneLine(item, 300)}`);
}

function nodeLabel(ledger, id) {
  const record = ledger.sessions?.[id];
  if (!record) return id;
  return `${noteTitleFor(record)} (${id})`;
}

export function renderNote(ctx, record, ledger) {
  record.noteTitle = noteTitleFor(record);
  const lines = [];
  lines.push(`# Handoff — ${record.noteTitle}`);
  lines.push(`- Date: ${formatLocalWithOffset(record.created)}`);
  lines.push(`- Project: ${ctx.key} | Root: ${toPosix(ctx.root)}`);
  lines.push(`- Source session: ${record.id}`);
  lines.push(`- Mode: retroactive (reconstructed from OpenCode transcript on ${localDateKey(Date.now())})`);
  lines.push(
    `- Session window: ${formatLocalWithOffset(record.created)} → ${formatLocalWithOffset(record.updated)} | Agent: ${
      record.agent || "unknown"
    } | Outcome: ${record.outcome || "unknown"} | Status: ${displayStatus(record)}`
  );
  if (record.parentId) lines.push(`- Parent session: ${nodeLabel(ledger, record.parentId)}`);
  if (record.forkFrom) lines.push(`- Forked from: ${nodeLabel(ledger, record.forkFrom)}`);
  if (record.childIds && record.childIds.length) {
    const kids = record.childIds.slice(0, 6).map((id) => {
      const child = ledger.sessions?.[id];
      return child ? `${noteTitleFor(child)} [${id}]` : id;
    });
    const extra = record.childIds.length > 6 ? `, +${record.childIds.length - 6} more` : "";
    lines.push(`- Subagents (${record.childIds.length}): ${kids.join("; ")}${extra}`);
  }
  lines.push(`- Branch / commit / working tree: not captured (retroactive)`);
  lines.push(`- Worktree: ${record.worktree || "unknown"}`);
  lines.push(`- Validity: historical snapshot; verify current state (git status/log/diff) before acting.`);
  lines.push(
    `- Summary source: ${
      record.llm && record.llm.model ? `llm (${record.llm.model})` : "deterministic extraction"
    }`
  );
  lines.push("");
  lines.push("## Goal");
  lines.push(oneLine(record.goal || "(not captured)", 800) || "(not captured)");
  lines.push("");
  lines.push("## Summary");
  const summary = oneLine(effectiveSummary(record), 1400);
  lines.push(summary || "(not captured)");
  lines.push("");
  lines.push("## Touched artifacts");
  const files = Array.isArray(record.filesTouched) ? record.filesTouched : [];
  if (files.length) {
    const top = files.slice(0, 24).map((f) => `\`${f.path}\``);
    const extra = files.length > 24 ? ` (+${files.length - 24} more in ledger.json)` : "";
    lines.push(`- Files (${files.length}): ${top.join(", ")}${extra}`);
  } else {
    lines.push("- Files: none captured from edit/write tools");
  }
  lines.push(`- Areas: ${(record.areas || []).join(", ") || "none"}`);
  if (record.checks && record.checks.length) lines.push(`- Checks run: ${record.checks.join(", ")}`);
  if (record.skills && record.skills.length) lines.push(`- Skills used: ${record.skills.join(", ")}`);
  if (record.commitCommands) lines.push(`- Commit commands observed: ${record.commitCommands}`);
  lines.push("");
  lines.push("## Decisions and rules learned");
  lines.push(...bulletList(effectiveDecisions(record), "None captured."));
  lines.push("");
  lines.push("## Impact on other areas");
  lines.push(
    `- Areas touched: ${(record.areas || ["none"]).join(", ")}. Review dependent files/tests before reusing these decisions.`
  );
  lines.push("");
  lines.push("## Pending / next step");
  lines.push(...bulletList(effectivePending(record), "None identified."));
  lines.push("");
  lines.push("## Suggested skills");
  const skills = (record.skills || []).filter(Boolean);
  lines.push(...(skills.length ? skills.map((s) => `- ${s}`) : ["- None"]));
  lines.push("");
  return lines.join("\n");
}

export function writeNote(ctx, record, ledger) {
  ensureDir(ctx.retroDir);
  const file = notePathFor(ctx, record);
  writeFileAtomic(file, renderNote(ctx, record, ledger));
  return file;
}

function readLinesIfExists(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function parseMarkdownRows(content) {
  const rows = [];
  for (const line of String(content || "").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || /^\|[\s:|-]+\|$/.test(trimmed)) continue;
    const cells = trimmed
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split(/(?<!\\)\|/)
      .map((c) => c.replace(/\\\|/g, "|").trim());
    if (cells[0]?.toLowerCase() === "date") continue;
    rows.push(cells);
  }
  return rows;
}

export function renderArchive(ctx, ledger, existingContent = "") {
  const existingRows = parseMarkdownRows(existingContent).filter(
    (cells) => !(cells[1] || "").includes("retro/") && !(cells[3] || "").startsWith("ses_")
  );
  const rows = recordsOf(ledger, { descending: true }).map((record) => {
    const title = noteTitleFor(record);
    const link = `[${mdCell(record.noteFile)}](${noteLink(record)})`;
    return `| ${formatLocal(record.created)} | ${link} | ${mdCell(title)} | ${record.id} |`;
  });
  const manual = existingRows.map((cells) => `| ${cells.join(" | ")} |`);
  const lines = [
    `# Handoff archive — ${ctx.key}`,
    "",
    "| Date | File | Title | Source session |",
    "|---|---|---|---|",
    ...rows,
    ...manual,
    "",
  ];
  return lines.join("\n");
}

export function renderIndex(ctx, ledger, existingContent = "") {
  const existingRows = parseMarkdownRows(existingContent).filter((cells) => !(cells[1] || "").includes("retro/"));
  const entries = [];
  for (const record of recordsOf(ledger)) {
    const summary = oneLine(effectiveSummary(record), 90) || "(no summary)";
    entries.push({
      date: formatLocal(record.created),
      cells: [
        formatLocal(record.created),
        `[${mdCell(record.noteFile)}](${noteLink(record)})`,
        mdCell(noteTitleFor(record)),
        mdCell(displayStatus(record)),
        mdCell(summary),
      ],
    });
  }
  for (const cells of existingRows) {
    entries.push({
      date: cells[0] || "",
      cells: cells.map((c) => c.replace(/\|/g, "\\|")),
    });
  }
  entries.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const top = entries.slice(0, 8);
  const lines = [
    `# Handoff index — ${ctx.key}`,
    "",
    "| Date | File | Title | Status | Key impact |",
    "|---|---|---|---|---|",
    ...top.map((e) => `| ${e.cells.join(" | ")} |`),
    "",
  ];
  return lines.join("\n");
}

export function rebuildIndexes(ctx, ledger) {
  const existingArchive = readLinesIfExists(ctx.archivePath);
  const existingIndex = readLinesIfExists(ctx.indexPath);
  writeFileAtomic(ctx.archivePath, renderArchive(ctx, ledger, existingArchive));
  writeFileAtomic(ctx.indexPath, renderIndex(ctx, ledger, existingIndex));
}

export function renderAllNotes(ctx, ledger) {
  ensureDir(ctx.retroDir);
  for (const record of recordsOf(ledger)) {
    record.noteTitle = noteTitleFor(record);
    writeNote(ctx, record, ledger);
  }
  rebuildIndexes(ctx, ledger);
}

export function summarizeLedger(ledger) {
  const records = recordsOf(ledger);
  const roots = records.filter((r) => !r.parentId);
  const children = records.filter((r) => r.parentId);
  const llm = records.filter((r) => r.llm).length;
  return {
    total: records.length,
    roots: roots.length,
    subagents: children.length,
    polished: llm,
    first: records.length ? formatLocal(records[0].created) : null,
    last: records.length ? formatLocal(records[records.length - 1].created) : null,
  };
}
