// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 28-12-2026 14:30 | Tipo: correcao | Motivo: Melhorar leitura visual de Connections e Period Summary (v1.3.1) | Antes: grafo minúsculo/espalhado e select de periodo cortado | Depois: elipse larga com 12 nos e select de 370px
// @hist 28-12-2026 11:10 criação — Motivo: Hub global entre projetos (v1.1.0) (Antes: inexistente → Depois: paginas de relacoes, decisoes globais e retrospectiva global) · 28-12-2026 11:44 melhoria — Motivo: Hub em ingles simples para leigos (v1.2.0) (Antes: textos tecnicos em portugues → Depois: Connections explicado, Decisions e Period Summary em ingles simples com chips e nomes legiveis) · 28-12-2026 13:31 melhoria — Motivo: Hub interativo artesanal (v1.3.0) (Antes: Connections estatico, Decisions sem peek e Digest textual → Depois: hover/peek/filtro por tipo, peek em decisoes e destaques/comparativo/mini-grafico no Digest) · 28-12-2026 13:48 melhoria — Motivo: Evitar HTML gigante em Decisions (Antes: data-peek com JSON completo por decisao (3.1MB) → Depois: data-peek-kind le o proprio cartao no cliente)

// @data 28-12-2026 15:24 | Tipo: melhoria | Motivo: Period Summary com custo, tokens, tools e checklists reais do OpenCode (v1.4.0) | Antes: resumo so com ledger e notas | Depois: destaque e detalhes agregados por periodo a partir do opencode.db
// @data 28-12-2026 17:00 | Tipo: correcao | Motivo: Clear filters disabled e empty state em Decisions (v0.1.4) | Antes: botoes no-op e busca sem mensagem de zero resultados | Depois: estado disabled e aviso de nenhum resultado
// @data 28-12-2026 17:17 | Tipo: melhoria | Motivo: Decisions com JSON compacto, paginacao e render no cliente (v0.1.5) | Antes: 1234 cards e 155k px no DOM | Depois: preview de 30 + Show more, busca/filtros no cliente e estado vazio
// @data 28-12-2026 17:23 | Tipo: melhoria | Motivo: Connections enxuta com tabelas paginadas e ruido filtrado (v0.1.6) | Antes: 80+38 linhas e 26k px no mobile | Depois: 8 linhas + Show more em cada tabela e itens none recorded removidos
// @data 28-12-2026 17:35 | Tipo: correcao | Motivo: Distinguir OpenCode runs de work sessions no Period Summary (v0.1.8) | Antes: ambas metricas chamadas sessions | Depois: OpenCode runs nos cards/destaques/detalhes
// @data 28-12-2026 18:15 | Tipo: melhoria | Motivo: Secao de arquivos compartilhados entre projetos em Connections (v0.2.4) | Antes: relacoes so por projeto/linhas | Depois: hotspots de arquivos compartilhados com projetos, toques e busca
// @data 29-12-2026 12:10 | Tipo: melhoria | Motivo: Rotulo Open note para abrir notas no viewer do hub (v0.2.8) | Antes: Open original note/open note | Depois: Open note consistente em Decisions e Digest
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Alinhar aresta do grafo de Connections a paleta azul do tema (v0.3.0) | Antes: stroke teal hardcoded | Depois: #1f4fd8 do tema workbench
// @data 29-12-2026 17:35 | Tipo: melhoria | Motivo: Exibir decisoes superseded com substituta em Decisions e Digest (v0.3.4) | Antes: decisoes superseded pareciam ativas | Depois: badge Superseded, texto riscado e Superseded by

// Plain-English global hub pages: Connections, Decisions, Period Summary.

import { localIsoWeek, localMonthKey, scrubAbsolutePaths } from "../common.mjs";
import { rangeForPeriod } from "../insights.mjs";

const PERIOD_MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PERIOD_MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function periodDateRange(since, until) {
  const s = new Date(Number(since));
  const e = new Date(Number(until));
  const sy = s.getFullYear();
  const ey = e.getFullYear();
  if (sy === ey) return `${PERIOD_MONTH_SHORT[s.getMonth()]} ${s.getDate()} – ${PERIOD_MONTH_SHORT[e.getMonth()]} ${e.getDate()}, ${sy}`;
  return `${PERIOD_MONTH_SHORT[s.getMonth()]} ${s.getDate()}, ${sy} – ${PERIOD_MONTH_SHORT[e.getMonth()]} ${e.getDate()}, ${ey}`;
}

function periodMonthLabel(key) {
  const [year, month] = String(key).split("-").map(Number);
  return `${PERIOD_MONTH_FULL[Math.min(12, Math.max(1, month || 1)) - 1]} ${year || ""}`.trim();
}
import {
  badge,
  categoryLabel,
  DAY_MS,
  esc,
  fmt,
  formatCost,
  formatTokens,
  helpTip,
  hubPage,
  kindBadge,
  nameFor,
  nowStamp,
  peekData,
  projectLink,
  projectPageHref,
  safeJson,
  STATUS_COLORS,
  statusBadge,
  taskStatusBadge,
  timeTag,
  typeClass,
  typeLabel,
} from "./base.mjs";

