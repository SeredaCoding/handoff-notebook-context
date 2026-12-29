// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:15 | Tipo: melhoria | Motivo: Draft handoff a partir da sessao abre o Capture composer pre-preenchido (v0.3.6) | Antes: sem rascunho automatico | Depois: botao Draft handoff gera Markdown da sessao no composer
// @hist 29-12-2026 16:20 correção — Motivo: Evitar repetir summary quando igual ao goal no Session lens (Antes: Goal e summary duplicados → Depois: summary so aparece quando difere do goal) · 29-12-2026 16:45 criação — Motivo: Pagina Session lens com dados reais da sessao, runtime, arquivos, thread e nota (v0.3.2) (Antes: sessoes so apareciam em listas e Work map → Depois: session.html?project=&id= com resumo, decisoes, pendencias, runtime, subtasks e nota) · 29-12-2026 17:35 melhoria — Motivo: Bookmark panel, Copy context pack e link Brief me no Session lens (v0.3.4) (Antes: sem bookmarks nem dossier → Depois: bookmarks add/remove, context pack e atalho para brief.html)

// Hub-native Session lens page (session.html?project=...&id=...).

import { scrubAbsolutePaths } from "../common.mjs";
import { esc, hubPage, nameFor, safeJson } from "./base.mjs";

function clean(value) {
  return scrubAbsolutePaths(value == null ? "" : String(value));
}

function cleanList(list) {
  return (Array.isArray(list) ? list : []).map((x) => clean(x)).filter(Boolean);
}

function buildSessionData(gl) {
  const runtimeById = new Map();
  if (gl.opencode && gl.opencode.available && Array.isArray(gl.opencode.sessions)) {
    for (const s of gl.opencode.sessions) if (s && s.id) runtimeById.set(String(s.id), s);
  }
  const threadsBySession = new Map();
  for (const t of gl.threads || []) {
    const ids = [t.relatedSessionId, t.possiblyResolvedBy && t.possiblyResolvedBy.sessionId].filter(Boolean);
    const source = t.sourceNote ? String(t.sourceNote) : "";
    for (const id of ids) {
      if (!threadsBySession.has(id)) threadsBySession.set(id, []);
      threadsBySession.get(id).push({
        id: t.id,
        gid: t.gid,
        project: t.project,
        projectName: clean(t.projectName || nameFor(gl, t.project)),
        text: clean(t.text || ""),
        category: t.category || "",
        ageDays: Number(t.ageDays) || 0,
        createdAt: Number(t.createdAt) || 0,
        sourceTitle: clean(t.sourceTitle || ""),
        files: cleanList(t.files),
        done: Boolean(t.topicState && t.topicState.done),
        snoozed: Boolean(t.topicState && t.topicState.snoozedUntil > (gl.now || Date.now())),
      });
    }
    if (source) {
      for (const s of gl.sessions || []) {
        if (source.includes(s.id) && !ids.includes(s.id)) {
          if (!threadsBySession.has(s.id)) threadsBySession.set(s.id, []);
          threadsBySession.get(s.id).push({
            id: t.id,
            gid: t.gid,
            project: t.project,
            projectName: clean(t.projectName || nameFor(gl, t.project)),
            text: clean(t.text || ""),
            category: t.category || "",
            ageDays: Number(t.ageDays) || 0,
            createdAt: Number(t.createdAt) || 0,
            sourceTitle: clean(t.sourceTitle || ""),
            files: cleanList(t.files),
            done: Boolean(t.topicState && t.topicState.done),
            snoozed: Boolean(t.topicState && t.topicState.snoozedUntil > (gl.now || Date.now())),
          });
        }
      }
    }
  }
  const childrenByParent = new Map();
  for (const s of gl.sessions || []) {
    if (!s.parentId) continue;
    if (!childrenByParent.has(s.parentId)) childrenByParent.set(s.parentId, []);
    childrenByParent.get(s.parentId).push({ id: s.id, title: clean(s.title), status: s.status || "", created: Number(s.created) || 0 });
  }
  const out = (gl.sessions || []).map((s) => {
    const rt = runtimeById.get(String(s.id)) || null;
    return {
      id: String(s.id),
      project: s.project,
      projectName: clean(s.projectName || nameFor(gl, s.project)),
      parentId: s.parentId || null,
      title: clean(s.title || "(untitled)"),
      created: Number(s.created) || 0,
      updated: Number(s.updated || s.created) || 0,
      status: s.status || "",
      outcome: s.outcome || "",
      agent: clean(s.agent || ""),
      goal: clean(s.goal || ""),
      summary: clean(s.summary || ""),
      decisions: cleanList(s.decisions),
      pending: cleanList(s.pending),
      themes: cleanList(s.themes),
      files: cleanList(s.files),
      skills: cleanList(s.skills),
      archived: Boolean(s.archived),
      noteFile: s.noteFile || "",
      noteHref: s.noteFile ? `../${s.project}/${s.noteFile}` : "",
      runtime: rt
        ? {
            durationMs: Number(rt.durationMs) || 0,
            cost: Number(rt.cost) || 0,
            tokensTotal: Number(rt.tokensTotal) || 0,
            tokensCacheRead: Number(rt.tokensCacheRead) || 0,
            toolCalls: Number(rt.toolCalls) || 0,
            toolErrors: Number(rt.toolErrors) || 0,
            compactions: Number(rt.compactions) || 0,
            agentSwitched: Number(rt.agentSwitched) || 0,
            modelSwitched: Number(rt.modelSwitched) || 0,
            todoDone: Number(rt.todoDone) || 0,
            todoOpen: Number(rt.todoOpen) || 0,
            agent: clean(rt.agent || ""),
            model: clean(rt.model || ""),
          }
        : null,
      children: childrenByParent.get(s.id) || [],
      relatedThreads: threadsBySession.get(s.id) || [],
      bookmarks: ((gl.config && gl.config.bookmarks && gl.config.bookmarks[s.id]) || []).map((b) => ({ id: b.id, text: clean(b.text), kind: b.kind || "other", createdAt: Number(b.createdAt) || 0 })),
    };
  });
  out.sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));
  return out;
}

