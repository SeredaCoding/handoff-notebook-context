// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 13:31 | Tipo: criacao | Motivo: Home editorial e interativa do hub (v1.3.0) | Antes: renderIndexPage em pages-core | Depois: hero de decisao unica, triagem de atencao, grupos de projetos, fichas com Quick Peek, pin/rename e sparkline

// Plain-English Home: one clear next step, attention triage, projects and latest notes.

import { DAY_MS, badge, categoryLabel, esc, helpTip, hubPage, humanStatus, kindBadge, localDateKey, nameFor, nowStamp, peekData, projectPageHref, serverNote, sparkline, statusBadge, taskStatusBadge, themeChips, timeTag } from "./base.mjs";

function recentHandoffs(gl, limit = 10) {
  const items = [];
  for (const note of gl.manualNotes || []) {
    items.push({ kind: "manual", project: note.project, projectName: note.projectName || nameFor(gl, note.project), date: note.date, title: note.title, status: note.status, summary: note.goal || note.summary, href: `../${note.project}/${note.file}` });
  }
  for (const s of gl.sessions || []) {
    if (!s.noteFile) continue;
    items.push({ kind: "retro", project: s.project, projectName: s.projectName || nameFor(gl, s.project), date: s.created, title: s.title, status: s.status, summary: s.summary || s.goal, href: `../${s.project}/${s.noteFile}` });
  }
  items.sort((a, b) => b.date - a.date);
  return items.slice(0, limit);
}

function attentionBriefing(gl, t) {
  return [`Project: ${nameFor(gl, t.project)}`, `Topic: ${t.text}`, `Status: ${categoryLabel(t.category)}`, `Added: ${t.ageDays} day(s) ago`, `From: ${t.sourceTitle}`, `Link: ${projectPageHref(t.project, "topics")}`].join("\n");
}

