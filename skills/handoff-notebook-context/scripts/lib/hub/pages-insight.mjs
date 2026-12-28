// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: paginas de relacoes, decisoes globais e retrospectiva global
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples para leigos (v1.2.0) | Antes: textos tecnicos em portugues | Depois: Connections explicado, Decisions e Period Summary em ingles simples com chips e nomes legiveis

// Plain-English global hub pages: Connections, Decisions, Period Summary.

import { localDateKey, localIsoWeek, localMonthKey } from "../common.mjs";
import { rangeForPeriod } from "../insights.mjs";
import {
  badge,
  categoryLabel,
  DAY_MS,
  esc,
  fmt,
  helpTip,
  hubPage,
  kindBadge,
  nameFor,
  nowStamp,
  projectLink,
  STATUS_COLORS,
  statusBadge,
  taskStatusBadge,
  timeTag,
  typeClass,
  typeLabel,
} from "./base.mjs";

function renderRelationsPage(gl, { now = gl.now || Date.now() } = {}) {
  const rel = gl.relations || { edges: [], nodes: [], isolated: [], degree: {}, sharedItems: [] };
  const projects = gl.projects || [];
  const nodes = rel.nodes || [];
  const W = 960, H = 600, cx = W / 2, cy = H / 2;
  const radius = nodes.length <= 1 ? 0 : Math.min(240, Math.max(150, nodes.length * 12));
  const pos = new Map();
  nodes.forEach((key, i) => {
    const angle = nodes.length === 1 ? 0 : (2 * Math.PI * i) / nodes.length - Math.PI / 2;
    pos.set(key, { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
  });
  const visualEdges = (rel.edges || []).filter((e) => pos.has(e.a) && pos.has(e.b));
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
      return `<line class="edge" data-a="${esc(e.a)}" data-b="${esc(e.b)}" x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="#0f766e" stroke-opacity="${op}" stroke-width="${w}"><title>${esc(nameFor(gl, e.a))} and ${esc(nameFor(gl, e.b))}: ${esc(shared.join(", "))}</title></line>`;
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
      return `<g class="node" data-key="${esc(key)}">
        <a href="index.html?project=${encodeURIComponent(key)}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" stroke="#fffefb" stroke-width="2"><title>${esc(label)} (${esc(status === "active" ? "Active" : status === "paused" ? "No recent activity" : "Archived")})</title></circle></a>
        <text class="node-label" x="${lx.toFixed(1)}" y="${(p.y + 3.5).toFixed(1)}" text-anchor="${anchor}">${esc(shortLabel)}</text>
      </g>`;
    })
    .join("");
  const svg = nodes.length
    ? `<div class="graph-shell"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="How projects are connected"><g>${edgeSvg}${nodeSvg}</g></svg></div>`
    : '<p class="empty-state">No connections yet. Projects are linked when they share files, topics, or folders.</p>';

  const edgeRows = (rel.edges || [])
    .map((e) => {
      const shared = [
        ...(e.files || []).slice(0, 6).map((f) => badge(f, "type-file")),
        ...(e.themes || []).slice(0, 5).map((t) => badge(t, "type-topic")),
        ...(e.skills || []).slice(0, 4).map((s) => badge(s, "type-skill")),
        ...(e.workspaces || []).slice(0, 3).map((w) => badge(w, "type-workspace")),
      ].join(" ");
      return `<tr class="edge-row" data-a="${esc(e.a)}" data-b="${esc(e.b)}">
        <td><a href="index.html?project=${encodeURIComponent(e.a)}">${esc(nameFor(gl, e.a))}</a> and <a href="index.html?project=${encodeURIComponent(e.b)}">${esc(nameFor(gl, e.b))}</a></td>
        <td class="num">${e.score}</td>
        <td><div class="chips">${shared || '<span class="muted small">—</span>'}</div></td>
      </tr>`;
    })
    .join("");

  const itemRows = (rel.sharedItems || [])
    .map(
      (item) => `<tr class="shared-row" data-type="${esc(item.type)}" data-projects="${esc(item.projects.join(" "))}" data-name="${esc(item.name.toLowerCase())}">
        <td>${badge(typeLabel(item.type), typeClass(item.type))}</td>
        <td class="mono">${esc(item.name)}</td>
        <td><div class="chips">${item.projects.map((k) => `<a class="chip" href="index.html?project=${encodeURIComponent(k)}">${esc(nameFor(gl, k))}</a>`).join("")}</div></td>
        <td class="num">${item.projects.length}</td>
      </tr>`
    )
    .join("");

  const projectKeys = [...new Set([...projects.map((p) => p.key), ...(rel.sharedItems || []).flatMap((i) => i.projects)])].sort((a, b) => nameFor(gl, a).localeCompare(nameFor(gl, b)));

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${projects.length}</div><div class="l">projects</div></div>
  <div class="card metric"><div class="n">${nodes.length}</div><div class="l">projects on the map</div><div class="small muted">${(rel.isolated || []).length} not connected</div></div>
  <div class="card metric"><div class="n">${(rel.edges || []).length}</div><div class="l">connections</div></div>
  <div class="card metric"><div class="n">${(rel.sharedItems || []).length}</div><div class="l">shared items</div></div>
</div>
<div class="chart-panel">
  <h2>How projects are connected ${helpTip("Two projects are connected when they mention the same file, topic, skill, or folder.")}</h2>
  <p class="hint">Projects are linked because they share files, topics, or folders. Click a project to filter the lists below.</p>
  <div class="legend-row">
    <span><i style="background:${STATUS_COLORS.active}"></i>Active</span>
    <span><i style="background:${STATUS_COLORS.paused}"></i>No recent activity</span>
    <span><i style="background:${STATUS_COLORS.archived}"></i>Archived</span>
    <span>Thicker line = more in common</span>
  </div>
  ${svg}
</div>
<form class="toolbar hub-toolbar" id="relToolbar" action="relations.html" method="get">
  <div class="field">
    <label for="relProject">Filter by project</label>
    <select id="relProject"><option value="">All projects</option>${projectKeys.map((k) => `<option value="${esc(k)}">${esc(nameFor(gl, k))}</option>`).join("")}</select>
  </div>
  <div class="field grow">
    <label for="relQ">Search shared items</label>
    <input type="search" id="relQ" placeholder="File, topic, skill, or folder">
  </div>
  <button type="button" class="btn" id="relClear">Clear filters</button>
  <span class="result-count" id="relCount">${(rel.edges || []).length} connection(s)</span>
</form>
<div class="filter-chips" id="relChips" aria-label="Active filters"></div>

<h2>What these projects share</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Projects</th><th class="num">Connection strength</th><th>What they share</th></tr></thead>
  <tbody id="edgeTable">${edgeRows || '<tr><td colspan="3" class="empty-state">No shared items between projects yet.</td></tr>'}</tbody>
</table></div>

<h2>Shared items</h2>
<div class="table-wrap"><table>
  <thead><tr><th>Type</th><th>Item</th><th>Projects</th><th class="num">Count</th></tr></thead>
  <tbody id="sharedTable">${itemRows || '<tr><td colspan="4" class="empty-state">No shared items found.</td></tr>'}</tbody>
</table></div>

<h2>Projects with no connections</h2>
<p>${
    (rel.isolated || []).length
      ? (rel.isolated || []).map((k) => `<a class="badge" href="index.html?project=${encodeURIComponent(k)}">${esc(nameFor(gl, k))}</a>`).join(" ")
      : '<span class="muted">Every project is connected to at least one other project.</span>'
  }</p>`;

  const script = `
(function () {
  const sel = document.getElementById("relProject");
  const qInput = document.getElementById("relQ");
  const edgeRows = Array.from(document.querySelectorAll("#edgeTable .edge-row"));
  const sharedRows = Array.from(document.querySelectorAll("#sharedTable .shared-row"));
  const count = document.getElementById("relCount");
  const chips = document.getElementById("relChips");
  function apply(updateUrl) {
    const project = sel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("project", project); setParam("q", q); }
    let visibleEdges = 0;
    for (const row of edgeRows) {
      const ok = !project || row.dataset.a === project || row.dataset.b === project;
      row.hidden = !ok;
      row.classList.toggle("edge-row-dim", !ok);
      if (ok) visibleEdges++;
    }
    for (const row of sharedRows) {
      const okProject = !project || (row.dataset.projects || "").split(" ").includes(project);
      const okQ = !q || (row.dataset.name || "").includes(q);
      row.hidden = !(okProject && okQ);
    }
    count.textContent = visibleEdges + " connection(s)";
    renderFilterChips(chips, [
      { label: "Project", value: project, text: sel.options[sel.selectedIndex].text, clear: () => { sel.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
    ]);
    for (const el of document.querySelectorAll(".graph-shell .node")) {
      el.classList.toggle("node-dim", Boolean(project) && el.dataset.key !== project);
    }
    for (const el of document.querySelectorAll(".graph-shell .edge")) {
      const ok = !project || el.dataset.a === project || el.dataset.b === project;
      el.classList.toggle("edge-dim", !ok);
    }
  }
  sel.value = qs("project");
  qInput.value = qs("q");
  sel.addEventListener("change", () => apply(true));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("relClear").addEventListener("click", () => { sel.value = ""; qInput.value = ""; apply(true); });
  apply(false);
})();`;

  return hubPage({
    page: "relations.html",
    title: "Connections",
    subtitle: "How projects are linked by shared files, topics, skills, and folders",
    body,
    script,
    now,
  });
}

function renderDecisionsPage(gl, { now = gl.now || Date.now() } = {}) {
  const decisions = gl.decisions || [];
  const projects = gl.projects || [];
  const projectKeys = [...new Set([...projects.map((p) => p.key), ...decisions.map((d) => d.project)])].sort((a, b) => nameFor(gl, a).localeCompare(nameFor(gl, b)));
  const cards = decisions
    .map((d) => {
      const searchText = [d.project, d.projectName || nameFor(gl, d.project), d.text, d.title, d.source].join(" ").toLowerCase();
      return `<article class="thread-card decision-item" data-project="${esc(d.project)}" data-date="${d.date}" data-search="${esc(searchText)}">
        <div class="meta-row">
          <span class="small muted">${timeTag(d.date, now)}</span>
          <a class="badge" href="../${encodeURIComponent(d.project)}/views/index.html">${esc(d.projectName || nameFor(gl, d.project))}</a>
          ${badge(d.source === "manual" ? "Handoff note" : "Session summary", d.source === "manual" ? "kind-manual" : "kind-retro")}
          <span class="small muted">${esc(d.title)}</span>
        </div>
        <div class="thread-text">${esc(d.text)}</div>
        <a class="small" href="${esc(d.link)}">Open original note</a>
      </article>`;
    })
    .join("\n");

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
  <button type="button" class="btn" id="decClear">Clear filters</button>
  <span class="result-count" id="decCount">${decisions.length} decision(s)</span>
</form>
<div class="filter-chips" id="decChips" aria-label="Active filters"></div>
<p class="small muted">Decisions from session summaries and handoff notes. ${nowStamp(now)}</p>
<div id="decList" data-now="${now}">
  ${cards || '<p class="empty-state">No decisions recorded yet. Decisions appear here after you summarize work.</p>'}
</div>`;

  const script = `
(function () {
  const list = document.getElementById("decList");
  const items = Array.from(list.querySelectorAll(".decision-item"));
  const qInput = document.getElementById("decQ");
  const projectSel = document.getElementById("decProject");
  const periodSel = document.getElementById("decPeriod");
  const count = document.getElementById("decCount");
  const chips = document.getElementById("decChips");
  const NOW = Number(list.dataset.now) || Date.now();
  function apply(updateUrl) {
    const q = qInput.value.trim().toLowerCase();
    const project = projectSel.value;
    const period = periodSel.value;
    if (updateUrl) { setParam("q", q); setParam("project", project); setParam("period", period); }
    const cutoff = period ? NOW - Number(period) * 86400000 : null;
    let visible = 0;
    for (const item of items) {
      const ok = (!project || item.dataset.project === project) &&
        (cutoff == null || Number(item.dataset.date) >= cutoff) &&
        (!q || (item.dataset.search || "").includes(q));
      item.hidden = !ok;
      if (ok) visible++;
    }
    count.textContent = visible + " of " + items.length + " decision(s)";
    renderFilterChips(chips, [
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Time range", value: period, text: periodSel.options[periodSel.selectedIndex].text, clear: () => { periodSel.value = ""; apply(true); } },
    ]);
  }
  qInput.value = qs("q");
  projectSel.value = qs("project");
  periodSel.value = qs("period");
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  projectSel.addEventListener("change", () => apply(true));
  periodSel.addEventListener("change", () => apply(true));
  document.getElementById("decClear").addEventListener("click", () => { qInput.value = ""; projectSel.value = ""; periodSel.value = ""; apply(true); });
  apply(false);
})();`;

  return hubPage({
    page: "decisions.html",
    title: "Decisions",
    subtitle: "Decisions made in earlier work, newest first",
    body,
    script,
    now,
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

function buildDigestSection(gl, entry, now) {
  const { since, until } = entry;
  const sessions = gl.sessions.filter((s) => inRange(s.created, since, until));
  const manuals = gl.manualNotes.filter((n) => inRange(n.date, since, until));
  const decisions = gl.decisions.filter((d) => inRange(d.date, since, until));
  const pending = gl.pending.filter((p) => inRange(p.date, since, until));
  const roots = sessions.filter((s) => !s.parentId).length;
  const subagents = sessions.length - roots;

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
          <td><a href="../${encodeURIComponent(r.key)}/views/index.html">${esc(nameFor(gl, r.key))}</a></td>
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
    (d) => `<li>${timeTag(d.date, now)} · <a class="badge" href="index.html?project=${encodeURIComponent(d.project)}">${esc(d.projectName || nameFor(gl, d.project))}</a> ${esc(d.text)} <a class="small" href="${esc(d.link)}">open note</a></li>`,
    30
  );
  const pendingList = capList(
    pending,
    (p) => `<li>${timeTag(p.date, now)} · <a class="badge" href="index.html?project=${encodeURIComponent(p.project)}">${esc(p.projectName || nameFor(gl, p.project))}</a> ${esc(p.text)} <a class="small" href="${esc(p.link)}">open note</a></li>`,
    30
  );
  const reworkList = capList(
    rework,
    (r) => `<li><span class="mono">${esc(r.file)}</span> - worked on in ${r.sessions.size} session(s) across ${esc([...r.projects].map((k) => nameFor(gl, k)).join(", "))}</li>`,
    20
  );

  return `
<div class="grid cards">
  <div class="card metric"><div class="n">${sessions.length}</div><div class="l">work sessions</div><div class="small muted">${roots} main · ${subagents} subtask(s)</div></div>
  <div class="card metric"><div class="n">${manuals.length}</div><div class="l">handoff notes</div></div>
  <div class="card metric"><div class="n">${deliveries.length}</div><div class="l">completed work</div></div>
  <div class="card metric"><div class="n">${decisions.length}</div><div class="l">decisions</div><div class="small muted">${pending.length} open item(s)</div></div>
  <div class="card metric"><div class="n">${rework.length}</div><div class="l">files worked on more than once</div></div>
  <div class="card metric"><div class="n">${projectRows.length}</div><div class="l">active projects in period</div></div>
</div>
<h3 style="margin:14px 0 6px">By project</h3>
${projectTable}
<div class="chart-grid" style="margin-top:14px">
  <div class="chart-panel"><h3>Completed work</h3>${deliveryList}</div>
  <div class="chart-panel"><h3>Decisions</h3>${decisionList}</div>
  <div class="chart-panel"><h3>Open items</h3>${pendingList}</div>
  <div class="chart-panel"><h3>Files revisited (worked on more than once)</h3>${reworkList}</div>
</div>`;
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
    entries.push({ key, gran: "week", label: `Week ${key} (${localDateKey(r.since)} - ${localDateKey(r.until)})`, since: r.since, until: r.until });
  }
  for (const key of [...monthKeys].sort().reverse().slice(0, 12)) {
    const r = rangeForPeriod(key, "month");
    if (!r) continue;
    entries.push({ key, gran: "month", label: `Month ${key}`, since: r.since, until: r.until });
  }
  if (!entries.length) entries.push({ key: "all", gran: "all", label: "All time", since: 0, until: now });
  const withActivity = entries.find((entry) => periodHasActivity(gl, entry));
  const defaultKey = (withActivity || entries[0]).key;
  const sections = entries
    .map((entry) => `<section class="period-view" data-period-view="${esc(entry.key)}"${entry.key === defaultKey ? "" : " hidden"}>${buildDigestSection(gl, entry, now)}</section>`)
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
  });
}

export { renderDecisionsPage, renderDigestPage, renderRelationsPage };
