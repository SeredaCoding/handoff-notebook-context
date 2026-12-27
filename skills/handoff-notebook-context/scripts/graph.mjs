#!/usr/bin/env node
// graph.mjs — work constellation graph: sessions linked to files, specs, skills and each other.
//
// Usage:
//   node graph.mjs [--root <dir>] [--around <path-or-text>] [--max-files N | --all-files]
//                  [--format html|json|mermaid] [--output <file>]

import path from "node:path";
import { escapeHtml, fail, oneLine, parseArgs, writeFileAtomic } from "./lib/common.mjs";
import { htmlPage } from "./lib/html.mjs";
import {
  displayStatus,
  effectivePending,
  effectiveThemes,
  loadLedger,
  noteLink,
  projectContext,
  recordsOf,
} from "./lib/ledger.mjs";
import { noteTitleFor } from "./lib/extract.mjs";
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
      files: (r.filesTouched || []).length,
      search: `${noteTitleFor(r)} ${r.goal || ""} ${r.id} ${r.agent || ""} ${(r.filesTouched || []).map((f) => f.path).join(" ")}`.toLowerCase(),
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
          search: f.path.toLowerCase(),
        });
      }
      nodes.get(fid).sessions++;
      addEdge(r.id, fid, "touched", f.count || 1);
    }
    for (const skill of r.skills || []) {
      const sid = `skill:${skill}`;
      if (!nodes.has(sid)) nodes.set(sid, { id: sid, type: "skill", kind: "skill", label: `/${skill}`, sessions: 0, search: skill.toLowerCase() });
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

function renderGraphHtml(graph, ctx) {
  const data = JSON.stringify(graph).replace(/</g, "\\u003c");
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${graph.nodes.filter((n) => n.type === "session").length}</div><div class="l">sessões</div></div>
  <div class="card metric"><div class="n">${graph.nodes.filter((n) => n.type === "file").length}</div><div class="l">arquivos/specs${graph.truncatedFiles ? ` (top de ${graph.totalFiles})` : ""}</div></div>
  <div class="card metric"><div class="n">${graph.edges.length}</div><div class="l">conexões</div></div>
  <div class="card metric"><div class="n">${graph.focused ? "foco" : "completo"}</div><div class="l">${graph.around ? escapeHtml(oneLine(graph.around, 48)) : "todos os registros"}</div></div>
</div>
<div class="controls">
  <input id="q" type="search" placeholder="Buscar nó (sessão, arquivo, tema)..." style="min-width:280px">
  <button id="reset">Limpar seleção</button>
  <span class="muted small">Clique num nó para ver conexões · arraste para mover · roda do mouse para zoom</span>
</div>
<div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start">
  <div class="card" style="padding:0;overflow:hidden"><canvas id="cv" height="680" style="width:100%;height:680px;display:block"></canvas></div>
  <aside class="card" id="side"><h3>Detalhes</h3><p class="muted small">Selecione um nó no grafo ou busque acima.</p><div id="results"></div></aside>
</div>
<div class="card" style="margin-top:16px">
  <h3>Legenda</h3>
  <p class="small"><span class="badge" style="color:#0f766e">sessão raiz</span> <span class="badge" style="color:#0ea5e9">subagente</span> <span class="badge" style="color:#1d4ed8">arquivo</span> <span class="badge" style="color:#6d28d9">spec/doc</span> <span class="badge" style="color:#b45309">skill</span> · linha tracejada = continuação inferida</p>
  ${graph.truncatedFiles ? `<p class="small muted">Mostrando os ${graph.nodes.filter((n) => n.type === "file").length} arquivos mais tocados de ${graph.totalFiles}. Use --all-files para incluir todos.</p>` : ""}
</div>`;
  const script = `
(() => {
  const G = ${data};
  const dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const canvas = document.getElementById('cv'); const ctx = canvas.getContext('2d');
  const side = document.getElementById('side'); const results = document.getElementById('results');
  const color = { root:'#0f766e', subagent:'#0ea5e9', file:'#1d4ed8', spec:'#6d28d9', skill:'#b45309' };
  const nodes = G.nodes.map((n, i) => ({ ...n, x: 0, y: 0, vx: 0, vy: 0, r: n.type === 'session' ? (n.kind === 'root' ? 7 : 5) : n.type === 'file' ? 4 + Math.min(5, Math.sqrt(n.sessions || 1)) : 6, idx: i }));
  const byId = new Map(nodes.map(n => [n.id, n]));
  const adj = new Map(nodes.map(n => [n.id, []]));
  const edges = G.edges.map((e, i) => ({ ...e, si: nodes.findIndex(n => n.id === e.source), ti: nodes.findIndex(n => n.id === e.target), i })).filter(e => e.si >= 0 && e.ti >= 0);
  for (const e of edges) { adj.get(e.source).push({ node: e.target, type: e.type, weight: e.weight }); adj.get(e.target).push({ node: e.source, type: e.type, weight: e.weight }); }
  const W = () => canvas.clientWidth || 900, H = 680;
  function dpr() { const d = window.devicePixelRatio || 1; canvas.width = W() * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  dpr(); window.addEventListener('resize', () => { dpr(); draw(); });
  const cx = W()/2, cy = H()/2;
  nodes.forEach((n, i) => { const a = (i / nodes.length) * Math.PI * 2; const rad = 120 + (i % 7) * 34; n.x = cx + Math.cos(a) * rad; n.y = cy + Math.sin(a) * rad; });
  // Simple force layout (repulsion + springs + gravity), computed once.
  const iterations = nodes.length > 220 ? 90 : 180;
  for (let it = 0; it < iterations; it++) {
    const k = 0.035 * (1 - it / iterations * 0.5);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y; let d2 = dx*dx + dy*dy;
        if (d2 > 90000 || d2 === 0) { if (d2 === 0) { dx = 0.5; dy = 0.5; d2 = 0.5; } else continue; }
        const f = 900 / d2; const d = Math.sqrt(d2); const fx = (dx / d) * f, fy = (dy / d) * f;
        a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
      }
      a.vx += (cx - a.x) * 0.004; a.vy += (cy - a.y) * 0.004;
    }
    for (const e of edges) {
      const a = nodes[e.si], b = nodes[e.ti]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.sqrt(dx*dx + dy*dy) || 1;
      const ideal = e.type === 'touched' ? 70 : e.type === 'used' ? 95 : 105;
      const f = (d - ideal) * k * 0.08; const fx = (dx / d) * f, fy = (dy / d) * f;
      a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
    }
    for (const n of nodes) { n.vx *= 0.82; n.vy *= 0.82; n.x += n.vx; n.y += n.vy; }
  }
  let view = { x: 0, y: 0, k: 1 }, selected = null, hover = null, query = '';
  function edgeColor(t) { if (t === 'maybe_continuation') return dark ? 'rgba(245,158,11,0.75)' : 'rgba(180,83,9,0.7)'; if (t === 'parent' || t === 'subagent') return dark ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.3)'; if (t === 'fork') return dark ? 'rgba(196,181,253,0.6)' : 'rgba(109,40,217,0.5)'; return dark ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.18)'; }
  function draw() {
    ctx.clearRect(0, 0, W(), H); ctx.save(); ctx.translate(view.x, view.y); ctx.scale(view.k, view.k);
    const q = query.trim().toLowerCase();
    for (const e of edges) {
      const a = nodes[e.si], b = nodes[e.ti]; const hot = selected && (e.source === selected.id || e.target === selected.id);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = edgeColor(e.type); ctx.lineWidth = hot ? 2.2 : Math.min(3, 0.6 + Math.log2(1 + (e.weight || 1)) * 0.5); ctx.setLineDash(e.type === 'maybe_continuation' ? [5, 4] : []); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const n of nodes) {
      const match = !q || n.search.includes(q); const isSel = selected && selected.id === n.id; const isHover = hover && hover.id === n.id;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (isSel ? 1.35 : isHover ? 1.15 : 1), 0, Math.PI * 2);
      ctx.fillStyle = color[n.kind] || '#64748b'; ctx.globalAlpha = match ? 1 : 0.18; ctx.fill(); ctx.globalAlpha = 1;
      if (isSel) { ctx.strokeStyle = dark ? '#fff' : '#111'; ctx.lineWidth = 2; ctx.stroke(); }
      if (n.type !== 'session' || graph.nodes.filter(x => x.type === 'session').length <= 80 || isSel || isHover || (q && match)) {
        ctx.fillStyle = dark ? 'rgba(232,230,223,0.85)' : 'rgba(30,35,40,0.82)'; ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
        const label = n.type === 'file' ? n.label.split('/').slice(-2).join('/') : n.label;
        ctx.fillText(String(label).slice(0, 46), n.x + n.r + 3, n.y + 3);
      }
    }
    ctx.restore();
  }
  function toWorld(ev) { const r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left - view.x) / view.k, y: (ev.clientY - r.top - view.y) / view.k }; }
  function hit(ev) { const p = toWorld(ev); let best = null, bd = 14 * 14 / (view.k * view.k); for (const n of nodes) { const dx = n.x - p.x, dy = n.y - p.y, d2 = dx*dx + dy*dy; if (d2 < bd) { bd = d2; best = n; } } return best; }
  function showSide() {
    if (!selected) { side.innerHTML = '<h3>Detalhes</h3><p class="muted small">Selecione um nó no grafo ou busque acima.</p>'; return; }
    const n = selected; const lines = [];
    lines.push('<h3>' + escapeHtml(n.label) + '</h3>');
    lines.push('<p class="small muted">' + escapeHtml(n.type + (n.kind ? ' · ' + n.kind : '')) + (n.agent ? ' · ' + escapeHtml(n.agent) : '') + (n.worktree ? ' · ' + escapeHtml(n.worktree) : '') + '</p>');
    if (n.type === 'session') {
      lines.push('<p class="small"><span class="badge">' + escapeHtml(n.status) + '</span> ' + n.files + ' arquivo(s) · ' + n.pending + ' pendência(s)</p>');
      if (n.note) lines.push('<p><a href="../' + escapeHtml(n.note) + '">Abrir nota →</a></p>');
      if (n.themes && n.themes.length) lines.push('<div class="chips">' + n.themes.map(t => '<span class="chip">' + escapeHtml(t) + '</span>').join('') + '</div>');
    }
    const neighbors = adj.get(n.id) || [];
    lines.push('<p class="small"><strong>Conexões (' + neighbors.length + ')</strong></p><ul class="small" style="margin:4px 0 0 16px;padding:0">');
    for (const nb of neighbors.slice(0, 30)) { const target = byId.get(nb.node); if (!target) continue; lines.push('<li><a href="#" data-select="' + escapeHtml(target.id) + '">' + escapeHtml(oneLine(target.label, 48)) + '</a> <span class="muted">' + escapeHtml(nb.type) + '</span></li>'); }
    lines.push('</ul>'); side.innerHTML = lines.join('');
    side.querySelectorAll('[data-select]').forEach(a => a.addEventListener('click', (ev) => { ev.preventDefault(); select(byId.get(a.dataset.select)); }));
  }
  function escapeHtml(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function select(n) { selected = n || null; showSide(); draw(); }
  canvas.addEventListener('click', (ev) => select(hit(ev)));
  canvas.addEventListener('mousemove', (ev) => { const h = hit(ev); if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : 'default'; draw(); } });
  let drag = null;
  canvas.addEventListener('mousedown', (ev) => { const n = hit(ev); if (n) { drag = { node: n, sx: ev.clientX, sy: ev.clientY, nx: n.x, ny: n.y }; ev.preventDefault(); } else { drag = { pan: true, sx: ev.clientX, sy: ev.clientY, vx: view.x, vy: view.y }; } });
  window.addEventListener('mousemove', (ev) => { if (!drag) return; if (drag.node) { drag.node.x = drag.nx + (ev.clientX - drag.sx) / view.k; drag.node.y = drag.ny + (ev.clientY - drag.sy) / view.k; } else { view.x = drag.vx + (ev.clientX - drag.sx); view.y = drag.vy + (ev.clientY - drag.sy); } draw(); });
  window.addEventListener('mouseup', () => { drag = null; });
  canvas.addEventListener('wheel', (ev) => { ev.preventDefault(); const r = canvas.getBoundingClientRect(); const mx = ev.clientX - r.left, my = ev.clientY - r.top; const old = view.k; const nk = Math.min(4, Math.max(0.3, old * (ev.deltaY < 0 ? 1.1 : 0.9))); view.x = mx - (mx - view.x) * (nk / old); view.y = my - (my - view.y) * (nk / old); view.k = nk; draw(); }, { passive: false });
  const qInput = document.getElementById('q');
  qInput.addEventListener('input', () => {
    query = qInput.value || ''; const term = query.trim().toLowerCase();
    const matches = term ? nodes.filter(n => n.search.includes(term)).slice(0, 12) : [];
    results.innerHTML = !term ? '' : '<p class="small muted">' + matches.length + ' resultado(s)</p>' + matches.map(n => '<p class="small"><a href="#" data-q="' + escapeHtml(n.id) + '">' + escapeHtml(oneLine(n.label, 46)) + '</a></p>').join('');
    results.querySelectorAll('[data-q]').forEach(a => a.addEventListener('click', (ev) => { ev.preventDefault(); select(byId.get(a.dataset.q)); }));
    draw();
  });
  document.getElementById('reset').addEventListener('click', () => { qInput.value = ''; query = ''; results.innerHTML = ''; select(null); });
  draw();
})();`;
  return htmlPage({
    title: "Graph — constelação do trabalho",
    subtitle: "Sessões, arquivos, specs, skills, linhagem e continuações inferidas",
    project: ctx.key,
    active: "graph.html",
    body,
    script,
  }).replace("</style>", `.card canvas{min-height:680px}</style>`);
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