function attentionPeek(gl, t, now) {
  return peekData({
    title: t.text,
    subtitle: `${nameFor(gl, t.project)} · ${categoryLabel(t.category)} · ${t.ageDays} day(s) old`,
    meta: `From: ${t.sourceTitle}`,
    bodyHtml: `<div class="peek-section"><h4>Why this matters</h4><p>${esc(t.text)}</p></div><div class="peek-section"><h4>Source</h4><p class="small">${esc(t.sourceTitle)} · ${timeTag(t.createdAt, now)}</p>${t.files && t.files.length ? `<div class="chips">${t.files.slice(0, 5).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`).join("")}</div>` : ""}</div><div class="action-row" style="margin-top:12px"><a class="btn primary" href="${projectPageHref(t.project, "topics")}">Open project</a><button type="button" class="btn" data-copy="${esc(attentionBriefing(gl, t))}">Copy summary</button></div>`,
  });
}

function renderAttentionColumn(gl, threads, title, hint, now) {
  const items = threads.length
    ? threads
        .map((t) => {
          const catClass = ["retomar", "aguardando", "pergunta", "parado"].includes(t.category) ? `cat-${t.category}` : "cat-sem-retomada";
          const peek = attentionPeek(gl, t, now);
          return `<div class="attention-item">
            <div class="body">
              <div class="row">
                <a class="badge" href="${projectPageHref(t.project)}">${esc(nameFor(gl, t.project))}</a>
                <span class="badge ${catClass}">${esc(categoryLabel(t.category))}</span>
                ${badge(`${t.ageDays} day${t.ageDays === 1 ? "" : "s"} old`)}
              </div>
              <div class="thread-text peek-trigger" data-peek="${peek}" title="Click for a quick look">${esc(t.text)}</div>
              <div class="small muted">From: ${esc(t.sourceTitle)} · ${timeTag(t.createdAt, now)}</div>
              <div class="briefing-actions">
                <button type="button" class="btn sm" data-action="topic-snooze" data-gid="${esc(t.gid)}" title="Hide for 7 days">Snooze 7d</button>
                <button type="button" class="btn sm" data-action="topic-done" data-gid="${esc(t.gid)}" title="Mark as handled">Done</button>
                <button type="button" class="btn sm copy-btn" data-copy="${esc(attentionBriefing(gl, t))}">Copy summary</button>
                <a class="btn sm primary" href="${projectPageHref(t.project, "topics")}">Open project</a>
              </div>
            </div>
          </div>`;
        })
        .join("")
    : '<p class="muted">Nothing here right now.</p>';
  return `<div class="triage-col">
    <h3>${esc(title)} ${helpTip(hint)}</h3>
    <div class="triage-count">${threads.length} topic${threads.length === 1 ? "" : "s"}</div>
    ${items}
  </div>`;
}

function renderIndexPage(gl, { now = gl.now || Date.now() } = {}) {
  const totals = gl.totals;
  const since7 = now - 7 * DAY_MS;
  const recentSessions = gl.sessions.filter((s) => s.created >= since7);
  const recentNotes = gl.manualNotes.filter((n) => n.date >= since7);
  const recentDecisions = gl.decisions.filter((d) => d.date >= since7);
  const projects = gl.projects || [];
  const attention = gl.attention || [];
  const handled = gl.handledTopics || [];
  const pendingTop = (gl.pending || []).slice(0, 6);
  const handoffs = recentHandoffs(gl, 10);
  const resumeThread = attention.find((t) => t.category !== "sem-retomada") || attention[0] || null;
  const latestProject = projects.find((p) => p.lastHandoff) || null;
  const resumeTitle = resumeThread ? resumeThread.text : latestProject && latestProject.lastHandoff ? latestProject.lastHandoff.title : "No work has been recorded yet.";
  const resumeProjectKey = resumeThread ? resumeThread.project : latestProject ? latestProject.key : "";
  const resumeHref = resumeThread ? projectPageHref(resumeThread.project, "topics") : latestProject && latestProject.lastHandoff ? latestProject.lastHandoff.href : "";
  const resumeMeta = resumeThread
    ? `${nameFor(gl, resumeThread.project)} · ${categoryLabel(resumeThread.category)} · ${timeTag(resumeThread.createdAt, now)}`
    : latestProject && latestProject.lastHandoff
    ? `${nameFor(gl, latestProject.key)} · ${timeTag(latestProject.lastHandoff.date, now)}`
    : "";

  const changedItems = [
    ...recentSessions.slice(0, 4).map((s) => ({ date: s.created, project: s.project, title: s.title, kind: s.parentId ? "Subtask" : "Work session", href: s.noteFile ? `../${s.project}/${s.noteFile}` : projectPageHref(s.project) })),
    ...recentNotes.slice(0, 4).map((n) => ({ date: n.date, project: n.project, title: n.title, kind: "Handoff note", href: `../${n.project}/${n.file}` })),
  ].sort((a, b) => b.date - a.date).slice(0, 6);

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
    `Needs attention: ${attention.length}`,
    `Pick up: ${resumeTitle}${resumeProjectKey ? ` (${nameFor(gl, resumeProjectKey)})` : ""}`,
  ].join("\n");

  const welcome = `
<section id="welcomePanel" class="welcome-panel" hidden>
  <h2>Start here</h2>
  <p class="muted">This page works like a simple overview of all your project notebooks. Everything stays on this computer.</p>
  <ul class="plain-list">
    <li><strong>Pick up where you left off</strong> shows the next thing to continue.</li>
    <li><strong>Needs your attention</strong> lists unfinished topics grouped by status.</li>
    <li><strong>Projects</strong> opens a plain-English project page with history and open items.</li>
  </ul>
  <div class="actions">
    <a class="btn sm" href="#projects">See projects</a>
    <a class="btn sm" href="search.html">Search everything</a>
    <a class="btn sm" href="help.html">How to use this hub</a>
    <button type="button" class="btn sm" id="welcomeDismiss">Got it</button>
  </div>
</section>`;

  const hero = `
<div class="hub-section-head" style="margin-top:0">
  <h2 class="hero-question" style="margin:0">What should I pick up next?</h2>
  <div class="action-row">${nowStamp(now)}<button type="button" class="btn sm" data-copy="${esc(dailySummary)}">Copy summary</button><button type="button" class="btn sm" data-print>Print overview</button></div>
</div>
<section class="hero-lead-card" id="daily" data-peek="${peekData({
    title: resumeTitle,
    subtitle: resumeProjectKey ? nameFor(gl, resumeProjectKey) : "Handoff hub",
    meta: `Updated ${timeTag(now, now)}`,
    bodyHtml: `<div class="peek-section"><h4>Next step</h4><p>${esc(resumeTitle)}</p></div><div class="peek-section"><h4>Open now</h4><p class="small">${totals.pending} open item(s) · ${totals.claimsOpen} active edit(s) · ${attention.length} topic(s) need attention</p></div><div class="action-row" style="margin-top:12px"><a class="btn primary" href="${esc(resumeHref || "index.html#projects")}">Open</a><a class="btn" href="index.html#projects">See all projects</a></div>`,
  })}>
  <div class="lead-kicker">Pick up where you left off</div>
  <h3 class="lead-title">${resumeHref ? `<a href="${esc(resumeHref)}">${esc(resumeTitle)}</a>` : esc(resumeTitle)}</h3>
  <div class="lead-meta">${resumeMeta}</div>
  <div class="action-row">
    ${resumeHref ? `<a class="btn primary" href="${esc(resumeHref)}">Open this</a>` : ""}
    ${resumeProjectKey ? `<a class="btn" href="${projectPageHref(resumeProjectKey)}">Open project page</a>` : ""}
    <span class="small muted">${recentSessions.length} work session(s) · ${recentNotes.length} handoff note(s) in the last 7 days</span>
  </div>