function buildSharedFileHotspots(gl, limit = 12) {
  const files = new Map();
  const add = (raw, project, date) => {
    let filePath = String(raw || "").trim().replace(/\\/g, "/");
    if (!filePath) return;
    filePath = scrubAbsolutePaths(filePath).replace(/^\.\//, "");
    if (!filePath) return;
    if (!files.has(filePath)) files.set(filePath, { path: filePath, projects: new Set(), touches: 0, lastAt: 0 });
    const entry = files.get(filePath);
    entry.projects.add(project);
    entry.touches++;
    entry.lastAt = Math.max(entry.lastAt, Number(date) || 0);
  };
  for (const session of gl.sessions || []) {
    for (const file of session.files || []) add(file, session.project, session.created);
  }
  for (const note of gl.manualNotes || []) {
    for (const file of note.files || []) add(file, note.project, note.date);
  }
  return [...files.values()]
    .filter((entry) => entry.projects.size >= 2)
    .sort((a, b) => b.projects.size - a.projects.size || b.touches - a.touches || b.lastAt - a.lastAt || a.path.localeCompare(b.path))
    .slice(0, limit)
    .map((entry) => ({ ...entry, projectKeys: [...entry.projects].sort() }));
}

function renderRelationsPage(gl, { now = gl.now || Date.now() } = {}) {
  const rel = gl.relations || { edges: [], nodes: [], isolated: [], degree: {}, sharedItems: [] };
  const projects = gl.projects || [];
  const PAGE = 8;
  const meaningful = (value) => {
    const name = String(value == null ? "" : value).trim();
    return Boolean(name) && !/^none recorded\.?$/i.test(name) && !/^unknown$/i.test(name);
  };
  const cleanList = (list) => (Array.isArray(list) ? list.filter(meaningful) : []);
  const edges = (rel.edges || [])
    .map((e) => ({
      ...e,
      files: cleanList(e.files),
      themes: cleanList(e.themes),
      skills: cleanList(e.skills),
      workspaces: cleanList(e.workspaces),
    }))
    .filter((e) => e.files.length || e.themes.length || e.skills.length || e.workspaces.length);
  const sharedItems = (rel.sharedItems || []).filter((item) => item && meaningful(item.name));
  const allNodes = rel.nodes || [];
  const nodes = allNodes.slice(0, 12);
  const W = 1160, H = 440, cx = W / 2, cy = H / 2;
  const rx = nodes.length <= 1 ? 0 : Math.min(460, Math.max(240, nodes.length * 36));
  const ry = nodes.length <= 1 ? 0 : Math.min(170, Math.max(90, nodes.length * 13));
  const pos = new Map();
  nodes.forEach((key, i) => {
    const angle = nodes.length === 1 ? 0 : (2 * Math.PI * i) / nodes.length - Math.PI / 2;
    pos.set(key, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) });
  });
  const visualEdges = edges.filter((e) => pos.has(e.a) && pos.has(e.b)).slice(0, 28);
  const maxScore = Math.max(1, ...visualEdges.map((e) => e.score));
  const edgeSvg = visualEdges
    .map((e) => {
      const a = pos.get(e.a), b = pos.get(e.b);
      const w = 1 + Math.round((e.score / maxScore) * 4 * 10) / 10;
      const op = (0.22 + 0.5 * (e.score / maxScore)).toFixed(2);
      const shared = [];
      if (e.files.length) shared.push(`${e.files.length} file(s)`);
      if (e.themes.length) shared.push(`${e.themes.length} topic(s)`);
      if (e.skills.length) shared.push(`${e.skills.length} skill(s)`);
      if (e.workspaces.length) shared.push(`${e.workspaces.length} folder(s)`);
      const edgeTypes = [e.files.length ? "file" : "", e.themes.length ? "theme" : "", e.skills.length ? "skill" : "", e.workspaces.length ? "workspace" : ""].filter(Boolean).join(",");
      return `<line class="edge" data-a="${esc(e.a)}" data-b="${esc(e.b)}" data-types="${esc(edgeTypes)}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="#1f4fd8" stroke-opacity="${op}" stroke-width="${w}"><title>${esc(nameFor(gl, e.a))} and ${esc(nameFor(gl, e.b))}: ${esc(shared.join(", "))}</title></line>`;
    })
    .join("");
  const nodeSvg = nodes
    .map((key) => {
      const p = pos.get(key);
      const degree = rel.degree[key] || 0;
      const r = Math.min(20, 7 + degree * 1.4);
      const project = projects.find((x) => x.key === key);
      const status = project ? project.status : "archived";
      const color = STATUS_COLORS[status] || "#64748b";
      const label = nameFor(gl, key);
      const shortLabel = label.length > 22 ? `${label.slice(0, 20)}…` : label;
      const anchor = p.x >= cx ? "start" : "end";
      const lx = p.x + (p.x >= cx ? r + 5 : -r - 5);
      const neighborEdges = edges.filter((e) => e.a === key || e.b === key).slice(0, 6);
      const sharedHere = sharedItems.filter((item) => item.projects.includes(key)).slice(0, 8);
      const connectionRows = neighborEdges
        .map((e) => {
          const other = e.a === key ? e.b : e.a;
          const parts = [];
          if (e.files.length) parts.push(`${e.files.length} file(s)`);
          if (e.themes.length) parts.push(`${e.themes.length} topic(s)`);
          if (e.skills.length) parts.push(`${e.skills.length} skill(s)`);
          if (e.workspaces.length) parts.push(`${e.workspaces.length} folder(s)`);
          return `<li>${esc(nameFor(gl, other))} — ${esc(parts.join(", "))}</li>`;
        })
        .join("");
      const peek = peekData({
        title: label,
        subtitle: `${status === "active" ? "Active" : status === "paused" ? "No recent activity" : "Archived"} · ${degree} connection(s)`,
        meta: `${sharedHere.length} shared item(s)`,
        bodyHtml: `<div class="peek-section"><h4>Connects with</h4>${connectionRows ? `<ul class="plain-list">${connectionRows}</ul>` : '<p class="muted small">No direct connections yet.</p>'}</div>${sharedHere.length ? `<div class="peek-section"><h4>Shared items</h4><div class="chips">${sharedHere.map((item) => `<span class="chip">${esc(typeLabel(item.type))}: ${esc(item.name)}</span>`).join("")}</div></div>` : ""}<div class="action-row" style="margin-top:12px"><a class="btn primary" href="${projectPageHref(key)}">Open project page</a><a class="btn" href="index.html?project=${encodeURIComponent(key)}">Show in Home</a></div>`,
      });
      return `<g class="node peek-trigger" data-key="${esc(key)}" data-peek="${peek}" style="cursor:pointer">
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" stroke="#fffefb" stroke-width="2"><title>${esc(label)} — click for a quick look</title></circle>
        <text class="node-label" x="${lx.toFixed(1)}" y="${(p.y + 3.5).toFixed(1)}" text-anchor="${anchor}">${esc(shortLabel)}</text>
      </g>`;
    })
    .join("");
  const svg = nodes.length
    ? `<div class="graph-shell"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="How projects are connected"><g>${edgeSvg}${nodeSvg}</g></svg></div>`
    : '<p class="empty-state">No connections yet. Projects are linked when they share files, topics, or folders.</p>';

  const edgeRows = edges
    .map((e, idx) => {
      const shared = [
        ...(e.files || []).slice(0, 6).map((f) => badge(f, "type-file")),
        ...(e.themes || []).slice(0, 5).map((t) => badge(t, "type-topic")),
        ...(e.skills || []).slice(0, 4).map((s) => badge(s, "type-skill")),
        ...(e.workspaces || []).slice(0, 3).map((w) => badge(w, "type-workspace")),
      ].join(" ");
      const hasTypes = [e.files.length ? "file" : "", e.themes.length ? "theme" : "", e.skills.length ? "skill" : "", e.workspaces.length ? "workspace" : ""].filter(Boolean).join(",");
      return `<tr class="edge-row" data-a="${esc(e.a)}" data-b="${esc(e.b)}" data-has="${esc(hasTypes)}"${idx >= PAGE ? " hidden" : ""}>
        <td><a href="${projectPageHref(e.a)}">${esc(nameFor(gl, e.a))}</a> and <a href="${projectPageHref(e.b)}">${esc(nameFor(gl, e.b))}</a></td>
        <td class="num">${e.score}</td>
        <td><div class="chips">${shared || '<span class="muted small">—</span>'}</div></td>
      </tr>`;
    })
    .join("");

  const itemRows = sharedItems
    .map(
      (item, idx) => `<tr class="shared-row" data-type="${esc(item.type)}" data-projects="${esc(item.projects.join(" "))}" data-name="${esc(item.name.toLowerCase())}"${idx >= PAGE ? " hidden" : ""}>
        <td>${badge(typeLabel(item.type), typeClass(item.type))}</td>
        <td class="mono">${esc(item.name)}</td>
        <td><div class="chips">${item.projects.map((k) => `<a class="chip" href="index.html?project=${encodeURIComponent(k)}">${esc(nameFor(gl, k))}</a>`).join("")}</div></td>
        <td class="num">${item.projects.length}</td>
      </tr>`
    )
    .join("");

  const projectKeys = [...new Set([...projects.map((p) => p.key), ...sharedItems.flatMap((i) => i.projects)])].sort((a, b) => nameFor(gl, a).localeCompare(nameFor(gl, b)));
  const sharedFiles = buildSharedFileHotspots(gl, 12);
  const sharedFilesHtml = sharedFiles.length
    ? `<div class="hot-files-grid">${sharedFiles
        .map(
          (file) => `<article class="hot-file">
        <div class="hot-file-head"><span class="mono">${esc(file.path)}</span><span class="small muted">${file.projects.size} project(s) · ${file.touches} touch(es)</span></div>
        <div class="chips">${file.projectKeys.map((k) => `<a class="chip" href="${projectPageHref(k)}">${esc(nameFor(gl, k))}</a>`).join("")}</div>
        <div class="small muted">Last touched ${timeTag(file.lastAt, now)} · <a href="search.html?q=${encodeURIComponent(file.path)}">Search mentions</a></div>
      </article>`
        )
        .join("")}</div>`
    : '<p class="small muted">No file path appears in more than one project yet.</p>';

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${projects.length}</div><div class="l">projects</div></div>
  <div class="card metric"><div class="n">${nodes.length}</div><div class="l">projects on the map</div><div class="small muted">${(rel.isolated || []).length} not connected</div></div>
  <div class="card metric"><div class="n">${edges.length}</div><div class="l">connections</div></div>
  <div class="card metric"><div class="n">${sharedItems.length}</div><div class="l">shared items</div></div>
