// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: paginas index (portfolio/visao do dia), timeline e busca global
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples para leigos (v1.2.0) | Antes: textos tecnicos em portugues | Depois: Home orientada a tarefas, History e Search em ingles simples com chips, resumo e impressao
// @data 28-12-2026 12:07 | Tipo: correcao | Motivo: Evitar links quebrados para projetos sem paginas geradas | Antes: cartao sempre apontava para views/index.html | Depois: cartao mostra Notebook not ready e nao cria links quebrados

// Plain-English global hub pages: Home (portfolio + what to do now), History, Search.

import { stackedBars } from "../charts.mjs";
import { buildSearchIndex } from "../hubstore.mjs";
import {
  badge,
  categoryLabel,
  DAY_MS,
  esc,
  fmt,
  helpTip,
  hubPage,
  kindBadge,
  localDateKey,
  localIsoWeek,
  nameFor,
  nowStamp,
  PALETTE,
  projectLink,
  safeJson,
  serverNote,
  statusBadge,
  taskStatusBadge,
  themeChips,
  timeTag,
} from "./base.mjs";

function recentHandoffs(gl, limit = 12) {
  const items = [];
  for (const note of gl.manualNotes || []) {
    items.push({
      kind: "manual",
      project: note.project,
      projectName: note.projectName || nameFor(gl, note.project),
      date: note.date,
      title: note.title,
      status: note.status,
      summary: note.goal || note.summary,
      href: `../${note.project}/${note.file}`,
    });
  }
  for (const s of gl.sessions || []) {
    if (!s.noteFile) continue;
    items.push({
      kind: "retro",
      project: s.project,
      projectName: s.projectName || nameFor(gl, s.project),
      date: s.created,
      title: s.title,
      status: s.status,
      summary: s.summary || s.goal,
      href: `../${s.project}/${s.noteFile}`,
    });
  }
  items.sort((a, b) => b.date - a.date);
  return items.slice(0, limit);
}

function attentionBriefing(gl, t) {
  return [
    `Project: ${nameFor(gl, t.project)}`,
    `Topic: ${t.text}`,
    `Status: ${categoryLabel(t.category)}`,
    `Added: ${t.ageDays} day(s) ago`,
    `From: ${t.sourceTitle}`,
    `Link: ${t.href}`,
  ].join("\n");
}

function projectFilterOptions(gl, projects) {
  return projects.map((p) => ({ key: p.key, name: p.name || nameFor(gl, p.key) })).sort((a, b) => a.name.localeCompare(b.name));
}