</section>`;

  const changedBlock = `
<div class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Changed in the last 7 days</h2><span class="small muted">${recentSessions.length} work session(s) · ${recentNotes.length} handoff note(s) · ${recentDecisions.length} decision(s)</span></div>
  ${
    changedItems.length
      ? `<ul class="plain-list">${changedItems
          .map((item) => `<li>${timeTag(item.date, now)} · <a href="${projectPageHref(item.project)}">${esc(nameFor(gl, item.project))}</a> · ${badge(item.kind)} · <a href="${esc(item.href)}">${esc(item.title)}</a></li>`)
          .join("")}</ul>`
      : '<p class="muted">Nothing changed in the last 7 days.</p>'
  }
</div>`;

  const ready = attention.filter((t) => t.category === "retomar");
  const waiting = attention.filter((t) => t.category === "parado" || t.category === "aguardando");
  const noFollow = attention.filter((t) => t.category === "sem-retomada" || !["retomar", "parado", "aguardando"].includes(t.category));
  const triage = `
<section>
  <div class="hub-section-head"><h2>Needs your attention ${helpTip("Open topics are unfinished items from earlier work, grouped by what they need.")}</h2><span class="small muted">Snooze, mark done, or open the project page</span></div>
  <div class="triage-grid">
    ${renderAttentionColumn(gl, ready, "Ready to pick up", "Work that looks ready to continue.", now)}
    ${renderAttentionColumn(gl, waiting, "Waiting", "Work that is paused or blocked.", now)}
    ${renderAttentionColumn(gl, noFollow, "No follow-up yet", "Unfinished notes with no clear next step.", now)}
  </div>
  ${
    handled.length
      ? `<details class="tech-details"><summary>Handled recently (${handled.length})</summary><div><ul class="plain-list">${handled
          .map((t) => `<li>${esc(nameFor(gl, t.project))} · ${esc(t.text)} · ${t.topicState?.done ? badge("Done", "level-ok") : badge("Snoozed", "neutral")} <button type="button" class="btn sm" data-action="topic-restore" data-gid="${esc(t.gid)}">Restore</button></li>`)
          .join("")}</ul></div></details>`
      : ""
  }
</section>`;

  const openItemsHtml = openProjects.length
    ? `<ul class="plain-list">${openProjects
        .map((p) => {
          const parts = [];
          if (p.counts.pending) parts.push(`${p.counts.pending} open item${p.counts.pending === 1 ? "" : "s"}`);
          if (p.counts.attentionThreads) parts.push(`${p.counts.attentionThreads} topic${p.counts.attentionThreads === 1 ? "" : "s"} to review`);
          if (p.counts.openClaims) parts.push(`${p.counts.openClaims} active edit${p.counts.openClaims === 1 ? "" : "s"}`);
          return `<li><a href="${projectPageHref(p.key)}">${esc(p.name || nameFor(gl, p.key))}</a> — ${esc(parts.join(" · "))}</li>`;
        })
        .join("")}</ul>`
    : '<p class="muted">No open items across your projects.</p>';

  const pendingHtml = pendingTop.length
    ? `<ul class="plain-list">${pendingTop
        .map((p) => `<li><a class="badge" href="${projectPageHref(p.project)}">${esc(p.projectName || nameFor(gl, p.project))}</a> ${esc(p.text)} ${timeTag(p.date, now)}</li>`)
        .join("")}</ul>`
    : '<p class="muted">No open items recorded.</p>';

  const kpis = `