export function renderSessionPage(gl, { now = gl.now || Date.now() } = {}) {
  const sessions = buildSessionData(gl);
  const projects = [...new Set(sessions.map((s) => s.project))]
    .map((key) => ({ key, name: (gl.projectNames && gl.projectNames[key]) || key }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const projectOptions = projects.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("");
  const body = `
<div class="callout plain" style="margin-bottom:14px">
  <strong>Session lens.</strong> Pick a work session to see its goal, decisions, open items, files, runtime metrics, related thread and handoff note. Links to session notes open in the note viewer.
</div>
<form class="toolbar hub-toolbar sl-session-picker" id="sessionPicker" action="session.html" method="get">
  <div class="field"><label for="slProject">Project</label><select id="slProject">${projectOptions}</select></div>
  <div class="field"><label for="slSession">Session</label><select id="slSession"></select></div>
  <button type="submit" class="btn">Open session</button>
  <a class="btn" id="slProjectPage" href="project.html">Open project page</a>
</form>
<div id="sessionRoot" data-now="${now}"><p class="empty-state">Loading session…</p></div>
<script id="session-data" type="application/json">${safeJson(sessions)}</script>`;

  const script = `
(function () {
  const root = document.getElementById("sessionRoot");
  const projectSel = document.getElementById("slProject");
  const sessionSel = document.getElementById("slSession");
  const projectLink = document.getElementById("slProjectPage");
  let sessions = [];
  try { sessions = JSON.parse((document.getElementById("session-data") || {}).textContent || "[]"); } catch (e) { sessions = []; }
  let activeSession = null;
  const NOW = Number(root && root.dataset.now) || Date.now();
  function statusHtml(status) {
    if (!status || status === "unknown") return '';
    if (status === "done") return '<span class="badge status-done">Done</span>';
    if (status === "in progress") return '<span class="badge status-progress">In progress</span>';
    if (status === "blocked") return '<span class="badge status-blocked">Blocked</span>';
    return '<span class="badge neutral">' + escHtml(status) + '</span>';
  }
  function categoryText(category) {
    if (category === "retomar") return "Ready to pick up";
    if (category === "parado" || category === "aguardando") return "Waiting";
    if (category === "pergunta") return "Question";
    if (category === "sem-retomada") return "No follow-up yet";
    return category || "Open topic";
  }
  function categoryClass(category) {
    return ["retomar", "aguardando", "pergunta", "parado"].includes(category) ? "cat-" + category : "cat-sem-retomada";
  }
  function sessionUrl(project, id) {
    return "session.html?project=" + encodeURIComponent(project) + "&id=" + encodeURIComponent(id);
  }
  function checkpointPanel(s) {
    const cfg = getHubConfigData();
    const cp = (cfg.checkpoints || {})[s.project] || null;
    const file = cp && cp.file ? cp.file : ((s.files && s.files[0]) || "");
    const line = cp && cp.line ? String(cp.line) : "1";
    const command = cp && cp.command ? cp.command : "";
    const checks = cp && cp.checks ? cp.checks : "";
    const nextStep = cp && cp.nextStep ? cp.nextStep : ((s.pending && s.pending[0]) || "");
    const fields = cp
      ? '<div class="cp-grid">' +
        '<div class="cp-field"><div class="l">File</div><div class="v mono">' + escHtml(cp.file || '—') + (cp.line ? ':' + cp.line : '') + '</div></div>' +
        '<div class="cp-field"><div class="l">Last command</div><div class="v mono">' + escHtml(cp.command || '—') + '</div></div>' +
        '<div class="cp-field"><div class="l">Checks</div><div class="v">' + escHtml(cp.checks || '—') + '</div></div>' +
        '<div class="cp-field"><div class="l">Next step</div><div class="v">' + escHtml(cp.nextStep || '—') + '</div></div>' +
        '</div><p class="small muted" style="margin:6px 0 0">Saved ' + (cp.updatedAt ? escHtml(timeAgo(cp.updatedAt)) : 'recently') + (cp.sessionId ? ' · session <span class="mono">' + escHtml(cp.sessionId) + '</span>' : '') + '</p>'
      : '<p class="small muted" style="margin:4px 0 0">No checkpoint saved for this project yet. Save one below when running the local hub (<span class="mono">node hub.mjs serve</span>).</p>';
    return '<section class="section-card cp-card checkpoint-panel" data-checkpoint="' + escHtml(s.project) + '"><div class="hub-section-head" style="margin-top:0"><h2>Resume checkpoint</h2><span class="small muted">' + escHtml(s.projectName) + '</span></div>' + fields +
      '<details class="fold"><summary>Save checkpoint</summary><form class="cp-form" data-checkpoint-form data-project="' + escHtml(s.project) + '" data-session="' + escHtml(s.id) + '">' +
      '<div class="row2"><label>File<input type="text" name="file" value="' + escHtml(file) + '" placeholder="src/app.ts"></label><label>Line<input type="text" name="line" inputmode="numeric" value="' + escHtml(line) + '" placeholder="1"></label></div>' +
      '<label>Last command<input type="text" name="command" value="' + escHtml(command) + '" placeholder="npm test"></label>' +
      '<label>Checks<input type="text" name="checks" value="' + escHtml(checks) + '" placeholder="tests passing, lint clean"></label>' +
      '<label>Next step<input type="text" name="nextStep" value="' + escHtml(nextStep) + '" placeholder="Continue from..."></label>' +
      '<div class="action-row"><button type="button" class="btn primary sm" data-checkpoint-save>Save checkpoint</button><span class="small muted">Works with the local hub (<span class="mono">node hub.mjs serve</span>).</span></div>' +
      '</form></details></section>';
  }
  function fillSessions(project, preferredId) {
    const list = sessions.filter((s) => s.project === project);
    sessionSel.innerHTML = list.map((s) => '<option value="' + escHtml(s.id) + '">' + escHtml(s.title) + ' · ' + escHtml(fmtDate(s.created)) + '</option>').join("");
    if (!list.length) { sessionSel.innerHTML = '<option value="">No sessions</option>'; return list; }
    if (preferredId && list.some((s) => s.id === preferredId)) sessionSel.value = preferredId;
    return list;
  }
  function renderSession(s) {
    activeSession = s || null;
    if (!s) {
      root.innerHTML = '<p class="empty-state">Session not found. Choose another session or open a project page.</p>';
      return;
    }
    const parent = s.parentId ? sessions.find((x) => x.id === s.parentId) : null;
    const rt = s.runtime;
    const kpis = [];
    if (rt) {
      if (rt.toolCalls > 0) kpis.push('<div class="sl-kpi"><div class="n">' + compactNumber(rt.toolCalls) + '</div><div class="l">tool calls' + (rt.toolErrors ? ' · ' + rt.toolErrors + ' failed' : '') + '</div></div>');
      if (rt.compactions > 0) kpis.push('<div class="sl-kpi"><div class="n">' + rt.compactions + '</div><div class="l">compactions</div></div>');
      if (rt.cost > 0) kpis.push('<div class="sl-kpi"><div class="n">' + formatCost(rt.cost) + '</div><div class="l">recorded cost</div></div>');
      if (rt.tokensTotal > 0) kpis.push('<div class="sl-kpi"><div class="n">' + formatTokens(rt.tokensTotal) + '</div><div class="l">tokens used</div></div>');
      if (rt.todoDone + rt.todoOpen > 0) kpis.push('<div class="sl-kpi"><div class="n">' + rt.todoDone + '/' + (rt.todoDone + rt.todoOpen) + '</div><div class="l">checklist items done</div></div>');
      if (rt.durationMs > 0) kpis.push('<div class="sl-kpi"><div class="n">' + formatDurationShort(rt.durationMs) + '</div><div class="l">session length</div></div>');
    }
    const decisions = s.decisions.length ? '<ul class="sl-list">' + s.decisions.map((x) => '<li>' + escHtml(x) + '</li>').join("") + '</ul>' : '<p class="sl-empty">No decisions recorded for this session.</p>';
    const pending = s.pending.length ? '<ul class="sl-list">' + s.pending.map((x) => '<li>' + escHtml(x) + '</li>').join("") + '</ul>' : '<p class="sl-empty">No open items recorded for this session.</p>';
    const files = s.files.length ? '<div class="sl-file-grid">' + s.files.map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>').join("") + '</div>' : '<p class="sl-empty">No files reported for this session.</p>';
    const themes = s.themes.length ? '<div class="sl-file-grid">' + s.themes.map((t) => '<span class="chip">' + escHtml(t) + '</span>').join("") + '</div>' : '<p class="sl-empty">No topics recorded.</p>';
    const threads = s.relatedThreads.length
      ? s.relatedThreads.map((t) => '<article class="tl-thread"><div class="meta-row"><span class="badge ' + categoryClass(t.category) + '">' + escHtml(categoryText(t.category)) + '</span>' + (t.done ? '<span class="badge neutral">Handled</span>' : t.snoozed ? '<span class="badge neutral">Snoozed</span>' : '') + '<span class="small muted">' + (Number(t.ageDays) || 0) + ' day(s) old</span></div><div class="thread-text">' + escHtml(t.text) + '</div><div class="small muted">From: ' + escHtml(t.sourceTitle || 'session') + '</div>' + (t.files && t.files.length ? '<div class="chips">' + t.files.slice(0, 4).map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>').join("") + '</div>' : '') + '</article>').join("")
      : '<p class="sl-empty">No related open topic for this session.</p>';
    const children = s.children.length
      ? '<ul class="sl-list">' + s.children.map((c) => '<li><a href="' + escHtml(sessionUrl(s.project, c.id)) + '">' + escHtml(c.title) + '</a> ' + statusHtml(c.status) + ' <span class="small muted">' + escHtml(timeAgo(c.created)) + '</span></li>').join("") + '</ul>'
      : '<p class="sl-empty">No subtask sessions recorded.</p>';
    const parentHtml = parent ? '<p class="small muted" style="margin:4px 0 0">Parent session: <a href="' + escHtml(sessionUrl(parent.project, parent.id)) + '">' + escHtml(parent.title) + '</a></p>' : '';
    const noteHtml = s.noteHref
      ? '<p class="small muted" style="margin:4px 0 0">The note opens in the safe note viewer inside this hub.</p><div class="action-row" style="margin-top:10px"><a class="btn primary" href="' + escHtml(s.noteHref) + '">Open note</a></div>'
      : '<p class="sl-empty">No session note file is linked to this session yet.</p>';
    const promptText = 'Continue session: ' + s.title + '\\nProject: ' + s.projectName + ' (' + s.project + ')\\nStatus: ' + (s.status || 'unknown') + (s.goal ? '\\nGoal: ' + s.goal : '') + (s.pending.length ? '\\nOpen items:\\n- ' + s.pending.join('\\n- ') : '') + '\\nVerify current git status and notes before editing.';
    const packLines = ['# Context pack — ' + s.title, '', '- Project: ' + s.projectName + ' (' + s.project + ')', '- Session: ' + s.id, '- Date: ' + fmtDate(s.created), '- Status: ' + (s.status || 'unknown'), ''];
    if (s.goal) packLines.push('## Goal', '', s.goal, '');
    if (s.summary && s.summary !== s.goal) packLines.push('## Summary', '', s.summary, '');
    if (s.decisions.length) packLines.push('## Decisions', '', ...s.decisions.map((x) => '- ' + x), '');
    if (s.pending.length) packLines.push('## Open items', '', ...s.pending.map((x) => '- ' + x), '');
    if (s.files.length) packLines.push('## Files', '', ...s.files.map((x) => '- ' + x), '');
    if (s.bookmarks.length) packLines.push('## Bookmarks', '', ...s.bookmarks.map((b) => '- [' + b.kind + '] ' + b.text), '');
    packLines.push('## Verification', '', '- Verify current git status, relevant notes, and branch claims before editing.');
    const packText = packLines.join('\\n');
    const launchMenu = buildLauncherMenuHtml({ project: s.project, projectName: s.projectName, sessionId: s.id, relPath: (s.files && s.files[0]) || "", line: 1, prompt: promptText });
    const bookmarks = s.bookmarks.length
      ? s.bookmarks.map((b) => '<li><span class="badge neutral">' + escHtml(b.kind) + '</span> ' + escHtml(b.text) + ' <span class="small muted">· ' + escHtml(timeAgo(b.createdAt)) + '</span> <button type="button" class="btn sm" data-bookmark-remove data-session="' + escHtml(s.id) + '" data-id="' + escHtml(b.id) + '">Remove</button></li>').join("")
      : '<li class="muted">No bookmarks for this session yet.</li>';
    const bookmarkPanel = '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Bookmarks</h2><span class="small muted">' + s.bookmarks.length + ' saved</span></div><ul class="sl-list">' + bookmarks + '</ul>' +
      '<details class="fold"><summary>Add bookmark</summary><form class="cp-form" data-bookmark-form data-session="' + escHtml(s.id) + '"><label>Kind<select name="kind"><option value="stuck">Stuck</option><option value="good">Good</option><option value="decision">Decision</option><option value="command">Command</option><option value="other">Other</option></select></label><label>Note<input type="text" name="text" placeholder="What is worth remembering here?"></label><div class="action-row"><button type="button" class="btn primary sm" data-bookmark-add>Save bookmark</button><span class="small muted">Works with the local hub.</span></div></form></details></section>';
    root.innerHTML =
      '<div class="hero-lead-card"><div class="lead-kicker"><a class="badge" href="project.html?key=' + encodeURIComponent(s.project) + '">' + escHtml(s.projectName) + '</a> ' + statusHtml(s.status) + (s.archived ? ' <span class="badge neutral">Archived</span>' : '') + '</div>' +
      '<h2 class="lead-title" style="margin-top:8px">' + escHtml(s.title) + '</h2>' +
      '<p class="lead-meta">' + escHtml(fmtDate(s.created)) + (s.updated && s.updated !== s.created ? ' · updated ' + escHtml(fmtDate(s.updated)) : '') + (s.agent ? ' · agent ' + escHtml(s.agent) : '') + (rt && rt.model ? ' · model ' + escHtml(rt.model) : '') + '</p>' +
      parentHtml +
      '<div class="action-row card-actions" style="margin-top:10px"><a class="btn" href="' + escHtml(s.noteHref || ('project.html?key=' + encodeURIComponent(s.project))) + '">' + (s.noteHref ? 'Open note' : 'Open project page') + '</a>' + launchMenu + '<a class="btn" href="brief.html?project=' + encodeURIComponent(s.project) + '&file=' + encodeURIComponent((s.files && s.files[0]) || '') + '&session=' + encodeURIComponent(s.id) + '">Brief me</a><button type="button" class="btn" data-draft-handoff>Draft handoff</button><button type="button" class="btn copy-btn" data-copy="' + escHtml(packText) + '">Copy context pack</button><button type="button" class="btn copy-btn" data-copy="' + escHtml(promptText) + '">Copy resume prompt</button></div></div>' +
      '<div class="sl-grid"><div>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Goal and summary</h2></div>' + (s.goal ? '<p style="margin:4px 0"><strong>Goal:</strong> ' + escHtml(s.goal) + '</p>' : '') + (s.summary && s.summary !== s.goal ? '<p style="margin:4px 0">' + escHtml(s.summary) + '</p>' : '') + (!s.goal && !s.summary ? '<p class="sl-empty">No goal or summary recorded.</p>' : '') + '</section>' +
      checkpointPanel(s) +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Decisions</h2><span class="small muted">' + s.decisions.length + ' recorded</span></div>' + decisions + '</section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Still open</h2><span class="small muted">' + s.pending.length + ' item(s)</span></div>' + pending + '</section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Files touched</h2><span class="small muted">' + s.files.length + ' file(s)</span></div>' + files + '<div class="action-row" style="margin-top:10px"><a class="btn sm" href="project.html?key=' + encodeURIComponent(s.project) + '&tab=files">Open Files and graph</a><a class="btn sm" href="timeline.html?project=' + encodeURIComponent(s.project) + '&q=' + encodeURIComponent(s.title) + '">Search History</a></div></section>' +
      '</div><aside>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Runtime and checklists</h2></div>' + (kpis.length ? '<div class="sl-kpis">' + kpis.join("") + '</div>' + (rt && rt.model ? '<p class="small muted">Agent: ' + escHtml(rt.agent || s.agent || 'unknown') + ' · Model: ' + escHtml(rt.model) + '</p>' : '') : '<p class="sl-empty">No OpenCode runtime metrics recorded for this session (or OpenCode DB enrichment is unavailable).</p>') + '</section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Handoff note</h2></div>' + noteHtml + '</section>' +
      bookmarkPanel +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Related thread</h2></div>' + threads + '</section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Topics</h2></div>' + themes + '</section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Subtask sessions</h2></div>' + children + '</section>' +
      '</aside></div>';
  }
  function pick(updateUrl) {
    const project = projectSel.value || (sessions[0] && sessions[0].project) || "";
    const id = sessionSel.value || ((sessions.find((s) => s.project === project) || {}).id || "");
    if (projectLink) projectLink.href = "project.html?key=" + encodeURIComponent(project);
    if (updateUrl) { setParam("project", project); setParam("id", id); }
    renderSession(sessions.find((s) => s.id === id && s.project === project) || sessions.find((s) => s.id === id) || null);
  }
  const initialProject = qs("project") || (sessions[0] && sessions[0].project) || "";
  const initialId = qs("id") || "";
  projectSel.value = initialProject;
  fillSessions(initialProject, initialId);
  projectSel.addEventListener("change", () => { fillSessions(projectSel.value, ""); pick(true); });
  sessionSel.addEventListener("change", () => pick(true));
  root.addEventListener("click", (ev) => {
    const btn = ev.target.closest ? ev.target.closest("[data-draft-handoff]") : null;
    if (!btn || !activeSession) return;
    ev.preventDefault();
    const s = activeSession;
    const lines = ["# Handoff — " + s.title, "", "- Project: " + s.project + " | " + s.projectName, "- Source session: " + s.id, "- Status: " + (s.status || "unknown"), "", "## Goal", s.goal || s.title, ""];
    if (s.summary && s.summary !== s.goal) lines.push("## Summary", s.summary, "");
    if (s.decisions.length) lines.push("## Decisions", ...s.decisions.map((x) => "- " + x), "");
    if (s.pending.length) lines.push("## Pending", ...s.pending.map((x) => "- " + x), "");
    if (s.files.length) lines.push("## Touched Artifacts", "- Files: " + s.files.join(", "), "");
    if (s.bookmarks.length) lines.push("## Bookmarks", ...s.bookmarks.map((b) => "- [" + b.kind + "] " + b.text), "");
    openCaptureModal({ project: s.project, kind: "handoff", title: s.title, text: lines.join("\\n"), sessionId: s.id });
  });
  document.getElementById("sessionPicker").addEventListener("submit", (ev) => { ev.preventDefault(); fillSessions(projectSel.value, sessionSel.value); pick(true); });
  pick(false);
})();`;

  return hubPage({
    page: "session.html",
    title: "Session lens",
    subtitle: "Everything from one work session: goal, decisions, files, runtime and handoff note",
    body,
    script,
    now,
    gl,
  });
}
