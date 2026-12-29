// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:35 | Tipo: melhoria | Motivo: Link First run no welcome panel da Home para onboarding.html (v0.3.7) | Antes: sem atalho de primeiro uso | Depois: botao First run no Start here
// @hist 28-12-2026 13:31 criação — Motivo: Home editorial e interativa do hub (v1.3.0) (Antes: renderIndexPage em pages-core → Depois: hero de decisao unica, triagem de atencao, grupos de projetos, fichas com Quick Peek, pin/rename e sparkline) · 28-12-2026 14:30 correção — Motivo: Correcao visual da Home apos screenshots reais (v1.3.1) (Antes: hero gigante, triagem em 3 colunas e cartoes pesados → Depois: hero truncado, triagem em abas compacta, cartoes simplificados e grupos recolhiveis) · 28-12-2026 16:46 melhoria — Motivo: Faixa compacta de contribuidores na Home (v0.1.3) (Antes: Home sem founder/contribuidores → Depois: faixa com founder, mini avatares e link para o Help) · 28-12-2026 17:23 melhoria — Motivo: Compactar acoes de manutencao da Home em uma unica linha (v0.1.7) (Antes: tres cards grandes de manutencao → Depois: barra unica de botoes, menos altura e ruido visual) · 28-12-2026 17:51 melhoria — Motivo: Aplicar card-actions nos cards e barra de manutencao da Home (v0.2.1) (Antes: actions sem contrato de alinhamento → Depois: classes card-actions em project card e maintenance row) · 28-12-2026 18:15 melhoria — Motivo: Home prioriza topico acionavel no hero e adiciona Copy resume prompt (v0.2.3) (Antes: hero mostrava so a ultima nota → Depois: topico de atencao primeiro com fallback para nota e botao de prompt) · 29-12-2026 18:15 melhoria — Motivo: Home estilo Focus com since-last-visit, Live activity e atalho de nudges (v0.3.6) (Antes: sem faixa since-last-visit nem atividade recente → Depois: sinceStrip por localStorage + home-activity, Live activity e Inbox link)

// Plain-English Home: one clear next step, attention triage, projects and latest notes.

import { buildResumePrompt, DAY_MS, badge, categoryLabel, esc, helpTip, hubPage, humanStatus, kindBadge, kindLabel, localDateKey, nameFor, nowStamp, peekData, projectPageHref, safeJson, serverNote, sparkline, statusBadge, taskStatusBadge, themeChips, timeTag } from "./base.mjs";
import { renderContributorsStrip } from "./contributors-view.mjs";
import { buildNudges } from "./pages-inbox.mjs";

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

function clip(text, max = 130) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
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

function renderTriagePanel(gl, key, threads, title, hint, now) {
  const rendered = threads
    .map((t, index) => {
      const catClass = ["retomar", "aguardando", "pergunta", "parado"].includes(t.category) ? `cat-${t.category}` : "cat-sem-retomada";
      const peek = attentionPeek(gl, t, now);
      const extra = index >= 3 ? " triage-extra" : "";
      return `<div class="attention-item${extra}"${index >= 3 ? " hidden" : ""}>
        <div class="body">
          <div class="row">
            <a class="badge" href="${projectPageHref(t.project)}">${esc(nameFor(gl, t.project))}</a>
            <span class="badge ${catClass}">${esc(categoryLabel(t.category))}</span>
            ${badge(`${t.ageDays} day${t.ageDays === 1 ? "" : "s"} old`)}
          </div>
          <div class="thread-text clamp peek-trigger" data-peek="${peek}" title="Click for a quick look">${esc(t.text)}</div>
          <div class="small muted">From: ${esc(t.sourceTitle)} · ${timeTag(t.createdAt, now)}</div>
          <div class="briefing-actions">
            <a class="btn sm primary" href="${projectPageHref(t.project, "topics")}">Open project</a>
            <button type="button" class="btn sm" data-action="topic-done" data-gid="${esc(t.gid)}" title="Mark as handled">Done</button>
            <button type="button" class="btn sm" data-action="topic-snooze" data-gid="${esc(t.gid)}" title="Hide for 7 days">Snooze 7d</button>
            <button type="button" class="btn sm copy-btn" data-copy="${esc(attentionBriefing(gl, t))}">Copy summary</button>
          </div>
        </div>
      </div>`;
    })
    .join("");
  const extraCount = Math.max(0, threads.length - 3);
  return `<div class="triage-panel" data-triage-panel="${esc(key)}"${key === "ready" ? "" : " hidden"}>
    <p class="small muted" style="margin:4px 0 0">${esc(hint)}</p>
    ${rendered || '<p class="muted">Nothing here right now.</p>'}
    ${extraCount ? `<div class="triage-more"><button type="button" class="btn sm" data-show-all="${esc(key)}">Show all ${threads.length}</button></div>` : ""}
  </div>`;
}