<div class="hub-section-head"><h2>At a glance</h2><span class="small muted">Secondary counts</span></div>
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.active}</div><div class="l">active projects</div><div class="small muted">${totals.paused} quiet · ${totals.archived} archived</div></div>
  <div class="card metric"><div class="n">${attention.length}</div><div class="l">needs your attention</div><div class="small muted">${handled.length} handled recently</div></div>
  <div class="card metric"><div class="n">${totals.pending}</div><div class="l">open items</div><div class="small muted">across all projects</div></div>
  <div class="card metric"><div class="n">${totals.claimsOpen}</div><div class="l">active edits</div><div class="small muted">${totals.conflicts} conflict(s)</div></div>
  <div class="card metric"><div class="n">${totals.manualNotes + totals.retroNotes}</div><div class="l">handoff notes</div><div class="small muted">${totals.sessions} work session(s)</div></div>
  <div class="card metric"><div class="n">${totals.archived}</div><div class="l">archived projects</div><div class="small muted">files kept for reference</div></div>
</div>`;

  const statusOptions = [["", "All projects"], ["active", "Active"], ["paused", "No recent activity"], ["archived", "Archived"]];
  const projectOptions = projects.map((p) => ({ key: p.key, name: p.name || nameFor(gl, p.key) })).sort((a, b) => a.name.localeCompare(b.name));
  const allThemes = [...new Set(projects.flatMap((p) => (p.themesTop || []).map((t) => t.name)))].sort();

  function projectCard(p) {
    const themes = (p.themesTop || []).map((t) => t.name);
    const last = p.lastHandoff;
    const label = p.name || nameFor(gl, p.key);
    const tags = [...themes, ...(p.workspaces || []), p.key, label].map((x) => String(x).toLowerCase());
    const searchText = [p.key, label, ...(p.workspaces || []), ...themes, last ? last.title : ""].join(" ").toLowerCase();
    const dates = (gl.sessions || []).filter((s) => s.project === p.key && s.created >= now - 21 * DAY_MS).map((s) => s.created);
    const spark = sparkline(dates, now, 21);
    const hasBook = p.hasNotebook !== false;
    const peek = peekData({
      title: label,
      subtitle: `${humanStatus(p, now)} · ${p.counts.sessions} work session(s) · ${p.counts.notes} handoff note(s)`,
      meta: last ? `Last work: ${last.title}` : "",
      bodyHtml: `<div class="peek-section"><h4>At a glance</h4><p class="small">${p.counts.pending} open item(s) · ${p.counts.attentionThreads} open topic(s) · ${p.counts.openClaims} active edit(s).</p></div>${last ? `<div class="peek-section"><h4>Last work</h4><p class="small">${timeTag(last.date, now)} · <a href="${esc(last.href)}">${esc(last.title)}</a></p></div>` : ""}<div class="peek-section"><h4>Open</h4><div class="action-row"><a class="btn primary" href="${projectPageHref(p.key)}">Open project page</a>${hasBook ? `<a class="btn" href="../${encodeURIComponent(p.key)}/views/index.html">Older notebook pages</a>` : ""}</div></div>`,
    });
    const summary = `${label}\nStatus: ${humanStatus(p, now)}\nOpen items: ${p.counts.pending}\nOpen topics: ${p.counts.attentionThreads}\nLast work: ${last ? last.title : "none"}`;
    return `<article class="card project-card" data-key="${esc(p.key)}" data-status="${esc(p.status)}" data-tags="${esc(tags.join("|"))}" data-search="${esc(searchText)}" data-peek="${peek}">
      <div class="card-head">
        <button type="button" class="icon-btn${p.pinned ? " pinned" : ""}" data-action="${p.pinned ? "unpin" : "pin"}" data-key="${esc(p.key)}" title="${p.pinned ? "Unpin project" : "Pin project"}" aria-label="${p.pinned ? "Unpin project" : "Pin project"}">${p.pinned ? "★" : "☆"}</button>
        <h3><a href="${projectPageHref(p.key)}">${esc(label)}</a></h3>
        ${statusBadge(p.status, p, now)}
        <span class="spacer"></span>
        <button type="button" class="icon-btn" data-action="rename" data-key="${esc(p.key)}" data-name="${esc(label)}" title="Rename project" aria-label="Rename project">✎</button>
        <details class="card-menu"><summary class="icon-btn" title="More actions" aria-label="More actions">⋯</summary>
          <div class="menu-list">
            <a href="${projectPageHref(p.key)}">Open project page</a>
            <a href="timeline.html?project=${encodeURIComponent(p.key)}">History for this project</a>
            <a href="${projectPageHref(p.key, "topics")}">Open topics</a>
            <button type="button" class="copy-btn" data-copy="${esc(summary)}">Copy summary</button>
            ${p.rootsAvailable === false ? `<span class="small muted" style="padding:6px 9px">Folder not found on this computer</span>` : ""}
          </div>
        </details>
      </div>
      ${last ? `<div class="last-handoff"><div class="small muted">Last work · ${timeTag(last.date, now)}</div><div class="lh-title"><a href="${esc(last.href)}">${esc(last.title)}</a></div><div class="small muted">${kindBadge(last.kind)}</div></div>` : '<div class="small muted">No work recorded yet.</div>'}
      <div class="small">${p.counts.sessions} work session${p.counts.sessions === 1 ? "" : "s"} · ${p.counts.notes} handoff note${p.counts.notes === 1 ? "" : "s"}${p.counts.pending ? ` · <strong>${p.counts.pending} open item${p.counts.pending === 1 ? "" : "s"}</strong>` : ""}${p.counts.openClaims ? ` · ${p.counts.openClaims} active edit${p.counts.openClaims === 1 ? "" : "s"}` : ""} ${spark}</div>
      ${themeChips(themes)}
      <div class="actions">
        <a class="btn sm primary" href="${projectPageHref(p.key)}">Open project</a>
        ${hasBook ? `<a class="btn sm" href="${projectPageHref(p.key)}#topics">Topics</a>` : `<span class="small muted">Notebook pages not generated yet</span>`}
      </div>
    </article>`;
  }

  const groups = [
    { id: "active", title: "Active", items: projects.filter((p) => p.status === "active"), open: true },
    { id: "paused", title: "Quiet for a while", items: projects.filter((p) => p.status === "paused"), open: true },
    { id: "archived", title: "Archived", items: projects.filter((p) => p.status === "archived"), open: false },
  ];
  const projectGroups = groups
    .filter((g) => g.items.length)
    .map((g) => {
      const sorted = g.items.slice().sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivityAt - a.lastActivityAt || (a.name || a.key).localeCompare(b.name || b.key));
      return `<details class="project-group" data-group="${g.id}"${g.open ? " open" : ""}>
        <summary class="group-head"><h3>${esc(g.title)}</h3><span class="count"><span data-group-count="${g.id}">${sorted.length}</span> project${sorted.length === 1 ? "" : "s"}</span></summary>
        <div class="hub-grid">${sorted.map(projectCard).join("")}</div>
      </details>`;
    })
    .join("\n");

  const handoffHtml = handoffs.length
    ? `<div class="table-wrap"><table><thead><tr><th>When</th><th>Project</th><th>Type</th><th>Handoff note</th><th>Status</th></tr></thead><tbody>${handoffs
        .map((h) => `<tr><td style="white-space:nowrap">${timeTag(h.date, now)}</td><td><a class="badge" href="${projectPageHref(h.project)}">${esc(h.projectName)}</a></td><td>${kindBadge(h.kind)}</td><td><a href="${esc(h.href)}">${esc(h.title)}</a>${h.summary ? `<div class="table-sub">${esc(h.summary)}</div>` : ""}</td><td>${taskStatusBadge(h.status) || '<span class="muted small">—</span>'}</td></tr>`)
        .join("")}</tbody></table></div>`
    : '<p class="empty-state">No handoff notes yet. Notes will appear here after you save work.</p>';

  const body = `
