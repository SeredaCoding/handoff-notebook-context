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
import { htmlPage } from "./lib/html.mjs";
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

function renderTimelineHtml(ledger, ctx, records) {
  const options = buildFilterOptions(ledger);
  const groups = new Map();
  for (const record of records) {
    const key = localDateKey(record.created);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  const rootCount = records.filter((r) => !r.parentId).length;
  const pendingCount = records.reduce((n, r) => n + effectivePending(r).length, 0);
  const filesCount = new Set(records.flatMap((r) => (r.filesTouched || []).map((f) => f.path))).size;
  const span = records.length
    ? `${formatLocal(records[records.length - 1].created).slice(0, 10)} → ${formatLocal(records[0].created).slice(0, 10)}`
    : "—";

  const cards = [];
  for (const [day, list] of groups.entries()) {
    cards.push(`<section class="day-group" data-day="${escapeHtml(day)}">`);
    cards.push(`<h2 class="day">${escapeHtml(day)} <span class="muted small">· ${list.length} sessão(ões)</span></h2>`);
    for (const r of list) {
      const title = noteTitleFor(r);
      const status = displayStatus(r);
      const pending = effectivePending(r);
      const decisions = effectiveDecisions(r);
      const themes = effectiveThemes(r);
      const files = (r.filesTouched || []).slice(0, 5);
      const search = normalizeText(recordText(r));
      const href = `../${noteLink(r)}`;
      cards.push(
        `<article class="session ${r.parentId ? "child" : "root"}" data-search="${escapeHtml(search)}" data-agent="${escapeHtml(
          r.agent || ""
        )}" data-status="${escapeHtml(status)}" data-worktree="${escapeHtml(r.worktree || "")}" data-areas="${escapeHtml(
          (r.areas || []).join(" ")
        )}">`
      );
      cards.push(
        `<div class="meta"><h3><a href="${href}">${escapeHtml(title)}</a></h3>` +
          `<span class="badge agent">${escapeHtml(r.agent || "agent ?")}</span>` +
          `<span class="badge ${statusClass(status)}">${escapeHtml(statusLabel(status))}</span>` +
          (r.worktree && r.worktree !== "main" ? `<span class="badge">${escapeHtml(r.worktree)}</span>` : "") +
          (r.parentId ? `<span class="badge">subagente</span>` : "") +
          `<span class="mono muted">${escapeHtml(r.id)}</span></div>`
      );
      cards.push(`<div class="muted small">${escapeHtml(formatLocalWithOffset(r.created))} → ${escapeHtml(formatLocal(r.updated).slice(11))}</div>`);
      if (r.goal) cards.push(`<p><strong>Pedido:</strong> ${escapeHtml(oneLine(r.goal, 420))}</p>`);
      if (effectiveSummary(r)) cards.push(`<p>${escapeHtml(oneLine(effectiveSummary(r), 520))}</p>`);
      if (pending.length) {
        cards.push(`<div class="small"><strong>Pendências (${pending.length}):</strong><ul>${pending
          .slice(0, 3)
          .map((p) => `<li>${escapeHtml(oneLine(p, 180))}</li>`)
          .join("")}</ul></div>`);
      } else if (decisions.length) {
        cards.push(`<div class="small"><strong>Decisões (${decisions.length}):</strong> ${escapeHtml(oneLine(decisions[0], 200))}</div>`);
      }
      if (files.length) {
        cards.push(
          `<div class="chips">${files
            .map((f) => `<span class="chip mono" title="${escapeHtml(f.path)}">${escapeHtml(f.path.split("/").slice(-2).join("/"))}</span>`)
            .join("")}${(r.filesTouched || []).length > files.length ? `<span class="chip">+${r.filesTouched.length - files.length}</span>` : ""}</div>`
        );
      }
      if (themes.length) {
        cards.push(`<div class="chips">${themes.map((t) => `<span class="badge">${escapeHtml(t)}</span>`).join("")}</div>`);
      }
      cards.push("</article>");
    }
    cards.push("</section>");
  }

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${records.length}</div><div class="l">sessões</div><div class="small muted">${rootCount} raízes · ${records.length - rootCount} subagentes</div></div>
  <div class="card metric"><div class="n">${escapeHtml(span)}</div><div class="l">período</div><div class="small muted">${groups.size} dia(s) com atividade</div></div>
  <div class="card metric"><div class="n">${filesCount}</div><div class="l">arquivos tocados</div></div>
  <div class="card metric"><div class="n">${pendingCount}</div><div class="l">pendências extraídas</div></div>
</div>
<div class="controls">
  <input id="q" type="search" placeholder="Filtrar por texto, título, arquivo..." style="min-width:260px">
  <select id="agent"><option value="">Todos os agentes</option>${options.agents.map((a) => `<option>${escapeHtml(a)}</option>`).join("")}</select>
  <select id="status"><option value="">Todos os status</option>${options.statuses.map((s) => `<option>${escapeHtml(statusLabel(s))}</option>`).join("")}</select>
  <span id="count" class="muted small"></span>
</div>
${cards.join("\n")}
${records.length === 0 ? '<div class="card">Nenhuma sessão encontrada com esses filtros.</div>' : ""}
`;
  const script = `
(() => {
  const q = document.getElementById('q'); const ag = document.getElementById('agent'); const st = document.getElementById('status'); const count = document.getElementById('count');
  const sessions = [...document.querySelectorAll('.session')]; const groups = [...document.querySelectorAll('.day-group')];
  const statusMap = { 'concluída':'done','em andamento':'in progress','bloqueada':'blocked','desconhecida':'unknown' };
  function apply() {
    const term = (q.value || '').trim().toLowerCase(); const a = ag.value; const s = statusMap[st.value] || '';
    let visible = 0;
    for (const el of sessions) {
      const ok = (!term || el.dataset.search.includes(term)) && (!a || el.dataset.agent === a) && (!s || el.dataset.status === s);
      el.classList.toggle('hidden', !ok); if (ok) visible++;
    }
    for (const g of groups) g.classList.toggle('hidden', !g.querySelector('.session:not(.hidden)'));
    count.textContent = visible + ' de ' + sessions.length + ' sessões visíveis';
  }
  q.addEventListener('input', apply); ag.addEventListener('change', apply); st.addEventListener('change', apply); apply();
})();`;
  return htmlPage({
    title: "Timeline — caderno de sessões",
    subtitle: "Linha do tempo narrativa das sessões do OpenCode",
    project: ctx.key,
    active: "timeline.html",
    body,
    script,
  });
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
