#!/usr/bin/env node
// graph.mjs — work constellation graph: sessions linked to files, specs, skills and each other.
//
// Usage:
//   node graph.mjs [--root <dir>] [--around <path-or-text>] [--max-files N | --all-files]
//                  [--format html|json|mermaid] [--output <file>]

import path from "node:path";
import { escapeHtml, fail, oneLine, parseArgs, writeFileAtomic } from "./lib/common.mjs";
import { renderGraphHtml } from "./lib/graphview.mjs";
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
import { areaOf, noteTitleFor } from "./lib/extract.mjs";
import { buildThreads, searchRecords } from "./lib/insights.mjs";

const FLAGS = {
  "--root": "value",
  "--around": "value",
  "--max-files": "value",
  "--all-files": "bool",
  "--format": "value",
  "--output": "value",
  "--help": "bool",
};

function usage() {
  return [
    "graph — constellation of sessions, files, specs, skills and continuations",
    "",
    "Usage: node graph.mjs [--root <dir>] [--around <path-or-text>] [--max-files N | --all-files]",
    "                      [--format html|json|mermaid] [--output <file>]",
    "",
    "Default output: <handoff_dir>/views/graph.html",
    "",
  ].join("\n");
}

function selectSessions(ledger, around) {
  const records = recordsOf(ledger);
  if (!around) return { records, focused: false };
  const byId = new Map(records.map((r) => [r.id, r]));
  const needle = String(around).toLowerCase().replace(/\\/g, "/");
  const fileMatches = records.filter((r) =>
    (r.filesTouched || []).some((f) => f.path.toLowerCase().includes(needle))
  );
  const textMatches = searchRecords(ledger, around, {}, { limit: 10, includeChildren: true }).map((r) => r.record);
  const seed = new Map();
  for (const r of [...fileMatches, ...textMatches]) {
    seed.set(r.id, r);
    if (r.parentId && byId.has(r.parentId)) seed.set(r.parentId, byId.get(r.parentId));
    for (const child of r.childIds || []) if (byId.has(child)) seed.set(child, byId.get(child));
  }
  return { records: [...seed.values()], focused: true };
}