function renderIndexPage(gl, { now = gl.now || Date.now() } = {}) {
  const totals = gl.totals;
  const since7 = now - 7 * DAY_MS;
  const recentSessions = gl.sessions.filter((s) => s.created >= since7);
  const recentNotes = gl.manualNotes.filter((n) => n.date >= since7);
  const recentDecisions = gl.decisions.filter((d) => d.date >= since7);
  const nudges = buildNudges(gl, now);
  const homeActivity = [
    ...gl.sessions.slice(0, 40).map((s) => ({ date: s.created, kind: "session", title: s.title, href: s.id ? `session.html?project=${encodeURIComponent(s.project)}&id=${encodeURIComponent(s.id)}` : projectPageHref(s.project), project: s.project })),
    ...gl.manualNotes.slice(0, 30).map((n) => ({ date: n.date, kind: "note", title: n.title, href: `../${n.project}/${n.file}`, project: n.project })),
    ...gl.decisions.slice(0, 20).map((d) => ({ date: d.date, kind: "decision", title: d.text, href: d.link || projectPageHref(d.project), project: d.project })),
  ].sort((a, b) => b.date - a.date).slice(0, 40);
  const liveItems = homeActivity.slice(0, 8);
  const liveActivityBlock = `<div class="section-card"><div class="hub-section-head" style="margin-top:0"><h2>Live activity</h2><a class="small" href="timeline.html">Full timeline</a></div><ul class="activity-list">${liveItems.length ? liveItems.map((item) => `<li>${timeTag(item.date, now)} ${badge(item.kind === "session" ? "Work session" : item.kind === "note" ? "Handoff note" : "Decision")} <a href="${esc(item.href)}">${esc(clip(item.title, 120))}</a></li>`).join("") : '<li class="muted">No activity yet.</li>'}</ul></div>`;
  const projects = gl.projects || [];
  const attention = gl.attention || [];
  const handled = gl.handledTopics || [];
  const pendingTop = (gl.pending || []).slice(0, 6);
  const handoffs = recentHandoffs(gl, 10);
  const resumeHandoff = handoffs[0] || null;
  const resumeThread = attention.find((t) => t.category === "retomar") || attention.find((t) => t.category !== "sem-retomada") || attention[0] || null;
  const latestProject = projects.find((p) => p.lastHandoff) || null;
  const useThread = Boolean(resumeThread);
  const resumeTitle = useThread ? resumeThread.text : resumeHandoff ? resumeHandoff.title : latestProject && latestProject.lastHandoff ? latestProject.lastHandoff.title : "No work has been recorded yet.";
  const resumeProjectKey = useThread ? resumeThread.project : resumeHandoff ? resumeHandoff.project : latestProject ? latestProject.key : "";
  const resumeHref = useThread ? projectPageHref(resumeThread.project, "topics") : resumeHandoff ? resumeHandoff.href : latestProject && latestProject.lastHandoff ? latestProject.lastHandoff.href : "";
  const resumeMeta = useThread
    ? `${nameFor(gl, resumeThread.project)} · ${categoryLabel(resumeThread.category)} · ${timeTag(resumeThread.createdAt, now)}`
    : resumeHandoff
    ? `${resumeHandoff.projectName} · ${kindLabel(resumeHandoff.kind)} · ${timeTag(resumeHandoff.date, now)}`
    : latestProject && latestProject.lastHandoff
    ? `${nameFor(gl, latestProject.key)} · ${timeTag(latestProject.lastHandoff.date, now)}`
    : "";
  const resumePrompt = resumeProjectKey ? buildResumePrompt(gl, resumeProjectKey, { topic: useThread ? resumeThread : null, now }) : "";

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
  <div>
    <h2>Start here</h2>
    <p class="muted">Everything stays on this computer. Open a project to see its notes, or press <span class="mono">Ctrl/Cmd + K</span> to jump anywhere.</p>
  </div>
  <div class="actions">
    <a class="btn sm" href="#projects">See projects</a>
    <a class="btn sm" href="search.html">Search</a>
    <a class="btn sm" href="help.html">Help</a>
    <a class="btn sm" href="onboarding.html">First run</a>
    <button type="button" class="btn sm" id="welcomeDismiss">Got it</button>
  </div>
</section>`;

  const hero = `
<div class="hero-row" style="margin-bottom:8px">
  <h2 class="hero-question" style="margin:0">What should I pick up next?</h2>
  <span class="spacer" style="flex:1"></span>
  ${nowStamp(now)}
  <button type="button" class="btn sm" data-copy="${esc(dailySummary)}">Copy summary</button>
  <button type="button" class="btn sm" data-print>Print overview</button>
</div>
<section class="hero-lead-card" id="daily">
  <div class="lead-kicker">Pick up where you left off</div>
  <h3 class="lead-title">${resumeHref ? `<a href="${esc(resumeHref)}">${esc(clip(resumeTitle, 140))}</a>` : esc(clip(resumeTitle, 140))}</h3>
  <div class="lead-meta">${resumeMeta}</div>
  <div class="action-row card-actions">
    ${resumeHref ? `<a class="btn primary" href="${esc(resumeHref)}">Open this</a>` : ""}
    ${resumeProjectKey ? `<a class="btn" href="${projectPageHref(resumeProjectKey)}">Open project page</a>` : ""}
    ${resumePrompt ? `<button type="button" class="btn" data-copy="${esc(resumePrompt)}">Copy resume prompt</button>` : ""}
    <a class="btn" href="inbox.html">Inbox · ${nudges.length} nudge${nudges.length === 1 ? "" : "s"}</a>
    <span class="small muted">${recentSessions.length} work sessions · ${recentNotes.length} handoff notes in the last 7 days</span>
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
  const triageGroups = [
    { key: "ready", label: "Ready to pick up", items: ready, hint: "Work that looks ready to continue." },
    { key: "waiting", label: "Waiting", items: waiting, hint: "Work that is paused or blocked." },
    { key: "follow", label: "No follow-up yet", items: noFollow, hint: "Unfinished notes with no clear next step." },
  ];
  const triage = `
<section>
  <div class="hub-section-head"><h2>Needs your attention ${helpTip("Open topics are unfinished items from earlier work, grouped by what they need.")}</h2><span class="small muted">Snooze, mark done, or open the project page</span></div>
  <div class="triage-tabs" role="tablist" aria-label="Attention groups">
    ${triageGroups.map((g, i) => `<button type="button" class="triage-tab${i === 0 ? " active" : ""}" role="tab" aria-selected="${i === 0 ? "true" : "false"}" data-triage-tab="${g.key}">${esc(g.label)} <span class="muted">${g.items.length}</span></button>`).join("")}
  </div>
  ${triageGroups.map((g) => renderTriagePanel(gl, g.key, g.items, g.label, g.hint, now)).join("\n")}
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
<details class="tech-details"><summary>At a glance</summary><div class="kv-grid" style="margin-top:8px">
  <div class="kv"><div class="n">${totals.active}</div><div class="l">active projects</div></div>
  <div class="kv"><div class="n">${totals.paused}</div><div class="l">quiet projects</div></div>
  <div class="kv"><div class="n">${totals.archived}</div><div class="l">archived</div></div>
  <div class="kv"><div class="n">${totals.pending}</div><div class="l">open items</div></div>
  <div class="kv"><div class="n">${totals.claimsOpen}</div><div class="l">active edits</div></div>
  <div class="kv"><div class="n">${totals.manualNotes + totals.retroNotes}</div><div class="l">handoff notes</div></div>
</div></details>`;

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
      bodyHtml: `<div class="peek-section"><h4>At a glance</h4><p class="small">${p.counts.pending} open item(s) · ${p.counts.attentionThreads} open topic(s) · ${p.counts.openClaims} active edit(s).</p></div>${last ? `<div class="peek-section"><h4>Last work</h4><p class="small">${timeTag(last.date, now)} · <a href="${esc(last.href)}">${esc(last.title)}</a></p></div>` : ""}<div class="peek-section"><h4>Open</h4><div class="action-row"><a class="btn primary" href="${projectPageHref(p.key)}">Open project page</a></div></div>`,
    });
    const summary = buildResumePrompt(gl, p.key, { now });
    return `<article class="card project-card" data-key="${esc(p.key)}" data-status="${esc(p.status)}" data-tags="${esc(tags.join("|"))}" data-search="${esc(searchText)}" data-open-href="${projectPageHref(p.key)}">
      <div class="card-head">
        <h3><a href="${projectPageHref(p.key)}">${esc(label)}</a></h3>
        ${statusBadge(p.status, p, now)}
        <span class="spacer"></span>
        <details class="card-menu"><summary class="icon-btn" title="More actions" aria-label="More actions">⋯</summary>
          <div class="menu-list">
            <button type="button" data-action="peek" data-peek="${peek}">Quick look</button>
            <button type="button" data-action="${p.pinned ? "unpin" : "pin"}" data-key="${esc(p.key)}">${p.pinned ? "Unpin" : "Pin"}</button>
            <button type="button" data-action="rename" data-key="${esc(p.key)}" data-name="${esc(label)}">Rename</button>
            <a href="timeline.html?project=${encodeURIComponent(p.key)}">History</a>
            <button type="button" class="copy-btn" data-copy="${esc(summary)}">Copy resume prompt</button>
            ${p.rootsAvailable === false ? `<span class="small muted" style="padding:6px 9px">Folder not found on this computer</span>` : ""}
          </div>
        </details>
      </div>
      ${last ? `<div class="last-handoff"><div class="small muted">${timeTag(last.date, now)} · ${kindBadge(last.kind)}</div><div class="lh-title"><a href="${esc(last.href)}">${esc(last.title)}</a></div></div>` : '<div class="small muted">No work recorded yet.</div>'}
      <div class="small">${p.counts.sessions} session${p.counts.sessions === 1 ? "" : "s"} · ${p.counts.notes} note${p.counts.notes === 1 ? "" : "s"}${p.counts.pending ? ` · <strong>${p.counts.pending} open</strong>` : ""} ${p.pinned ? badge("Pinned", "accent") : ""} ${spark}</div>
      ${themeChips(themes, 4)}
      <div class="actions card-actions">
        <a class="btn sm primary" href="${projectPageHref(p.key)}">Open project</a>
      </div>
    </article>`;
  }

  const groups = [
    { id: "active", title: "Active", items: projects.filter((p) => p.status === "active"), open: true },
    { id: "paused", title: "Quiet for a while", items: projects.filter((p) => p.status === "paused"), open: false },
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
<div id="sinceStrip" class="section-card since-strip" hidden></div>
${hero}

${triage}

<div class="hub-section-head" id="projects"><h2>Projects</h2><span class="small muted">Click a project card to open its page</span></div>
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

<div class="two-col" style="margin-top:8px">
  <section>${changedBlock}</section>
  <aside>
    <details class="tech-details"><summary>Projects with open items</summary><div class="section-card" style="margin-top:8px">${openItemsHtml}</div></details>
    <details class="tech-details"><summary>Recent open items</summary><div class="section-card" style="margin-top:8px">${pendingHtml}</div></details>
    ${kpis}
  </aside>
</div>
${liveActivityBlock}

<details class="tech-details"><summary>Latest handoff notes</summary><div style="margin-top:8px">${handoffHtml}</div></details>
<p class="small muted">Press <span class="mono">Ctrl/Cmd + K</span> or <span class="mono">/</span> to jump to a project, page, or action.</p>

<h2>Keep things up to date</h2>
<div class="action-row card-actions" style="margin-bottom:6px">
  <button type="button" class="btn sm primary" data-action="update">Update project pages</button>
  <a class="btn sm" href="health.html">Check health</a>
  <a class="btn sm" href="archive.html">Open Archive</a>
  <a class="btn sm" href="help.html">How to use this hub</a>
</div>
${serverNote()}

${renderContributorsStrip(gl)}
<details class="tech-details"><summary>Technical details</summary><div><p class="small muted">Commands for advanced users:</p><pre>node hub.mjs update\nnode hub.mjs build --force\nnode hub.mjs serve\nnode hub.mjs contributors</pre><p class="small muted">Data is stored locally in <span class="mono">global-ledger.json</span> and <span class="mono">hub-config.json</span>.</p></div></details>
<script id="home-activity" type="application/json">${safeJson(homeActivity)}</script>`;

  const script = `
(function () {
  const sinceEl = document.getElementById("sinceStrip");
  if (sinceEl) {
    let activity = [];
    try { activity = JSON.parse((document.getElementById("home-activity") || {}).textContent || "[]"); } catch (e) { activity = []; }
    const NOW = ${now};
    let last = 0;
    try { last = Number(localStorage.getItem("hubLastVisit")) || 0; } catch (e) {}
    const since = last || (NOW - 7 * 86400000);
    const items = activity.filter((x) => Number(x.date) > since);
    const counts = { session: 0, note: 0, decision: 0 };
    for (const item of items) counts[item.kind] = (counts[item.kind] || 0) + 1;
    const label = last ? "Since your last visit" : "Last 7 days";
    sinceEl.hidden = false;
    sinceEl.innerHTML = '<span class="since-title">' + escHtml(label) + '</span><span class="small">' + counts.session + ' session(s) · ' + counts.note + ' note(s) · ' + counts.decision + ' decision(s)</span><span class="spacer" style="flex:1"></span><a class="btn sm" href="timeline.html">Open History</a>';
    try { localStorage.setItem("hubLastVisit", String(NOW)); } catch (e) {}
  }
  const triageTabs = Array.from(document.querySelectorAll("[data-triage-tab]"));
  const triagePanels = Array.from(document.querySelectorAll("[data-triage-panel]"));
  triageTabs.forEach((tab) => tab.addEventListener("click", () => {
    triageTabs.forEach((t) => { t.classList.toggle("active", t === tab); t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
    triagePanels.forEach((p) => { p.hidden = p.dataset.triagePanel !== tab.dataset.triageTab; });
  }));
  document.querySelectorAll("[data-show-all]").forEach((btn) => btn.addEventListener("click", () => {
    const panel = document.querySelector('[data-triage-panel="' + btn.dataset.showAll + '"]');
    if (!panel) return;
    panel.querySelectorAll(".triage-extra").forEach((el) => { el.hidden = false; });
    btn.hidden = true;
  }));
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