</div>
<div class="chart-panel">
  <h2>How projects are connected ${helpTip("Two projects are connected when they mention the same file, topic, skill, or folder.")}</h2>
  <p class="hint">Projects are linked because they share files, topics, or folders. The map shows the 12 most connected projects and the strongest links; the tables below are limited to a few rows at a time. Click a node for a quick look.</p>
  <div class="legend-row">
    <span><i style="background:${STATUS_COLORS.active}"></i>Active</span>
    <span><i style="background:${STATUS_COLORS.paused}"></i>No recent activity</span>
    <span><i style="background:${STATUS_COLORS.archived}"></i>Archived</span>
    <span>Thicker line = more in common</span>
  </div>
  ${svg}
</div>
<section class="section-card" id="shared-files" style="margin-top:12px">
  <div class="hub-section-head" style="margin-top:0"><h2>Shared files across projects</h2><span class="small muted">${sharedFiles.length} file(s) touched in 2+ projects</span></div>
  <p class="small muted" style="margin-top:0">Files that appear in more than one project's sessions or handoff notes — useful context before editing shared code.</p>
  ${sharedFilesHtml}
</section>
<form class="toolbar hub-toolbar" id="relToolbar" action="relations.html" method="get">
  <div class="field">
    <label for="relProject">Filter by project</label>
    <select id="relProject"><option value="">All projects</option>${projectKeys.map((k) => `<option value="${esc(k)}">${esc(nameFor(gl, k))}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="relType">Type</label>
    <select id="relType">
      <option value="">All types</option>
      <option value="file">Files</option>
      <option value="theme">Topics</option>
      <option value="skill">Skills</option>
      <option value="workspace">Folders</option>
    </select>
  </div>
  <div class="field grow">
    <label for="relQ">Search shared items</label>
    <input type="search" id="relQ" placeholder="File, topic, skill, or folder">
  </div>
  <button type="button" class="btn" id="relClear" disabled>Clear filters</button>
  <span class="result-count" id="relCount">${edges.length} connection(s)</span>
</form>
<div class="filter-chips" id="relChips" aria-label="Active filters"></div>

<h2>What these projects share</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Projects</th><th class="num">Connection strength</th><th>What they share</th></tr></thead>
  <tbody id="edgeTable">${edgeRows || '<tr><td colspan="3" class="empty-state">No shared items between projects yet.</td></tr>'}</tbody>
</table></div>
<div class="load-more"><button type="button" class="btn" id="edgeMore"${edges.length > PAGE ? "" : " hidden"}>Show more connections</button></div>

<h2>Shared items <span class="small muted" id="sharedCount">${sharedItems.length} item(s)</span></h2>
<div class="table-wrap"><table>
  <thead><tr><th>Type</th><th>Item</th><th>Projects</th><th class="num">Count</th></tr></thead>
  <tbody id="sharedTable">${itemRows || '<tr><td colspan="4" class="empty-state">No shared items found.</td></tr>'}</tbody>
</table></div>
<div class="load-more"><button type="button" class="btn" id="sharedMore"${sharedItems.length > PAGE ? "" : " hidden"}>Show more shared items</button></div>

<h2>Projects with no connections</h2>
<p>${
    (rel.isolated || []).length
      ? (rel.isolated || []).map((k) => `<a class="badge" href="index.html?project=${encodeURIComponent(k)}">${esc(nameFor(gl, k))}</a>`).join(" ")
      : '<span class="muted">Every project is connected to at least one other project.</span>'
  }</p>`;

  const script = `
(function () {
  const sel = document.getElementById("relProject");
  const typeSel = document.getElementById("relType");
  const qInput = document.getElementById("relQ");
  const edgeRows = Array.from(document.querySelectorAll("#edgeTable .edge-row"));
  const sharedRows = Array.from(document.querySelectorAll("#sharedTable .shared-row"));
  const count = document.getElementById("relCount");
  const clearBtn = document.getElementById("relClear");
  const chips = document.getElementById("relChips");
  const edgeMore = document.getElementById("edgeMore");
  const sharedMore = document.getElementById("sharedMore");
  const sharedCount = document.getElementById("sharedCount");
  const PAGE = ${PAGE};
  let shownEdges = PAGE;
  let shownShared = PAGE;
  const allNodes = Array.from(document.querySelectorAll(".graph-shell .node"));
  const allEdges = Array.from(document.querySelectorAll(".graph-shell .edge"));
  function apply(updateUrl, keepPage) {
    const project = sel.value;
    const type = typeSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("project", project); setParam("type", type); setParam("q", q); }
    if (clearBtn) clearBtn.disabled = !(project || type || q);
    if (!keepPage) { shownEdges = PAGE; shownShared = PAGE; }
    let matchedEdges = 0;
    for (const row of edgeRows) {
      const okProject = !project || row.dataset.a === project || row.dataset.b === project;
      const okType = !type || (row.dataset.has || "").split(",").includes(type);
      const ok = okProject && okType;
      if (ok) matchedEdges++;
      row.hidden = !(ok && matchedEdges <= shownEdges);
      row.classList.toggle("edge-row-dim", !ok);
    }
    let matchedShared = 0;
    for (const row of sharedRows) {
      const okProject = !project || (row.dataset.projects || "").split(" ").includes(project);
      const okType = !type || row.dataset.type === type;
      const okQ = !q || (row.dataset.name || "").includes(q);
      const ok = okProject && okType && okQ;
      if (ok) matchedShared++;
      row.hidden = !(ok && matchedShared <= shownShared);
    }
    if (edgeMore) edgeMore.hidden = matchedEdges <= shownEdges;
    if (sharedMore) sharedMore.hidden = matchedShared <= shownShared;
    if (sharedCount) sharedCount.textContent = matchedShared + " item(s)";
    count.textContent = matchedEdges + " connection(s)" + (matchedEdges > shownEdges ? " (showing " + shownEdges + ")" : "");
    renderFilterChips(chips, [
      { label: "Project", value: project, text: sel.options[sel.selectedIndex].text, clear: () => { sel.value = ""; apply(true, false); } },
      { label: "Type", value: type, text: typeSel.options[typeSel.selectedIndex].text, clear: () => { typeSel.value = ""; apply(true, false); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true, false); } },
    ]);
    for (const el of allNodes) {
      const okNode = !project || el.dataset.key === project;
      el.classList.toggle("node-dim", !okNode);
    }
    for (const el of allEdges) {
      const okEdge = (!project || el.dataset.a === project || el.dataset.b === project) && (!type || (el.dataset.types || "").split(",").includes(type));
      el.classList.toggle("edge-dim", !okEdge);
    }
  }
  sel.value = qs("project");
  typeSel.value = qs("type");
  qInput.value = qs("q");
  sel.addEventListener("change", () => apply(true, false));
  typeSel.addEventListener("change", () => apply(true, false));
  qInput.addEventListener("input", debounce(() => apply(true, false), 150));
  document.getElementById("relClear").addEventListener("click", () => { sel.value = ""; typeSel.value = ""; qInput.value = ""; apply(true, false); });
  if (edgeMore) edgeMore.addEventListener("click", () => { shownEdges += PAGE; apply(false, true); });
  if (sharedMore) sharedMore.addEventListener("click", () => { shownShared += PAGE; apply(false, true); });
  for (const node of allNodes) {
    node.addEventListener("mouseenter", () => {
      const key = node.dataset.key;
      const neighbors = new Set([key]);
      for (const edge of allEdges) {
        if (edge.dataset.a === key || edge.dataset.b === key) { neighbors.add(edge.dataset.a); neighbors.add(edge.dataset.b); }
      }
      for (const n of allNodes) n.classList.toggle("node-dim", !neighbors.has(n.dataset.key));
      for (const edge of allEdges) edge.classList.toggle("edge-dim", edge.dataset.a !== key && edge.dataset.b !== key);
    });
    node.addEventListener("mouseleave", () => apply(false, true));
  }
  apply(false, false);
})();`;

  return hubPage({
    page: "relations.html",
    title: "Connections",
    subtitle: "How projects are linked by shared files, topics, skills, and folders",
    body,
    script,
    now,
    gl,
  });
}

function decisionCardServer(gl, d, now) {
  const projectName = d.projectName || nameFor(gl, d.project);
  return `<article class="thread-card decision-item peek-trigger" data-project="${esc(d.project)}" data-date="${esc(d.date)}" data-peek-kind="decision">
  <div class="meta-row">
    <span class="small muted">${timeTag(d.date, now)}</span>
    <a class="badge" href="${projectPageHref(d.project)}">${esc(projectName)}</a>
    ${badge(d.source === "manual" ? "Handoff note" : "Session summary", d.source === "manual" ? "kind-manual" : "kind-retro")}
    ${d.supersededBy ? badge("Superseded", "neutral") : ""}
    <span class="small muted">${esc(d.title)}</span>
  </div>
  <div class="thread-text"${d.supersededBy ? ' style="text-decoration:line-through"' : ""}>${esc(d.text)}</div>
  ${d.supersededBy ? `<p class="small muted">Superseded by: ${esc(d.supersededBy)}</p>` : ""}
  <a class="small" href="${esc(d.link)}">Open note</a>
</article>`;
}

function renderDecisionsPage(gl, { now = gl.now || Date.now() } = {}) {
  const decisions = gl.decisions || [];
  const projects = gl.projects || [];
  const projectKeys = [...new Set([...projects.map((p) => p.key), ...decisions.map((d) => d.project)])].sort((a, b) => nameFor(gl, a).localeCompare(nameFor(gl, b)));
  const PAGE = 30;
  const preview = decisions.slice(0, PAGE).map((d) => decisionCardServer(gl, d, now)).join("\n");
  const compact = decisions.map((d) => ({
    project: scrubAbsolutePaths(d.project || ""),
    projectName: scrubAbsolutePaths(d.projectName || nameFor(gl, d.project)),
    date: Number(d.date) || 0,
    title: scrubAbsolutePaths(d.title || ""),
    text: scrubAbsolutePaths(d.text || ""),
    link: scrubAbsolutePaths(d.link || ""),
    source: d.source || "",
    id: d.id || "",
    supersededBy: d.supersededBy ? scrubAbsolutePaths(d.supersededBy) : "",
  }));

  const body = `
<form class="toolbar hub-toolbar" id="decToolbar" action="decisions.html" method="get">
  <div class="field grow">
    <label for="decQ">Search decisions</label>
    <input type="search" id="decQ" placeholder="Text, project, or note...">
  </div>
  <div class="field">
    <label for="decProject">Project</label>
    <select id="decProject"><option value="">All projects</option>${projectKeys.map((k) => `<option value="${esc(k)}">${esc(nameFor(gl, k))}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="decPeriod">Time range</label>
    <select id="decPeriod">
      <option value="">Any time</option>
      <option value="7">Last 7 days</option>
      <option value="30">Last 30 days</option>
      <option value="90">Last 90 days</option>
      <option value="365">Last 365 days</option>
    </select>
  </div>
  <button type="button" class="btn" id="decClear" disabled>Clear filters</button>
  <span class="result-count" id="decCount">${decisions.length} decision(s)</span>
</form>
<div class="filter-chips" id="decChips" aria-label="Active filters"></div>
<p class="small muted">Decisions from session summaries and handoff notes. ${nowStamp(now)}</p>
<div id="decList" data-now="${now}">
  ${preview || '<p class="empty-state">No decisions recorded yet. Decisions appear here after you summarize work.</p>'}
</div>
<p class="empty-state" id="decEmpty" hidden>No decisions matched these filters. Try clearing a filter or widening the time range.</p>
<div class="load-more"><button type="button" class="btn" id="decMore" hidden>Show more</button></div>
<script id="decisions-data" type="application/json">${safeJson({ page: PAGE, items: compact })}</script>`;

  const script = `
(function () {
  const list = document.getElementById("decList");
  const payload = JSON.parse((document.getElementById("decisions-data") || {}).textContent || '{"page":30,"items":[]}');
  const items = Array.isArray(payload.items) ? payload.items : [];
  const PAGE = Number(payload.page) || 30;
  const qInput = document.getElementById("decQ");
  const projectSel = document.getElementById("decProject");
  const periodSel = document.getElementById("decPeriod");
  const count = document.getElementById("decCount");
  const clearBtn = document.getElementById("decClear");
  const empty = document.getElementById("decEmpty");
  const more = document.getElementById("decMore");
  const chips = document.getElementById("decChips");
  const NOW = Number(list.dataset.now) || Date.now();
  let shown = PAGE;
  let matches = items;
  function cardHtml(d) {
    const when = '<span class="when small muted"><time datetime="' + escHtml(new Date(Number(d.date)).toISOString()) + '" title="' + escHtml(fmtDate(d.date)) + '">' + escHtml(timeAgo(d.date)) + '</time></span>';
    const badgeCls = d.source === "manual" ? "kind-manual" : "kind-retro";
    const badgeText = d.source === "manual" ? "Handoff note" : "Session summary";
    return '<article class="thread-card decision-item peek-trigger" data-project="' + escHtml(d.project) + '" data-date="' + escHtml(String(d.date)) + '" data-peek-kind="decision">' +
      '<div class="meta-row">' + when +
      '<a class="badge" href="project.html?key=' + encodeURIComponent(d.project) + '">' + escHtml(d.projectName || d.project) + '</a>' +
      '<span class="badge ' + badgeCls + '">' + escHtml(badgeText) + '</span>' +
      (d.supersededBy ? '<span class="badge neutral">Superseded</span>' : '') +
      '<span class="small muted">' + escHtml(d.title) + '</span></div>' +
      '<div class="thread-text"' + (d.supersededBy ? ' style="text-decoration:line-through"' : '') + '>' + escHtml(d.text) + '</div>' +
      (d.supersededBy ? '<p class="small muted">Superseded by: ' + escHtml(d.supersededBy) + '</p>' : '') +
      '<a class="small" href="' + escHtml(d.link) + '">Open note</a>' +
      '</article>';
  }
  function apply(updateUrl, keepPage) {
    const q = qInput.value.trim();
    const project = projectSel.value;
    const period = periodSel.value;
    if (updateUrl) { setParam("q", q); setParam("project", project); setParam("period", period); }
    if (clearBtn) clearBtn.disabled = !(q || project || period);
    const qn = norm(q);
    const cutoff = period ? NOW - Number(period) * 86400000 : null;
    matches = items.filter((d) => {
      if (project && d.project !== project) return false;
      if (cutoff != null && Number(d.date) < cutoff) return false;
      if (qn) {
        const hay = norm([d.project, d.projectName, d.title, d.text, d.source].join(" "));
        if (!hay.includes(qn)) return false;
      }
      return true;
    });
    if (!keepPage) shown = PAGE;
    const slice = matches.slice(0, shown);
    if (!items.length) {
      list.innerHTML = '<p class="empty-state">No decisions recorded yet. Decisions appear here after you summarize work.</p>';
      if (empty) empty.hidden = true;
    } else if (!slice.length) {
      list.innerHTML = "";
      if (empty) empty.hidden = false;
    } else {
      list.innerHTML = slice.map(cardHtml).join("");
      if (empty) empty.hidden = true;
    }
    count.textContent = matches.length + " of " + items.length + " decision(s)" + (matches.length > shown ? " (showing " + shown + ")" : "");
    if (more) more.hidden = matches.length <= shown;
    renderFilterChips(chips, [
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Time range", value: period, text: periodSel.options[periodSel.selectedIndex].text, clear: () => { periodSel.value = ""; apply(true); } },
    ]);
  }
  qInput.value = qs("q");
  projectSel.value = qs("project");
  periodSel.value = qs("period");
  qInput.addEventListener("input", debounce(() => apply(true, false), 150));
  projectSel.addEventListener("change", () => apply(true, false));
  periodSel.addEventListener("change", () => apply(true, false));
  if (more) more.addEventListener("click", () => { shown += PAGE; apply(false, true); });
  document.getElementById("decClear").addEventListener("click", () => { qInput.value = ""; projectSel.value = ""; periodSel.value = ""; apply(true, false); });
  apply(false, false);
})();`;

  return hubPage({
    page: "decisions.html",
    title: "Decisions",
    subtitle: "Decisions made in earlier work, newest first",
    body,
    script,
    now,
    gl,
  });
}

function inRange(ms, since, until) {
  return ms >= since && ms <= until;
}

function capList(items, render, max = 30) {
  if (!items.length) return '<p class="small muted">Nothing in this period.</p>';
  const shown = items.slice(0, max).map(render).join("");
  const rest = items.length - max;
  return `<ul class="digest-list">${shown}</ul>${rest > 0 ? `<p class="small muted">… and ${rest} more item(s).</p>` : ""}`;
}

function buildDigestSection(gl, entry, now, previous = null) {
  const { since, until } = entry;
  const sessions = gl.sessions.filter((s) => inRange(s.created, since, until));
  const manuals = gl.manualNotes.filter((n) => inRange(n.date, since, until));
  const decisions = gl.decisions.filter((d) => inRange(d.date, since, until));
  const pending = gl.pending.filter((p) => inRange(p.date, since, until));
  const roots = sessions.filter((s) => !s.parentId).length;
  const subagents = sessions.length - roots;
  const openCodeSessions = gl.opencode && gl.opencode.available && Array.isArray(gl.opencode.sessions)
    ? gl.opencode.sessions.filter((s) => inRange(s.createdAt, since, until))
    : [];
  const tracked = { sessions: openCodeSessions.length, toolCalls: 0, toolErrors: 0, cost: 0, tokens: 0, todosDone: 0, compactions: 0, switches: 0 };
  const trackedByProject = new Map();
  for (const s of openCodeSessions) {
    tracked.toolCalls += Number(s.toolCalls) || 0;
    tracked.toolErrors += Number(s.toolErrors) || 0;
    tracked.cost += Number(s.cost) || 0;
    tracked.tokens += Number(s.tokensTotal) || 0;
    tracked.todosDone += Number(s.todoDone) || 0;
    tracked.compactions += Number(s.compactions) || 0;
    tracked.switches += (Number(s.agentSwitched) || 0) + (Number(s.modelSwitched) || 0);
    if (!trackedByProject.has(s.project)) trackedByProject.set(s.project, { key: s.project, sessions: 0, toolCalls: 0, toolErrors: 0, cost: 0, tokens: 0, todosDone: 0 });
    const row = trackedByProject.get(s.project);
    row.sessions++;
    row.toolCalls += Number(s.toolCalls) || 0;
    row.toolErrors += Number(s.toolErrors) || 0;
    row.cost += Number(s.cost) || 0;
    row.tokens += Number(s.tokensTotal) || 0;
    row.todosDone += Number(s.todoDone) || 0;
  }
  const trackedProjects = [...trackedByProject.values()].sort((a, b) => b.toolCalls - a.toolCalls || b.tokens - a.tokens || a.key.localeCompare(b.key));

  const byProject = new Map();
  const ensure = (k) => {
    if (!byProject.has(k)) byProject.set(k, { key: k, sessions: 0, manuals: 0, decisions: 0, pending: 0, lastAt: 0 });
    return byProject.get(k);
  };
  for (const s of sessions) {
    const row = ensure(s.project);
    row.sessions++;
    row.lastAt = Math.max(row.lastAt, s.created);
  }
  for (const n of manuals) {
    const row = ensure(n.project);
    row.manuals++;
    row.lastAt = Math.max(row.lastAt, n.date);
  }
  for (const d of decisions) ensure(d.project).decisions++;
  for (const p of pending) ensure(p.project).pending++;
  const projectRows = [...byProject.values()].sort((a, b) => b.sessions + b.manuals - (a.sessions + a.manuals) || b.decisions - a.decisions || a.key.localeCompare(b.key));

  const deliveries = [
    ...sessions
      .filter((s) => s.status === "done")
      .map((s) => ({ project: s.project, date: s.created, title: s.title, href: s.noteFile ? `../${s.project}/${s.noteFile}` : `../${s.project}/views/timeline.html?session=${encodeURIComponent(s.id)}`, kind: s.parentId ? "Subtask" : "Work session" })),
    ...manuals
      .filter((n) => n.status === "done")
      .map((n) => ({ project: n.project, date: n.date, title: n.title, href: `../${n.project}/${n.file}`, kind: "Handoff note" })),
  ].sort((a, b) => b.date - a.date);

  const reworkMap = new Map();
  for (const s of sessions) {
    for (const f of new Set(s.files || [])) {
      if (!reworkMap.has(f)) reworkMap.set(f, { file: f, sessions: new Set(), projects: new Set() });
      const r = reworkMap.get(f);
      r.sessions.add(`${s.project}:${s.id}`);
      r.projects.add(s.project);
    }
  }
  const rework = [...reworkMap.values()].filter((r) => r.sessions.size > 1).sort((a, b) => b.sessions.size - a.sessions.size || a.file.localeCompare(b.file));

  const projectTable = projectRows.length
    ? `<div class="table-wrap"><table>
        <thead><tr><th>Project</th><th class="num">Work sessions</th><th class="num">Handoff notes</th><th class="num">Decisions</th><th class="num">Open items</th><th>Last update</th></tr></thead>
        <tbody>${projectRows
          .map(
            (r) => `<tr>
          <td><a href="${projectPageHref(r.key)}">${esc(nameFor(gl, r.key))}</a></td>
          <td class="num">${r.sessions}</td><td class="num">${r.manuals}</td><td class="num">${r.decisions}</td><td class="num">${r.pending}</td>
          <td class="small">${timeTag(r.lastAt, now)}</td></tr>`
          )
          .join("")}</tbody></table></div>`
    : '<p class="empty-state">No activity in this period.</p>';

  const deliveryList = capList(
    deliveries,
    (d) => `<li>${timeTag(d.date, now)} · <a class="badge" href="index.html?project=${encodeURIComponent(d.project)}">${esc(nameFor(gl, d.project))}</a> ${badge(d.kind)} <a href="${esc(d.href)}">${esc(d.title)}</a></li>`,
    30
  );
  const decisionList = capList(
    decisions,
    (d) => `<li>${timeTag(d.date, now)} · <a class="badge" href="index.html?project=${encodeURIComponent(d.project)}">${esc(d.projectName || nameFor(gl, d.project))}</a> ${d.supersededBy ? `${badge("Superseded", "neutral")} <span style="text-decoration:line-through">${esc(d.text)}</span> <span class="small muted">→ ${esc(d.supersededBy)}</span>` : esc(d.text)} <a class="small" href="${esc(d.link)}">Open note</a></li>`,
    30
  );
  const pendingList = capList(
    pending,
    (p) => `<li>${timeTag(p.date, now)} · <a class="badge" href="index.html?project=${encodeURIComponent(p.project)}">${esc(p.projectName || nameFor(gl, p.project))}</a> ${esc(p.text)} <a class="small" href="${esc(p.link)}">Open note</a></li>`,
    30
  );
  const reworkList = capList(
    rework,
    (r) => `<li><span class="mono">${esc(r.file)}</span> - worked on in ${r.sessions.size} session(s) across ${esc([...r.projects].map((k) => nameFor(gl, k)).join(", "))}</li>`,
    20
  );

  const prevSessions = previous ? gl.sessions.filter((s) => inRange(s.created, previous.since, previous.until)).length : null;
  const prevManuals = previous ? gl.manualNotes.filter((n) => inRange(n.date, previous.since, previous.until)).length : null;
  const prevDelta = prevSessions == null ? null : sessions.length - prevSessions;
  const prevNoteDelta = prevManuals == null ? null : manuals.length - prevManuals;
  const topProject = projectRows[0] || null;
  const maxProjectActivity = Math.max(1, ...projectRows.map((r) => r.sessions + r.manuals));
  const miniBars = projectRows.length
    ? `<div class="mini-bars">${projectRows
        .slice(0, 8)
        .map((r) => {
          const value = r.sessions + r.manuals;
          const pct = Math.max(4, Math.round((value / maxProjectActivity) * 100));
          return `<div class="mini-bar-row"><a href="${projectPageHref(r.key)}">${esc(nameFor(gl, r.key))}</a><div class="track"><div class="fill" style="width:${pct}%"></div></div><div class="num">${value}</div></div>`;
        })
        .join("")}</div>`
    : "";
  const highlights = [];
  if (topProject) highlights.push(`${nameFor(gl, topProject.key)} had the most activity (${topProject.sessions} work session(s), ${topProject.manuals} handoff note(s)).`);
  highlights.push(`${decisions.length} decision(s) recorded and ${pending.length} open item(s) still waiting.`);
  if (tracked.sessions) {
    const failed = tracked.toolErrors ? ` (${tracked.toolErrors} failed)` : "";
    const parts = [`${tracked.toolCalls} tool call(s)${failed}`, `${formatTokens(tracked.tokens)} tokens`];
    if (tracked.cost > 0) parts.push(`${formatCost(tracked.cost)} recorded cost`);
    if (tracked.todosDone > 0) parts.push(`${tracked.todosDone} checklist item(s) done`);
    highlights.push(`OpenCode tracked ${tracked.sessions} run(s): ${parts.join(", ")}.`);
  }
  if (previous && prevDelta != null) {
    const word = prevDelta > 0 ? `+${prevDelta}` : String(prevDelta);
    const noteWord = prevNoteDelta > 0 ? `+${prevNoteDelta}` : String(prevNoteDelta);
    highlights.push(`Compared with the previous ${entry.gran}: ${word} work session(s) and ${noteWord} handoff note(s).`);
  } else {
    highlights.push(`No previous ${entry.gran} to compare yet.`);
  }
  const trackedList = capList(
    trackedProjects,
    (r) => `<li><a class="badge" href="${projectPageHref(r.key)}">${esc(nameFor(gl, r.key))}</a> ${r.sessions} tracked run(s) · ${r.toolCalls} tool call(s)${r.toolErrors ? ` (${r.toolErrors} failed)` : ""} · ${formatTokens(r.tokens)} tokens${r.cost > 0 ? ` · ${formatCost(r.cost)} recorded cost` : ""}${r.todosDone ? ` · ${r.todosDone} checklist item(s) done` : ""}</li>`,
    20
  );
  const summaryText = [
    `Summary - ${entry.label}`,
    ...highlights.map((h) => `- ${h}`),
    `Completed work: ${deliveries.length} · Decisions: ${decisions.length} · Open items: ${pending.length} · Files revisited: ${rework.length}`,
    ...(tracked.sessions ? [`OpenCode tracked: ${tracked.sessions} run(s) · ${tracked.toolCalls} tool call(s) · ${formatTokens(tracked.tokens)} tokens${tracked.cost > 0 ? ` · ${formatCost(tracked.cost)}` : ""}`] : []),
  ].join("\n");

  return `
<div class="action-row" style="margin-bottom:8px"><button type="button" class="btn sm" data-copy="${esc(summaryText)}">Copy summary</button><span class="small muted">${esc(entry.label)}</span></div>
<div class="grid cards">
  <div class="card metric"><div class="n">${sessions.length}</div><div class="l">work sessions</div><div class="small muted">${roots} main · ${subagents} subtask(s)</div></div>
  <div class="card metric"><div class="n">${manuals.length}</div><div class="l">handoff notes</div></div>
  <div class="card metric"><div class="n">${deliveries.length}</div><div class="l">completed work</div></div>
  <div class="card metric"><div class="n">${decisions.length}</div><div class="l">decisions</div><div class="small muted">${pending.length} open item(s)</div></div>
  <div class="card metric"><div class="n">${rework.length}</div><div class="l">files worked on more than once</div></div>
  <div class="card metric"><div class="n">${projectRows.length}</div><div class="l">active projects in period</div></div>
  ${tracked.sessions ? `<div class="card metric"><div class="n">${tracked.sessions}</div><div class="l">OpenCode runs</div><div class="small muted">${tracked.toolCalls} tool calls · ${formatTokens(tracked.tokens)} tokens</div></div>` : ""}
</div>
<div class="callout" style="margin-top:12px">
  <ul class="plain-list highlights">${highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
</div>
<h3 style="margin:14px 0 6px">By project</h3>
${miniBars}
${projectTable}
<details class="tech-details"><summary>Show details: completed work, decisions, open items, revisited files</summary><div class="chart-grid" style="margin-top:14px">
  <div class="chart-panel"><h3>Completed work</h3>${deliveryList}</div>
  <div class="chart-panel"><h3>Decisions</h3>${decisionList}</div>
  <div class="chart-panel"><h3>Open items</h3>${pendingList}</div>
  <div class="chart-panel"><h3>Files revisited (worked on more than once)</h3>${reworkList}</div>
  ${tracked.sessions ? `<div class="chart-panel"><h3>OpenCode activity by project</h3>${trackedList}</div>` : ""}
</div></details>`;
}

function periodHasActivity(gl, entry) {
  return (
    gl.sessions.some((s) => inRange(s.created, entry.since, entry.until)) ||
    gl.manualNotes.some((n) => inRange(n.date, entry.since, entry.until)) ||
    gl.decisions.some((d) => inRange(d.date, entry.since, entry.until))
  );
}

function renderDigestPage(gl, { now = gl.now || Date.now() } = {}) {
  const weekKeys = new Set();
  const monthKeys = new Set();
  for (const s of gl.sessions || []) {
    weekKeys.add(localIsoWeek(s.created));
    monthKeys.add(localMonthKey(s.created));
  }
  for (const n of gl.manualNotes || []) {
    weekKeys.add(localIsoWeek(n.date));
    monthKeys.add(localMonthKey(n.date));
  }
  weekKeys.add(localIsoWeek(now));
  monthKeys.add(localMonthKey(now));
  const entries = [];
  for (const key of [...weekKeys].sort().reverse().slice(0, 8)) {
    const r = rangeForPeriod(key, "week");
    if (!r) continue;
    entries.push({ key, gran: "week", label: `Week of ${periodDateRange(r.since, r.until)}`, since: r.since, until: r.until });
  }
  for (const key of [...monthKeys].sort().reverse().slice(0, 12)) {
    const r = rangeForPeriod(key, "month");
    if (!r) continue;
    entries.push({ key, gran: "month", label: periodMonthLabel(key), since: r.since, until: r.until });
  }
  if (!entries.length) entries.push({ key: "all", gran: "all", label: "All time", since: 0, until: now });
  const withActivity = entries.find((entry) => periodHasActivity(gl, entry));
  const defaultKey = (withActivity || entries[0]).key;
  const previousByKey = new Map();
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      if (entries[j].gran === entries[i].gran) {
        previousByKey.set(entries[i].key, entries[j]);
        break;
      }
    }
  }
  const sections = entries
    .map((entry) => `<section class="period-view" data-period-view="${esc(entry.key)}"${entry.key === defaultKey ? "" : " hidden"}>${buildDigestSection(gl, entry, now, previousByKey.get(entry.key) || null)}</section>`)
    .join("\n");
  const weeks = entries.filter((e) => e.gran === "week");
  const months = entries.filter((e) => e.gran === "month");
  const options = (list) => list.map((e) => `<option value="${esc(e.key)}"${e.key === defaultKey ? " selected" : ""}>${esc(e.label)}</option>`).join("");
  const select = `<select id="periodSelect" style="min-width:260px" aria-label="Summary period">${weeks.length ? `<optgroup label="Weeks">${options(weeks)}</optgroup>` : ""}${months.length ? `<optgroup label="Months">${options(months)}</optgroup>` : ""}</select>`;
  const body = `
<div class="period-nav">
  <button class="btn sm" id="periodPrev" type="button" title="Previous period">Previous</button>
  ${select}
  <button class="btn sm" id="periodNext" type="button" title="Next period">Next</button>
  <span class="spacer"></span>
  ${nowStamp(now)}
  <span class="small muted">Use <span class="mono">?period=KEY</span> in the address to open a specific period</span>
</div>
${sections}`;
  const script = `
(function () {
  const sections = Array.from(document.querySelectorAll("[data-period-view]"));
  const keys = sections.map((s) => s.dataset.periodView);
  const select = document.getElementById("periodSelect");
  const prev = document.getElementById("periodPrev");
  const next = document.getElementById("periodNext");
  const DEFAULT = ${JSON.stringify(defaultKey)};
  function show(key, updateUrl) {
    if (!keys.includes(key)) key = DEFAULT;
    sections.forEach((s) => { s.hidden = s.dataset.periodView !== key; });
    if (select) select.value = key;
    if (prev) prev.disabled = keys.indexOf(key) <= 0;
    if (next) next.disabled = keys.indexOf(key) >= keys.length - 1;
    if (updateUrl) setParam("period", key);
  }
  const initial = qs("period") || DEFAULT;
  show(initial, false);
  if (select) select.addEventListener("change", () => show(select.value, true));
  if (prev) prev.addEventListener("click", () => { const i = keys.indexOf(select.value); if (i > 0) show(keys[i - 1], true); });
  if (next) next.addEventListener("click", () => { const i = keys.indexOf(select.value); if (i >= 0 && i < keys.length - 1) show(keys[i + 1], true); });
})();`;
  return hubPage({
    page: "digest.html",
    title: "Period Summary",
    subtitle: "What got done, what was decided, and what is still open",
    body,
    script,
    now,
    gl,
  });
}

export { renderDecisionsPage, renderDigestPage, renderRelationsPage };