export function buildGraph(ledger, { around, maxFiles = 120, allFiles = false } = {}) {
  const { records, focused } = selectSessions(ledger, around);
  const ids = new Set(records.map((r) => r.id));
  const nodes = new Map();
  const edges = [];
  const edgeKeys = new Set();
  const addEdge = (source, target, type, weight = 1) => {
    if (source === target) return;
    const key = `${source}→${target}:${type}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ source, target, type, weight });
  };

  const fileCounts = new Map();
  for (const r of records) for (const f of r.filesTouched || []) fileCounts.set(f.path, (fileCounts.get(f.path) || 0) + 1);
  const fileList = [...fileCounts.entries()].sort((a, b) => b[1] - a[1]);
  const keepFiles = new Set((allFiles ? fileList : fileList.slice(0, maxFiles)).map(([p]) => p));

  for (const r of records) {
    const status = displayStatus(r);
    nodes.set(r.id, {
      id: r.id,
      type: "session",
      kind: r.parentId ? "subagent" : "root",
      label: noteTitleFor(r),
      agent: r.agent,
      status,
      worktree: r.worktree,
      created: r.created,
      note: noteLink(r),
      pending: effectivePending(r).length,
      themes: effectiveThemes(r),
      group: (r.areas || [])[0] || "conversation",
      summary: oneLine(effectiveSummary(r), 360),
      decisions: effectiveDecisions(r).slice(0, 4).map((x) => oneLine(x, 200)),
      pendingItems: effectivePending(r).slice(0, 4).map((x) => oneLine(x, 200)),
      files: (r.filesTouched || []).length,
      search: `${noteTitleFor(r)} ${r.goal || ""} ${effectiveSummary(r)} ${effectiveThemes(r).join(" ")} ${r.id} ${r.agent || ""} ${(r.filesTouched || []).map((f) => f.path).join(" ")}`.toLowerCase(),
    });
    for (const f of r.filesTouched || []) {
      if (!keepFiles.has(f.path)) continue;
      const fid = `file:${f.path}`;
      if (!nodes.has(fid)) {
        const isSpec = /^(specs|docs)\//.test(f.path) || f.path.endsWith(".md");
        nodes.set(fid, {
          id: fid,
          type: "file",
          kind: isSpec ? "spec" : "file",
          label: f.path,
          sessions: 0,
          group: /^(specs|docs)\//.test(f.path) || f.path.endsWith(".md") ? "docs/specs" : areaOf(f.path),
          search: f.path.toLowerCase(),
        });
      }
      nodes.get(fid).sessions++;
      addEdge(r.id, fid, "touched", f.count || 1);
    }
    for (const skill of r.skills || []) {
      const sid = `skill:${skill}`;
      if (!nodes.has(sid)) nodes.set(sid, { id: sid, type: "skill", kind: "skill", label: `/${skill}`, sessions: 0, group: "skills", search: skill.toLowerCase() });
      nodes.get(sid).sessions++;
      addEdge(r.id, sid, "used");
    }
    if (r.parentId && ids.has(r.parentId)) addEdge(r.parentId, r.id, "subagent");
    if (r.forkFrom && ids.has(r.forkFrom)) addEdge(r.forkFrom, r.id, "fork");
  }

  // Inferred continuation edges from open threads (clearly marked).
  if (!focused) {
    for (const thread of buildThreads(ledger)) {
      if (!ids.has(thread.sessionId)) continue;
      for (const rel of thread.related.slice(0, 2)) {
        if (!ids.has(rel.sessionId)) continue;
        if (rel.confidence >= 0.55) addEdge(thread.sessionId, rel.sessionId, "maybe_continuation", rel.confidence);
      }
    }
  } else {
    const threadSet = buildThreads(ledger).filter((t) => ids.has(t.sessionId));
    for (const thread of threadSet) {
      for (const rel of thread.related.slice(0, 2)) {
        if (ids.has(rel.sessionId) && rel.confidence >= 0.55) addEdge(thread.sessionId, rel.sessionId, "maybe_continuation", rel.confidence);
      }
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    focused,
    around: around || null,
    truncatedFiles: allFiles ? 0 : Math.max(0, fileList.length - keepFiles.size),
    totalFiles: fileList.length,
    nodes: [...nodes.values()],
    edges,
  };
}

function renderMermaid(graph) {
  const lines = ["flowchart LR"];
  const ses = graph.nodes.filter((n) => n.type === "session");
  const files = graph.nodes.filter((n) => n.type === "file");
  const keptFiles = files.slice(0, 60);
  const keep = new Set([...ses.map((n) => n.id), ...keptFiles.map((n) => n.id), ...graph.nodes.filter((n) => n.type === "skill").map((n) => n.id)]);
  const mid = (id) => "n" + Buffer.from(id).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 18);
  for (const n of graph.nodes) {
    if (!keep.has(n.id)) continue;
    const label = n.label.replace(/"/g, "'").slice(0, 60);
    const shape = n.type === "session" ? `["${label}"]` : n.type === "file" ? `[("${label}")]` : `(("${label}"))`;
    lines.push(`  ${mid(n.id)}${shape}`);
  }
  for (const e of graph.edges) {
    if (!keep.has(e.source) || !keep.has(e.target)) continue;
    const arrow = e.type === "maybe_continuation" ? "-.->" : "-->";
    lines.push(`  ${mid(e.source)} ${arrow}${e.weight && e.type === "maybe_continuation" ? `|${Number(e.weight).toFixed(2)}|` : ""} ${mid(e.target)}`);
  }
  return lines.join("\n") + "\n";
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
  if (!["html", "json", "mermaid"].includes(format)) fail(`unsupported format: ${format}`, 2);
  const maxFiles = args.allFiles ? Infinity : Number(args.maxFiles || 120);
  const graph = buildGraph(ledger, { around: args.around, maxFiles, allFiles: Boolean(args.allFiles) });
  let content;
  let output = args.output;
  if (format === "html") {
    content = renderGraphHtml(graph, ctx);
    output = output || path.join(ctx.viewsDir, "graph.html");
  } else if (format === "mermaid") {
    content = renderMermaid(graph);
  } else {
    content = JSON.stringify(graph, null, 2) + "\n";
  }
  if (output) {
    writeFileAtomic(output, content);
    const fileNodes = graph.nodes.filter((n) => n.type === "file").length;
    process.stdout.write(
      `graph (${graph.nodes.length} nodes, ${graph.edges.length} edges, files ${fileNodes}/${graph.totalFiles}${graph.truncatedFiles ? " (capped)" : ""}) -> ${output}\n`
    );
  } else process.stdout.write(content);
}

main().catch((error) => {
  process.stderr.write(`graph: ${error && error.message ? error.message : error}\n`);
  process.exitCode = error && Number.isInteger(error.code) ? error.code : 1;
});