function renderIndexPage(gl, { now = gl.now || Date.now() } = {}) {
  const totals = gl.totals;
  const since7 = now - 7 * DAY_MS;
  const recentSessions = gl.sessions.filter((s) => s.created >= since7);
  const recentNotes = gl.manualNotes.filter((n) => n.date >= since7);
  const recentDecisions = gl.decisions.filter((d) => d.date >= since7);
  const projects = gl.projects || [];
  const attention = (gl.attention || []).slice(0, 8);
  const pendingTop = (gl.pending || []).slice(0, 6);
  const handoffs = recentHandoffs(gl, 10);
  const projectByKey = new Map(projects.map((p) => [p.key, p]));
  const resumeThread = attention.find((t) => t.category !== "sem-retomada") || attention[0] || null;
  const latestProject = projects.find((p) => p.lastHandoff) || null;

  const resumeTitle = resumeThread ? resumeThread.text : latestProject && latestProject.lastHandoff ? latestProject.lastHandoff.title : "No work has been recorded yet.";
  const resumeProjectKey = resumeThread ? resumeThread.project : latestProject ? latestProject.key : "";
  const resumeHref = resumeThread ? resumeThread.href : latestProject && latestProject.lastHandoff ? latestProject.lastHandoff.href : "";
  const resumeMeta = resumeThread
    ? `${nameFor(gl, resumeThread.project)} · ${categoryLabel(resumeThread.category)} · ${timeTag(resumeThread.createdAt, now)}`
    : latestProject && latestProject.lastHandoff
    ? `${nameFor(gl, latestProject.key)} · ${timeTag(latestProject.lastHandoff.date, now)}`
    : "";

  const changedItems = [
    ...recentSessions.slice(0, 4).map((s) => ({ date: s.created, project: s.project, title: s.title, kind: s.parentId ? "Subtask" : "Work session", href: s.noteFile ? `../${s.project}/${s.noteFile}` : `../${s.project}/views/timeline.html?session=${encodeURIComponent(s.id)}` })),
    ...recentNotes.slice(0, 4).map((n) => ({ date: n.date, project: n.project, title: n.title, kind: "Handoff note", href: `../${n.project}/${n.file}` })),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, 6);

  const openProjects = projects
    .filter((p) => p.status !== "archived" && (p.counts.pending > 0 || p.counts.attentionThreads > 0 || p.counts.openClaims > 0))
    .sort((a, b) => b.counts.pending + b.counts.attentionThreads - (a.counts.pending + a.counts.attentionThreads))
    .slice(0, 6);

  const dailySummary = [
    `Daily overview - ${localDateKey(now)}`,
    `Active projects: ${totals.active}`,
    `Projects with no recent activity: ${totals.paused}`,
    `Archived projects: ${totals.archived}`,
    `Changed in the last 7 days: ${recentSessions.length} work session(s), ${recentNotes.length} handoff note(s), ${recentDecisions.length} decision(s)`,
    `Open items: ${totals.pending}`,
    `Active edits: ${totals.claimsOpen}`,
    `Needs attention: ${totals.attention}`,
    `Pick up: ${resumeTitle}${resumeProjectKey ? ` (${nameFor(gl, resumeProjectKey)})` : ""}`,
  ].join("\n");

  const welcome = `
<section id="welcomePanel" class="welcome-panel" hidden>
  <h2>Start here</h2>
  <p class="muted">This page works like a simple overview of all your project notebooks. Everything stays on this computer.</p>
  <ul class="plain-list">
    <li><strong>Pick up where you left off</strong> shows the next thing to continue.</li>
    <li><strong>Needs your attention</strong> lists unfinished topics from earlier work.</li>
    <li><strong>Projects</strong> opens the full notebook of any project.</li>
  </ul>
  <div class="actions">
    <a class="btn sm" href="#projects">See projects</a>
    <a class="btn sm" href="search.html">Search everything</a>
    <a class="btn sm" href="help.html">How to use this hub</a>
    <button type="button" class="btn sm" id="welcomeDismiss">Got it</button>
  </div>
</section>`;

  const hero = `
<section class="hero-summary" id="daily">
  <div class="hub-section-head" style="margin-top:0">
    <h2>What do you need to do?</h2>
    <div class="action-row">${nowStamp(now)}<button type="button" class="btn sm" data-copy="${esc(dailySummary)}">Copy summary</button><button type="button" class="btn sm" data-print>Print overview</button></div>
  </div>
  <div class="resume">
    <div class="r-label">Pick up where you left off</div>
    <div class="r-text">${resumeHref ? `<a href="${esc(resumeHref)}">${esc(resumeTitle)}</a>` : esc(resumeTitle)}</div>
    <div class="small muted">${resumeMeta}</div>
    <div class="action-row" style="margin-top:8px">
      ${resumeHref ? `<a class="btn sm primary" href="${esc(resumeHref)}">Open note</a>` : ""}
      ${resumeProjectKey ? `<a class="btn sm" href="../${encodeURIComponent(resumeProjectKey)}/views/index.html">Open project notebook</a>` : ""}
    </div>
  </div>
  <div class="kv-grid" style="margin-top:12px">
    <div class="kv"><div class="n">${recentSessions.length}</div><div class="l">work sessions (7 days)</div></div>
    <div class="kv"><div class="n">${recentNotes.length}</div><div class="l">handoff notes (7 days)</div></div>
    <div class="kv"><div class="n">${totals.pending}</div><div class="l">open items</div></div>
    <div class="kv"><div class="n">${totals.claimsOpen}</div><div class="l">active edits</div></div>
    <div class="kv"><div class="n">${totals.conflicts}</div><div class="l">edit conflicts</div></div>
  </div>
</section>`;

  const changedBlock = `
<div class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Changed in the last 7 days</h2><span class="small muted">${recentSessions.length} work session(s) · ${recentNotes.length} handoff note(s) · ${recentDecisions.length} decision(s)</span></div>
  ${
    changedItems.length
      ? `<ul class="plain-list">${changedItems
          .map(
            (item) =>
              `<li>${timeTag(item.date, now)} · <a href="../${encodeURIComponent(item.project)}/views/index.html">${esc(nameFor(gl, item.project))}</a> · ${badge(item.kind)} · <a href="${esc(item.href)}">${esc(item.title)}</a></li>`
          )
          .join("")}</ul>`
      : '<p class="muted">Nothing changed in the last 7 days.</p>'
  }
</div>`;

  const attentionHtml = attention.length
    ? attention
        .map((t, i) => {
          const catClass = ["retomar", "aguardando", "pergunta", "parado"].includes(t.category) ? `cat-${t.category === "aguardando" ? "aguardando" : t.category === "parado" ? "parado" : t.category}` : "cat-sem-retomada";
          return `<div class="attention-item">
            <span class="idx">${i + 1}</span>
            <div class="body">
              <div class="row">
                <a class="badge" href="?project=${encodeURIComponent(t.project)}">${esc(nameFor(gl, t.project))}</a>
                <span class="badge ${catClass}">${esc(categoryLabel(t.category))}</span>
                ${badge(`${t.ageDays} day${t.ageDays === 1 ? "" : "s"} old`)}
                ${t.sourceCount > 1 ? badge(`${t.sourceCount} mentions`, "accent") : ""}
              </div>
              <div class="thread-text">${esc(t.text)}</div>
              <div class="small muted">From: ${esc(t.sourceTitle)} · ${timeTag(t.createdAt, now)}${t.files && t.files.length ? ` · ${esc(t.files.slice(0, 3).join(", "))}` : ""}</div>
              <div class="briefing-actions">
                <button type="button" class="btn sm copy-btn" data-copy="${esc(attentionBriefing(gl, t))}">Copy summary</button>
                <a class="btn sm primary" href="${esc(t.href)}">Open topic</a>
                <a class="btn sm" href="../${encodeURIComponent(t.project)}/views/index.html">Open project</a>
              </div>
            </div>
          </div>`;
        })
        .join("")
    : '<p class="empty-state">Nothing needs your attention right now.</p>';

  const openItemsHtml = openProjects.length
    ? `<ul class="plain-list">${openProjects
        .map((p) => {
          const parts = [];
          if (p.counts.pending) parts.push(`${p.counts.pending} open item${p.counts.pending === 1 ? "" : "s"}`);
          if (p.counts.attentionThreads) parts.push(`${p.counts.attentionThreads} topic${p.counts.attentionThreads === 1 ? "" : "s"} to review`);
          if (p.counts.openClaims) parts.push(`${p.counts.openClaims} active edit${p.counts.openClaims === 1 ? "" : "s"}`);
          return `<li><a href="index.html?project=${encodeURIComponent(p.key)}">${esc(p.name || nameFor(gl, p.key))}</a> — ${esc(parts.join(" · "))} ${projectLink(gl, p.key)}</li>`;
        })
        .join("")}</ul>`
    : '<p class="muted">No open items across your projects.</p>';

  const pendingHtml = pendingTop.length
    ? `<ul class="plain-list">${pendingTop
        .map(
          (p) =>
            `<li><a class="badge" href="index.html?project=${encodeURIComponent(p.project)}">${esc(p.projectName || nameFor(gl, p.project))}</a> ${esc(p.text)} ${timeTag(p.date, now)} · <a href="${esc(p.link)}">open note</a></li>`
        )
        .join("")}</ul>`
    : '<p class="muted">No open items recorded.</p>';

  const kpis = `
<div class="hub-section-head"><h2>At a glance</h2><span class="small muted">Summary counts are secondary details</span></div>
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.active}</div><div class="l">active projects</div><div class="small muted">${totals.paused} with no recent activity · ${totals.archived} archived</div></div>
  <div class="card metric"><div class="n">${totals.attention}</div><div class="l">needs your attention</div><div class="small muted">open topics to review</div></div>
  <div class="card metric"><div class="n">${totals.pending}</div><div class="l">open items</div><div class="small muted">across all projects</div></div>
  <div class="card metric"><div class="n">${totals.claimsOpen}</div><div class="l">active edits</div><div class="small muted">${totals.conflicts} conflict(s)</div></div>
  <div class="card metric"><div class="n">${totals.manualNotes + totals.retroNotes}</div><div class="l">handoff notes</div><div class="small muted">${totals.sessions} work session(s)</div></div>
  <div class="card metric"><div class="n">${totals.archived}</div><div class="l">archived projects</div><div class="small muted">files kept for reference</div></div>
</div>`;

  const statusOptions = [
    ["", "All projects"],
    ["active", "Active"],
    ["paused", "No recent activity"],
    ["archived", "Archived"],
  ];
  const projectOptions = projectFilterOptions(gl, projects);
  const allThemes = [...new Set(projects.flatMap((p) => (p.themesTop || []).map((t) => t.name)))].sort();

  const projectCards = projects
    .map((p) => {
      const themes = (p.themesTop || []).map((t) => t.name);
      const last = p.lastHandoff;
      const label = p.name || nameFor(gl, p.key);
      const tags = [...themes, ...(p.workspaces || []), p.key, label].map((x) => String(x).toLowerCase());
      const searchText = [p.key, label, ...(p.workspaces || []), ...themes, last ? last.title : ""].join(" ").toLowerCase();
      const hasBook = p.hasNotebook !== false;
      const baseHref = `../${encodeURIComponent(p.key)}/views`;
      return `<article class="card project-card" data-key="${esc(p.key)}" data-status="${esc(p.status)}" data-tags="${esc(tags.join("|"))}" data-search="${esc(searchText)}">
        <div class="card-head">
          <h3>${hasBook ? `<a href="${baseHref}/index.html">${esc(label)}</a>` : esc(label)}</h3>
          ${statusBadge(p.status, p, now)}
          ${p.rootsAvailable === false ? `${badge("Folder not found", "level-info")}${helpTip("The project folder was not found on this computer, so automatic updates are skipped.")}` : ""}
          ${hasBook ? "" : `${badge("Notebook not ready", "level-info")}${helpTip("Project pages have not been generated yet. Update project pages to create them.")}`}
        </div>
        ${
          last
            ? `<div class="last-handoff"><div class="small muted">Last work · ${timeTag(last.date, now)}</div><div class="lh-title"><a href="${esc(last.href)}">${esc(last.title)}</a></div><div class="small muted">${kindBadge(last.kind)}</div></div>`
            : `<div class="small muted">No work recorded yet.</div>`
        }
        <div class="small">${p.counts.sessions} work session${p.counts.sessions === 1 ? "" : "s"} · ${p.counts.notes} handoff note${p.counts.notes === 1 ? "" : "s"}${p.counts.pending ? ` · <strong>${p.counts.pending} open item${p.counts.pending === 1 ? "" : "s"}</strong>` : ""}${p.counts.openClaims ? ` · ${p.counts.openClaims} active edit${p.counts.openClaims === 1 ? "" : "s"}` : ""}</div>
        ${themeChips(themes)}
        ${
          hasBook
            ? `<div class="actions">
          <a class="btn sm primary" href="${baseHref}/index.html">Open notebook</a>
          <a class="btn sm" href="${baseHref}/timeline.html">History</a>
          <a class="btn sm" href="${baseHref}/threads.html">Open topics</a>
          <a class="btn sm" href="${baseHref}/digest.html">Summary</a>
        </div>`
            : `<p class="small muted">Notebook pages not generated yet. Use "Update project pages" to prepare them.</p>`
        }
      </article>`;
    })
    .join("\n");

  const handoffHtml = handoffs.length
    ? `<div class="table-wrap"><table>
      <thead><tr><th>When</th><th>Project</th><th>Type</th><th>Handoff note</th><th>Status</th></tr></thead>
      <tbody>${handoffs
        .map(
          (h) => `<tr>
        <td style="white-space:nowrap">${timeTag(h.date, now)}</td>
        <td><a class="badge" href="index.html?project=${encodeURIComponent(h.project)}">${esc(h.projectName)}</a></td>
        <td>${kindBadge(h.kind)}</td>
        <td><a href="${esc(h.href)}">${esc(h.title)}</a>${h.summary ? `<div class="table-sub">${esc(h.summary)}</div>` : ""}</td>
        <td>${taskStatusBadge(h.status) || '<span class="muted small">—</span>'}</td>
      </tr>`
        )
        .join("")}</tbody></table></div>`
    : '<p class="empty-state">No handoff notes yet. Notes will appear here after you save work.</p>';

  const body = `
${welcome}
${hero}
${changedBlock}

<div class="two-col">
  <section>
    <div class="hub-section-head"><h2>Needs your attention ${helpTip("Open topics are unfinished items from earlier work.")}</h2><span class="small muted">Grouped open topics, most urgent first</span></div>
    ${attentionHtml}
  </section>
  <aside>
    <div class="hub-section-head"><h2>Projects with open items</h2></div>
    <div class="section-card">${openItemsHtml}</div>
    <div class="hub-section-head"><h2>Recent open items</h2></div>
    <div class="section-card">${pendingHtml}</div>
  </aside>
</div>

<div class="hub-section-head" id="projects"><h2>Projects</h2><span class="small muted">Show only the projects you need</span></div>
<form class="toolbar hub-toolbar" id="projectToolbar" action="search.html" method="get">
  <div class="field grow">
    <label for="hubQ">Find a project or press Enter to search everything</label>
    <input type="search" id="hubQ" name="q" placeholder="Search projects...">
  </div>
  <div class="field">
    <label for="statusFilter">Status</label>
    <select id="statusFilter">${statusOptions.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="projectFilter">Project</label>
    <select id="projectFilter"><option value="">All projects</option>${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="tagFilter">Topic ${helpTip("Topics are short labels such as billing, login, or database.")}</label>
    <input type="text" id="tagFilter" list="themeList" placeholder="Example: billing">
    <datalist id="themeList">${allThemes.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist>
  </div>
  <button type="button" class="btn" id="clearFilters">Clear filters</button>
  <span class="result-count" id="projectCount">${projects.length} project(s)</span>
</form>
<div class="filter-chips" id="projectFilterChips" aria-label="Active filters"></div>
<div class="hub-grid" id="projectGrid">${projectCards || '<p class="empty-state">No projects found yet. Save a handoff note to create your first project notebook.</p>'}</div>

${kpis}

<h2>Latest handoff notes</h2>
${handoffHtml}

<h2>Keep things up to date</h2>
<div class="view-grid">
  <div class="card view-card recommend-card">
    <h3>Update project pages</h3>
    <p>Refresh project pages that changed and rebuild this overview. This is safe to run at any time.</p>
    <div class="action-row"><button type="button" class="btn primary" data-action="update">Update project pages</button><a class="btn sm" href="health.html">Check health</a></div>
    ${serverNote()}
  </div>
  <div class="card view-card"><h3>Archive old projects</h3><p>Hide projects you are not using from the main list. Nothing is deleted.</p><a class="btn sm" href="archive.html">Open Archive</a></div>
  <div class="card view-card"><h3>Need help?</h3><p>Read the short guide, glossary, and common questions.</p><a class="btn sm" href="help.html">How to use this hub</a></div>
</div>
<details class="tech-details"><summary>Technical details</summary><div><p class="small muted">Commands for advanced users:</p><pre>node hub.mjs update\nnode hub.mjs build --force\nnode hub.mjs serve</pre><p class="small muted">Data is stored locally in <span class="mono">global-ledger.json</span> and <span class="mono">hub-config.json</span>.</p></div></details>`;

  const script = `
(function () {
  const statusSel = document.getElementById("statusFilter");
  const projectSel = document.getElementById("projectFilter");
  const tagInput = document.getElementById("tagFilter");
  const qInput = document.getElementById("hubQ");
  const count = document.getElementById("projectCount");
  const chips = document.getElementById("projectFilterChips");
  const cards = Array.from(document.querySelectorAll(".project-card"));
  function apply(updateUrl) {
    const status = statusSel.value;
    const project = projectSel.value;
    const tag = tagInput.value.trim().toLowerCase();
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("status", status); setParam("project", project); setParam("tag", tag); setParam("q", q); }
    let visible = 0;
    for (const card of cards) {
      const tags = (card.dataset.tags || "").split("|");
      const okStatus = !status || card.dataset.status === status;
      const okProject = !project || card.dataset.key === project;
      const okTag = !tag || tags.some((t) => t.includes(tag));
      const okQ = !q || (card.dataset.search || "").includes(q);
      const show = okStatus && okProject && okTag && okQ;
      card.hidden = !show;
      if (show) visible++;
    }
    if (count) count.textContent = visible + " of " + cards.length + " project(s)";
    renderFilterChips(chips, [
      { label: "Status", value: status, text: statusSel.options[statusSel.selectedIndex].text, clear: () => { statusSel.value = ""; apply(true); } },
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Topic", value: tag, text: tag, clear: () => { tagInput.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
    ]);
  }
  statusSel.value = qs("status");
  projectSel.value = qs("project");
  tagInput.value = qs("tag");
  qInput.value = qs("q");
  statusSel.addEventListener("change", () => apply(true));
  projectSel.addEventListener("change", () => apply(true));
  tagInput.addEventListener("input", debounce(() => apply(true), 150));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("clearFilters").addEventListener("click", () => {
    statusSel.value = ""; projectSel.value = ""; tagInput.value = ""; qInput.value = "";
    apply(true);
  });
  document.getElementById("projectToolbar").addEventListener("submit", (ev) => {
    const q = qInput.value.trim();
    if (!q) { ev.preventDefault(); }
  });
  apply(false);
  if (location.search.includes("project=") && qs("project")) {
    const card = document.querySelector('.project-card[data-key="' + CSS.escape(qs("project")) + '"]');
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }
})();`;

  return hubPage({
    page: "index.html",
    title: "Home",
    subtitle: "What to do next, what changed, and where each project stands",
    body,
    script,
    now,
  });
}