${welcome}
${hero}
${changedBlock}

${triage}

<div class="two-col">
  <section>
    <div class="hub-section-head"><h2>Projects with open items</h2></div>
    <div class="section-card">${openItemsHtml}</div>
  </section>
  <aside>
    <div class="hub-section-head"><h2>Recent open items</h2></div>
    <div class="section-card">${pendingHtml}</div>
  </aside>
</div>

<div class="hub-section-head" id="projects"><h2>Projects</h2><span class="small muted">Click a card for a quick look, or open the project page</span></div>
<form class="toolbar hub-toolbar" id="projectToolbar" action="search.html" method="get">
  <div class="field grow"><label for="hubQ">Find a project or press Enter to search everything</label><input type="search" id="hubQ" name="q" placeholder="Search projects..."></div>
  <div class="field"><label for="statusFilter">Status</label><select id="statusFilter">${statusOptions.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select></div>
  <div class="field"><label for="projectFilter">Project</label><select id="projectFilter"><option value="">All projects</option>${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}</select></div>
  <div class="field"><label for="tagFilter">Topic ${helpTip("Topics are short labels such as billing, login, or database.")}</label><input type="text" id="tagFilter" list="themeList" placeholder="Example: billing"><datalist id="themeList">${allThemes.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist></div>
  <button type="button" class="btn" id="clearFilters">Clear filters</button>
  <span class="result-count" id="projectCount">${projects.length} project(s)</span>
</form>
<div class="filter-chips" id="projectFilterChips" aria-label="Active filters"></div>
<div id="projectGrid">${projectGroups || '<p class="empty-state">No projects found yet. Save a handoff note to create your first project notebook.</p>'}</div>

${kpis}

<h2>Latest handoff notes</h2>
${handoffHtml}
<p class="small muted">Press <span class="mono">Ctrl/Cmd + K</span> or <span class="mono">/</span> to jump to a project, page, or action.</p>

<h2>Keep things up to date</h2>
<div class="view-grid">
  <div class="card view-card recommend-card"><h3>Update project pages</h3><p>Refresh changed project pages and rebuild this page. Safe to run at any time.</p><div class="action-row"><button type="button" class="btn primary" data-action="update">Update project pages</button><a class="btn sm" href="health.html">Check health</a></div>${serverNote()}</div>
  <div class="card view-card"><h3>Archive old projects</h3><p>Hide projects you are not using from the main list. Nothing is deleted, and Undo is available.</p><a class="btn sm" href="archive.html">Open Archive</a></div>
  <div class="card view-card"><h3>Need help?</h3><p>Read the short guide, glossary, common questions, and keyboard shortcuts.</p><a class="btn sm" href="help.html">How to use this hub</a></div>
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
  const groups = Array.from(document.querySelectorAll(".project-group"));
  function apply(updateUrl) {
    const status = statusSel.value;
    const project = projectSel.value;
    const tag = tagInput.value.trim().toLowerCase();
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("status", status); setParam("project", project); setParam("tag", tag); setParam("q", q); }
    let visible = 0;
    for (const card of cards) {
      const tags = (card.dataset.tags || "").split("|");
      const ok = (!status || card.dataset.status === status) && (!project || card.dataset.key === project) && (!tag || tags.some((t) => t.includes(tag))) && (!q || (card.dataset.search || "").includes(q));
      card.hidden = !ok;
      if (ok) visible++;
    }
    for (const group of groups) {
      const items = Array.from(group.querySelectorAll(".project-card"));
      const shown = items.filter((c) => !c.hidden).length;
      group.hidden = shown === 0;
      const counter = group.querySelector("[data-group-count]");
      if (counter) counter.textContent = String(shown);
      if (shown && (status || project || tag || q)) group.open = true;
    }
    count.textContent = visible + " of " + cards.length + " project(s)";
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
  document.getElementById("clearFilters").addEventListener("click", () => { statusSel.value = ""; projectSel.value = ""; tagInput.value = ""; qInput.value = ""; apply(true); });
  document.getElementById("projectToolbar").addEventListener("submit", (ev) => { if (!qInput.value.trim()) ev.preventDefault(); });
  apply(false);
  if (qs("project")) {
    const card = document.querySelector('.project-card[data-key="' + CSS.escape(qs("project")) + '"]');
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }
})();`;

  return hubPage({ page: "index.html", title: "Home", subtitle: "What to do next, what changed, and where each project stands", body, script, now, gl });
}

export { renderIndexPage };
