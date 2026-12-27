// Title quality assessment and rename planning.

import { oneLine, formatLocal } from "./common.mjs";
import { deterministicTitle, noteTitleFor } from "./extract.mjs";
import { normalizeText } from "./insights.mjs";
import { recordsOf } from "./ledger.mjs";

const PLACEHOLDER_RE =
  /^(untitled session|new session\b.*|reply only ok|ok|session\b.*|sem t[íi]tulo|novo|teste?|misc|diversos|outros)$/i;
const CRYPTIC_LOOP_RE = /^(?:ciclo|piloto|qualidade)-?[a-z0-9]+-(?:audit|plan|implement|verify)(?:-\d+)?$/i;
const GENERIC_RE =
  /^(ajustes?\s+gerais?|salvar s[eé]ss[oõ]es?|contexto recebido pelo modelo|reposit[oó]rio n[aã]o iniciou|ajustes|corre[cç][oõ]es|altera[cç][oõ]es|melhorias|ajustes?\s+no\s+projeto)$/i;

export function titleIssues(title, duplicates = new Map()) {
  const issues = [];
  const raw = title == null ? "" : String(title).trim();
  if (!raw || PLACEHOLDER_RE.test(raw)) {
    issues.push("untitled/placeholder");
    return issues;
  }
  if (CRYPTIC_LOOP_RE.test(raw)) issues.push("cryptic loop id");
  if (GENERIC_RE.test(raw)) issues.push("generic");
  const norm = normalizeText(raw);
  if (/\bassas\b/.test(norm)) issues.push("typo: Asaas");
  if (/\bdeclarcao\b/.test(norm)) issues.push("typo: declaração");
  const letters = raw.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (
    letters.length >= 8 &&
    /[A-ZÀ-Ý]/.test(raw) &&
    raw === raw.toUpperCase() &&
    /[\s-]/.test(raw)
  ) {
    issues.push("all caps");
  }
  if (raw.length > 90 || raw.endsWith("...")) issues.push("too long/truncated");
  if (raw.length > 0 && raw.length < 4) issues.push("too short");
  if (raw && (duplicates.get(raw.toLowerCase()) || 0) > 1) issues.push("duplicate title");
  return [...new Set(issues)];
}

export function sanitizeProposedTitle(title) {
  if (title == null) return "";
  let t = String(title).replace(/\s+/g, " ").trim();
  if (
    t.length >= 2 &&
    ((t.startsWith('"') && t.endsWith('"')) ||
      (t.startsWith("'") && t.endsWith("'")) ||
      (t.startsWith("“") && t.endsWith("”")))
  ) {
    t = t.slice(1, -1).trim();
  }
  t = t.replace(/^#+\s*/, "").trim();
  const quoteCount = (t.match(/"/g) || []).length;
  if (quoteCount % 2 === 1) t = t.replace(/"/g, "").replace(/\s+/g, " ").trim();
  if (/^(untitled session|new session|reply only ok|ok|sem t[íi]tulo)$/i.test(t)) return "";
  if (t.length < 4) return "";
  if (t.length > 88) t = t.slice(0, 87).trimEnd() + "…";
  return t;
}

export function titleCounts(records) {
  const map = new Map();
  for (const record of records) {
    if (!record.title) continue;
    const key = String(record.title).trim().toLowerCase();
    if (!key) continue;
    map.set(key, (map.get(key) || 0) + 1);
  }
  return map;
}

export function buildTitlePlan(ledger) {
  const records = recordsOf(ledger, { descending: true });
  const duplicates = titleCounts(records);
  const entries = records.map((record) => {
    const current = record.title == null ? null : String(record.title).trim();
    const proposed = sanitizeProposedTitle(record.llm?.title) || sanitizeProposedTitle(deterministicTitle(record));
    const issues = titleIssues(current, duplicates);
    const changed = proposed && normalizeText(proposed) !== normalizeText(current || "");
    let group = "keep";
    if (!current || issues.length) {
      group = changed ? "rename" : "keep";
    } else if (changed) {
      group = "suggested";
    }
    const alreadyApplied = Boolean(record.rename && record.rename.applied);
    if (alreadyApplied && !changed) group = "keep";
    return {
      id: record.id,
      type: record.parentId ? "subagent" : "root",
      agent: record.agent || null,
      created: record.created || 0,
      createdLabel: formatLocal(record.created),
      worktree: record.worktree || null,
      currentTitle: current,
      proposedTitle: proposed || current || "",
      issues,
      group: alreadyApplied ? (changed ? "suggested" : "keep") : group,
      changed,
      alreadyApplied,
      noteTitle: noteTitleFor(record),
    };
  });
  // Disambiguate duplicate proposed titles (e.g. two audit attempts of the same loop).
  const byProposal = new Map();
  for (const entry of entries) {
    const key = normalizeText(entry.proposedTitle || "");
    if (!key) continue;
    if (!byProposal.has(key)) byProposal.set(key, []);
    byProposal.get(key).push(entry);
  }
  for (const group of byProposal.values()) {
    if (group.length < 2) continue;
    group.sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
    group.forEach((entry, index) => {
      if (entry.group === "keep") return;
      const suffix = ` (${index + 1}/${group.length})`;
      const base = entry.proposedTitle.length + suffix.length > 88
        ? entry.proposedTitle.slice(0, 87 - suffix.length).trimEnd() + "…"
        : entry.proposedTitle;
      entry.proposedTitle = base + suffix;
    });
  }
  const counts = { rename: 0, suggested: 0, keep: 0 };
  for (const e of entries) counts[e.group]++;
  return {
    generatedAt: new Date().toISOString(),
    total: entries.length,
    counts,
    entries,
  };
}

export function renderTitlePlanMarkdown(plan, { limit = 300 } = {}) {
  const lines = [];
  lines.push("# Rename plan — OpenCode sessions");
  lines.push("");
  lines.push(`Generated at: ${plan.generatedAt}`);
  lines.push("");
  lines.push(`Total evaluated: ${plan.total} | rename: ${plan.counts.rename} | suggested: ${plan.counts.suggested} | keep: ${plan.counts.keep}`);
  lines.push("");
  lines.push("`rename` = clearly deficient title (missing, placeholder, cryptic, duplicate, typo); `suggested` = optional polish; `keep` = unchanged.");
  lines.push("");
  for (const [group, heading] of [
    ["rename", "## Rename (necessary)"],
    ["suggested", "## Suggested (optional review)"],
    ["keep", "## Keep (already good)"],
  ]) {
    const list = plan.entries.filter((e) => e.group === group);
    lines.push(`${heading} — ${list.length}`);
    lines.push("");
    if (!list.length) {
      lines.push("_None._");
      lines.push("");
      continue;
    }
    lines.push("| Session | Type | Date | Current title | Proposed title | Issues |");
    lines.push("|---|---|---|---|---|---|");
    for (const e of list.slice(0, limit)) {
      const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(
        `| \`${e.id}\` | ${e.type} | ${e.createdLabel} | ${esc(e.currentTitle ?? "(null)")} | ${esc(
          e.proposedTitle
        )} | ${esc(e.issues.join(", ") || "optional")} |`
      );
    }
    if (list.length > limit) lines.push(`\n_… +${list.length - limit} more in title-proposals.json_`);
    lines.push("");
  }
  return lines.join("\n");
}