function collectEvents(gl) {
  const events = [];
  for (const s of gl.sessions || []) {
    events.push({
      type: "session",
      kind: s.parentId ? "subagent" : "session",
      project: s.project,
      projectName: s.projectName || nameFor(gl, s.project),
      date: s.created,
      title: s.title,
      status: s.status,
      summary: s.summary || s.goal,
      href: s.noteFile ? `../${s.project}/${s.noteFile}` : `../${s.project}/views/timeline.html?session=${encodeURIComponent(s.id)}`,
      themes: s.themes || [],
      files: s.files || [],
      id: `${s.project}:${s.id}`,
    });
  }
  for (const n of gl.manualNotes || []) {
    events.push({
      type: "manual",
      kind: "manual",
      project: n.project,
      projectName: n.projectName || nameFor(gl, n.project),
      date: n.date,
      title: n.title,
      status: n.status,
      summary: n.goal || n.summary,
      href: `../${n.project}/${n.file}`,
      themes: [],
      files: n.files || [],
      id: `${n.project}:manual:${n.file}`,
    });
  }
  events.sort((a, b) => b.date - a.date || a.title.localeCompare(b.title));
  return events;
}

function renderTimelinePage(gl, { now = gl.now || Date.now() } = {}) {
  const events = collectEvents(gl);
  const projects = gl.projects || [];
  const projectOptions = projectFilterOptions(gl, projects);
  const projectName = (key) => nameFor(gl, key);
  const weekCounts = new Map();
  const projectTotals = new Map();
  for (const e of events) {
    const week = localIsoWeek(e.date);
    if (!weekCounts.has(week)) weekCounts.set(week, { total: 0, projects: new Map() });
    const w = weekCounts.get(week);
    w.total++;
    w.projects.set(e.project, (w.projects.get(e.project) || 0) + 1);
    projectTotals.set(e.project, (projectTotals.get(e.project) || 0) + 1);
  }
  const weeksAsc = [...weekCounts.keys()].sort();
  const chartWeeks = weeksAsc.slice(-26);
  const topProjects = [...projectTotals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([k]) => k);
  const hasOthers = [...projectTotals.keys()].some((k) => !topProjects.includes(k));
  const series = topProjects.map((k, i) => ({ key: k, label: projectName(k), color: PALETTE[i % PALETTE.length] }));
  if (hasOthers) series.push({ key: "__others", label: "Others", color: "#64748b" });
  const chartRows = chartWeeks.map((week) => {
    const w = weekCounts.get(week);
    const values = {};
    let others = 0;
    for (const [k, n] of w.projects) {
      if (topProjects.includes(k)) values[k] = n;
      else others += n;
    }
    if (hasOthers) values.__others = others;
    return {
      key: week,
      label: week.slice(5),
      values,
      href: `timeline.html?week=${encodeURIComponent(week)}`,
      title: `${week}: ${w.total} update(s) - click to show this week`,
    };
  });
  const chartHtml = chartRows.length
    ? stackedBars({ rows: chartRows, series, width: 1000, height: 230, ariaLabel: "Work by week and project", legend: true })
    : '<p class="empty-state">No history to show yet. Work sessions and handoff notes will appear here.</p>';
  const weeksDesc = [...weekCounts.keys()].sort().reverse();
  const cardHtml = events
    .map((e) => {
      const cls = e.type === "manual" ? "manual" : e.kind === "subagent" ? "child" : "session-root";
      const kindText = e.kind === "manual" ? "Handoff note" : e.kind === "subagent" ? "Subtask" : "Work session";
      const searchText = [e.project, e.projectName, e.title, e.summary, kindText, ...(e.themes || []), ...(e.files || [])].join(" ").toLowerCase();
      const chips = [...(e.themes || []).slice(0, 4).map((t) => `<span class="chip">${esc(t)}</span>`), ...(e.files || []).slice(0, 3).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`)].join("");
      return `<article class="event-card ${cls}" data-project="${esc(e.project)}" data-week="${esc(localIsoWeek(e.date))}" data-date="${e.date}" data-kind="${esc(e.kind)}" data-search="${esc(searchText)}">
        <div class="meta">
          <span class="when small muted">${timeTag(e.date, now)}</span>
          ${badge(kindText, e.kind === "manual" ? "kind-manual" : e.kind === "subagent" ? "neutral" : "kind-retro")}
          <a class="badge" href="../${encodeURIComponent(e.project)}/views/index.html">${esc(e.projectName)}</a>
          ${taskStatusBadge(e.status)}
          <h3><a href="${esc(e.href)}">${esc(e.title)}</a></h3>
        </div>
        ${e.summary ? `<p class="excerpt">${esc(e.summary)}</p>` : ""}
        ${chips ? `<div class="chips">${chips}</div>` : ""}
      </article>`;
    })
    .join("\n");

  const body = `
<div class="chart-panel">
  <h2>Work by week and project</h2>
  <p class="hint">Each bar is one week. Click a bar to show only that week below. ${events.length} update(s) in total.</p>
  ${chartHtml}
</div>

<form class="toolbar hub-toolbar" id="timelineToolbar" action="timeline.html" method="get">
  <div class="field">
    <label for="tlProject">Project</label>
    <select id="tlProject"><option value="">All projects</option>${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="tlWeek">Week</label>
    <select id="tlWeek"><option value="">Any week</option>${weeksDesc.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="tlPeriod">Time range</label>
    <select id="tlPeriod">
      <option value="">Any time</option>
      <option value="7">Last 7 days</option>
      <option value="30">Last 30 days</option>
      <option value="90">Last 90 days</option>
      <option value="365">Last 365 days</option>
    </select>
  </div>
  <div class="field">
    <label for="tlQ">Text search</label>
    <input type="search" id="tlQ" placeholder="Title, summary, topic, file">
  </div>
  <button type="button" class="btn" id="tlClear">Clear filters</button>
  <span class="result-count" id="tlCount">${events.length} update(s)</span>
</form>
<div class="filter-chips" id="tlChips" aria-label="Active filters"></div>

<div id="tlList" data-now="${now}">
  ${cardHtml || '<p class="empty-state">No updates recorded yet.</p>'}
</div>
<div class="load-more"><button type="button" class="btn" id="tlMore" hidden>Show more</button></div>`;

  const script = `
(function () {
  const list = document.getElementById("tlList");
  const cards = Array.from(list.querySelectorAll(".event-card"));
  const projectSel = document.getElementById("tlProject");
  const weekSel = document.getElementById("tlWeek");
  const periodSel = document.getElementById("tlPeriod");
  const qInput = document.getElementById("tlQ");
  const count = document.getElementById("tlCount");
  const more = document.getElementById("tlMore");
  const chips = document.getElementById("tlChips");
  const NOW = Number(list.dataset.now) || Date.now();
  const PAGE = 40;
  let shown = PAGE;
  function apply(updateUrl, keepPage) {
    const project = projectSel.value;
    const week = weekSel.value;
    const period = periodSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("project", project); setParam("week", week); setParam("period", period); setParam("q", q); }
    if (!keepPage) shown = PAGE;
    const cutoff = period ? NOW - Number(period) * 86400000 : null;
    const matched = cards.filter((c) => {
      if (project && c.dataset.project !== project) return false;
      if (week && c.dataset.week !== week) return false;
      if (cutoff != null && Number(c.dataset.date) < cutoff) return false;
      if (q && !(c.dataset.search || "").includes(q)) return false;
      return true;
    });
    const set = new Set(matched.slice(0, shown));
    for (const c of cards) c.hidden = !set.has(c);
    count.textContent = matched.length + " update(s)" + (matched.length > shown ? " (showing " + shown + ")" : "");
    more.hidden = matched.length <= shown;
    renderFilterChips(chips, [
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Week", value: week, text: week, clear: () => { weekSel.value = ""; apply(true); } },
      { label: "Time range", value: period, text: periodSel.options[periodSel.selectedIndex].text, clear: () => { periodSel.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
    ]);
  }
  projectSel.value = qs("project");
  weekSel.value = qs("week");
  periodSel.value = qs("period");
  qInput.value = qs("q");
  projectSel.addEventListener("change", () => apply(true));
  weekSel.addEventListener("change", () => apply(true));
  periodSel.addEventListener("change", () => apply(true));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("tlClear").addEventListener("click", () => {
    projectSel.value = ""; weekSel.value = ""; periodSel.value = ""; qInput.value = "";
    apply(true);
  });
  more.addEventListener("click", () => { shown += PAGE; apply(false, true); });
  apply(false, true);
})();`;

  return hubPage({
    page: "timeline.html",
    title: "History",
    subtitle: "What changed across all projects, newest first",
    body,
    script,
    now,
  });
}

function searchItemHtml(gl, item, now) {
  const kindClass = item.kind === "Work session" ? "kind-retro" : item.kind === "Handoff note" ? "kind-manual" : item.kind === "Decision" ? "accent" : "neutral";
  const projectName = item.projectName || nameFor(gl, item.project);
  return `<article class="result-item">
    <div class="meta">
      <span class="when small muted">${timeTag(item.date, now)}</span>
      ${badge(item.kind, kindClass)}
      <a class="badge" href="index.html?project=${encodeURIComponent(item.project)}">${esc(projectName)}</a>
      ${item.kind === "Work session" ? taskStatusBadge(item.status) : ""}
      <h3><a href="${esc(item.href)}">${esc(item.title)}</a></h3>
    </div>
    ${item.sub ? `<p>${esc(item.sub)}</p>` : ""}
  </article>`;
}

function renderSearchPage(gl, { now = gl.now || Date.now() } = {}) {
  const index = buildSearchIndex(gl);
  const kinds = ["Work session", "Handoff note", "Decision", "Open topic"];
  const projectOptions = projectFilterOptions(gl, gl.projects || []);
  const initial = index.slice(0, 20).map((item) => searchItemHtml(gl, item, now)).join("");
  const body = `
<form class="toolbar hub-toolbar" id="searchToolbar" action="search.html" method="get">
  <div class="field grow">
    <label for="searchQ">Search all projects</label>
    <input type="search" id="searchQ" name="q" placeholder="Try: invoice, login error, phinx..." autocomplete="off">
  </div>
  <div class="field">
    <label for="searchKind">Type</label>
    <select id="searchKind" name="kind">
      <option value="">All results</option>
      ${kinds.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}
    </select>
  </div>
  <div class="field">
    <label for="searchProject">Project</label>
    <select id="searchProject" name="project">
      <option value="">All projects</option>
      ${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}
    </select>
  </div>
  <button type="submit" class="btn primary">Search</button>
  <button type="button" class="btn" id="searchClear">Clear filters</button>
  <span class="result-count" id="searchCount">${index.length} item(s) available</span>
</form>
<div class="filter-chips" id="searchChips" aria-label="Active filters"></div>
<p class="small muted">Search covers work sessions, handoff notes, decisions, and open topics from every project. Press Enter to search or change filters to refine.</p>
<div id="searchResults">${initial || '<p class="empty-state">Nothing to search yet. Save a handoff note or work session first.</p>'}</div>
<div class="load-more"><button type="button" class="btn" id="searchMore" hidden>Show more</button></div>
<script id="search-index" type="application/json">${safeJson(index)}</script>`;

  const script = `
(function () {
  const items = JSON.parse(document.getElementById("search-index").textContent || "[]");
  const qInput = document.getElementById("searchQ");
  const kindSel = document.getElementById("searchKind");
  const projectSel = document.getElementById("searchProject");
  const results = document.getElementById("searchResults");
  const count = document.getElementById("searchCount");
  const chips = document.getElementById("searchChips");
  const more = document.getElementById("searchMore");
  const PAGE = 50;
  let matches = items;
  let shown = PAGE;
  function render() {
    const slice = matches.slice(0, shown);
    if (!slice.length) {
      results.innerHTML = '<p class="empty-state">Nothing matched those filters. Try a simpler word or clear the filters.</p>';
    } else {
      results.innerHTML = slice.map((item) => {
        const kindClass = item.kind === "Work session" ? "kind-retro" : item.kind === "Handoff note" ? "kind-manual" : item.kind === "Decision" ? "accent" : "neutral";
        return '<article class="result-item"><div class="meta">' +
          '<span class="when small muted" title="' + escHtml(fmtDate(item.date)) + '">' + escHtml(timeAgo(item.date)) + '</span>' +
          '<span class="badge ' + kindClass + '">' + escHtml(item.kind) + '</span>' +
          '<a class="badge" href="index.html?project=' + encodeURIComponent(item.project) + '">' + escHtml(item.projectName || item.project) + '</a>' +
          '<h3><a href="' + escHtml(item.href) + '">' + escHtml(item.title) + '</a></h3></div>' +
          (item.sub ? '<p>' + escHtml(item.sub) + '</p>' : '') + '</article>';
      }).join("");
    }
    count.textContent = matches.length + " result(s) of " + items.length + (matches.length > shown ? " (showing " + shown + ")" : "");
    more.hidden = matches.length <= shown;
  }
  function run(updateUrl) {
    const q = qInput.value.trim();
    const kind = kindSel.value;
    const project = projectSel.value;
    if (updateUrl) { setParam("q", q); setParam("kind", kind); setParam("project", project); }
    const terms = norm(q).split(/\\s+/).filter(Boolean);
    matches = items.filter((item) => {
      if (kind && item.kind !== kind) return false;
      if (project && item.project !== project) return false;
      for (const t of terms) {
        if (!(item.hay || "").includes(t) && !norm(item.title).includes(t)) return false;
      }
      return true;
    });
    if (terms.length) {
      matches.sort((a, b) => {
        const at = norm(a.title).includes(terms[0]) ? 1 : 0;
        const bt = norm(b.title).includes(terms[0]) ? 1 : 0;
        return bt - at || b.date - a.date;
      });
    }
    shown = PAGE;
    render();
    renderFilterChips(chips, [
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; run(true); } },
      { label: "Type", value: kind, text: kind, clear: () => { kindSel.value = ""; run(true); } },
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; run(true); } },
    ]);
  }
  qInput.value = qs("q");
  kindSel.value = qs("kind");
  projectSel.value = qs("project");
  qInput.addEventListener("input", debounce(() => run(true), 120));
  kindSel.addEventListener("change", () => run(true));
  projectSel.addEventListener("change", () => run(true));
  document.getElementById("searchClear").addEventListener("click", () => {
    qInput.value = ""; kindSel.value = ""; projectSel.value = "";
    run(true);
  });
  more.addEventListener("click", () => { shown += PAGE; render(); });
  document.getElementById("searchToolbar").addEventListener("submit", (ev) => { ev.preventDefault(); run(true); });
  run(false);
})();`;

  return hubPage({
    page: "search.html",
    title: "Search",
    subtitle: "Find work sessions, handoff notes, decisions, and open topics across every project",
    body,
    script,
    now,
  });
}

export { renderIndexPage, renderSearchPage, renderTimelinePage };
