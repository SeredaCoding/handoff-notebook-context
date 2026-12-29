// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 29-12-2026 17:35 | Tipo: criacao | Motivo: Pagina Brief pre-edicao com dead ends, decisoes, sessoes, loops, arquivos e context pack (v0.3.4) | Antes: sem dossie pre-formatura | Depois: brief.html?project=&file=/topic/ com dados do ledger/config e acoes locais

// Hub-native pre-flight Brief page (brief.html?project=...&file=...&topic=...&session=...).

import { scrubAbsolutePaths } from "../common.mjs";
import { hubPage, nameFor, safeJson } from "./base.mjs";

function clean(v) {
  return scrubAbsolutePaths(v == null ? "" : String(v));
}
function cleanList(list) {
  return (Array.isArray(list) ? list : []).map((x) => clean(x)).filter(Boolean);
}

function buildBriefData(gl) {
  const names = gl.projectNames || {};
  const projectName = (key) => clean(names[key] || key);
  const projects = (gl.projects || []).map((p) => ({ key: p.key, name: clean(p.name || projectName(p.key)) }));
  const sessions = (gl.sessions || []).map((s) => ({
    id: String(s.id),
    project: s.project,
    projectName: clean(s.projectName || projectName(s.project)),
    parentId: s.parentId || null,
    title: clean(s.title || "(untitled)"),
    created: Number(s.created) || 0,
    status: s.status || "",
    agent: clean(s.agent || ""),
    goal: clean(s.goal || ""),
    summary: clean(s.summary || ""),
    decisions: cleanList(s.decisions),
    pending: cleanList(s.pending),
    files: cleanList(s.files),
    themes: cleanList(s.themes),
    noteFile: s.noteFile || "",
    sessionHref: `session.html?project=${encodeURIComponent(s.project)}&id=${encodeURIComponent(s.id)}`,
    noteHref: s.noteFile ? `../${s.project}/${s.noteFile}` : "",
  }));
  const notes = (gl.manualNotes || []).map((n) => ({
    project: n.project,
    projectName: clean(n.projectName || projectName(n.project)),
    title: clean(n.title || ""),
    date: Number(n.date) || 0,
    file: n.file,
    href: `../${n.project}/${n.file}`,
    goal: clean(n.goal || ""),
    decisions: cleanList(n.decisions),
    pending: cleanList(n.pending),
    files: cleanList(n.files),
  }));
  const decisions = (gl.decisions || []).map((d) => ({
    id: d.id || "",
    project: d.project,
    projectName: clean(d.projectName || projectName(d.project)),
    text: clean(d.text || ""),
    date: Number(d.date) || 0,
    title: clean(d.title || ""),
    link: d.link || "",
    supersededBy: d.supersededBy ? clean(d.supersededBy) : "",
    supersededAt: Number(d.supersededAt) || 0,
  }));
  const pending = (gl.pending || []).map((p) => ({
    id: p.id || "",
    project: p.project,
    projectName: clean(p.projectName || projectName(p.project)),
    text: clean(p.text || ""),
    date: Number(p.date) || 0,
    title: clean(p.title || ""),
    link: p.link || "",
  }));
  const threads = (gl.threads || []).map((t) => ({
    project: t.project,
    projectName: clean(t.projectName || projectName(t.project)),
    text: clean(t.text || ""),
    category: t.category || "",
    createdAt: Number(t.createdAt) || 0,
    sourceTitle: clean(t.sourceTitle || ""),
    files: cleanList(t.files),
    relatedSessionId: t.relatedSessionId || "",
  }));
  const deadEnds = ((gl.config && gl.config.deadEnds) || []).map((d) => ({
    id: d.id,
    project: d.project,
    projectName: projectName(d.project),
    text: clean(d.text),
    file: clean(d.file || ""),
    sessionId: d.sessionId || "",
    createdAt: Number(d.createdAt) || 0,
  }));
  const checkpoints = (gl.config && gl.config.checkpoints) || {};
  return { generatedAt: Number(gl.now) || Date.now(), projects, sessions, notes, decisions, pending, threads, deadEnds, checkpoints };
}

export function renderBriefPage(gl, { now = gl.now || Date.now() } = {}) {
  const data = buildBriefData(gl);
  const options = data.projects.map((p) => `<option value="${p.key}">${p.name}</option>`).join("");
  const body = `
<div class="callout plain" style="margin-bottom:14px">
  <strong>Brief.</strong> Pre-flight dossier for a project and a file or topic: dead ends, decisions, related sessions, open loops, files and verification commands. Save dead ends when running the local hub (<span class="mono">node hub.mjs serve</span>).
</div>
<form class="toolbar hub-toolbar" id="briefPicker" action="brief.html" method="get">
  <div class="field"><label for="brProject">Project</label><select id="brProject" name="project">${options}</select></div>
  <div class="field grow"><label for="brTopic">File or topic</label><input type="search" id="brTopic" name="file" placeholder="src/app.ts, migration, invoice..."></div>
  <button type="submit" class="btn primary">Build brief</button>
  <a class="btn" id="brProjectLink" href="project.html">Open project page</a>
</form>
<div id="briefRoot" data-now="${now}"><p class="empty-state">Loading brief…</p></div>
<script id="brief-data" type="application/json">${safeJson(data)}</script>`;

  const script = `
(function () {
  const root = document.getElementById("briefRoot");
  const projectSel = document.getElementById("brProject");
  const topicInput = document.getElementById("brTopic");
  const projectLink = document.getElementById("brProjectLink");
  let data = { projects: [], sessions: [], notes: [], decisions: [], pending: [], threads: [], deadEnds: [], checkpoints: {} };
  try { data = JSON.parse((document.getElementById("brief-data") || {}).textContent || "{}"); } catch (e) {}
  const NOW = Number(root && root.dataset.now) || Date.now();
  function categoryText(c) { return c === "retomar" ? "Ready to pick up" : c === "parado" || c === "aguardando" ? "Waiting" : c === "pergunta" ? "Question" : c === "sem-retomada" ? "No follow-up yet" : (c || "Open topic"); }
  function categoryClass(c) { return ["retomar", "aguardando", "pergunta", "parado"].includes(c) ? "cat-" + c : "cat-sem-retomada"; }
  function statusHtml(s) { return s === "done" ? '<span class="badge status-done">Done</span>' : s === "in progress" ? '<span class="badge status-progress">In progress</span>' : s === "blocked" ? '<span class="badge status-blocked">Blocked</span>' : ""; }
  function matches(value, q) { return !q || norm(value || "").includes(q); }
  function contextPack(project, projectName, q, sections) {
    const lines = ["# Brief — " + projectName, "", "- Project: " + projectName + " (" + project + ")", "- Context: " + (q || "project overview"), "- Generated: " + fmtDate(NOW), ""];
    if (sections.decisions.length) { lines.push("## Decisions", ""); for (const d of sections.decisions) lines.push("- " + d.text + (d.supersededBy ? " (superseded by: " + d.supersededBy + ")" : ""));
      lines.push(""); }
    if (sections.deadEnds.length) { lines.push("## Do not repeat (dead ends)", ""); for (const d of sections.deadEnds) lines.push("- " + d.text + (d.file ? " (" + d.file + ")" : "")); lines.push(""); }
    if (sections.pending.length) { lines.push("## Open items", ""); for (const p of sections.pending) lines.push("- " + p.text); lines.push(""); }
    if (sections.threads.length) { lines.push("## Open topics", ""); for (const t of sections.threads) lines.push("- " + t.text + " (" + categoryText(t.category) + ")"); lines.push(""); }
    if (sections.sessions.length) { lines.push("## Related sessions", ""); for (const s of sections.sessions.slice(0, 8)) lines.push("- " + fmtDate(s.created) + " — " + s.title + " (" + s.projectName + ")"); lines.push(""); }
    if (sections.files.length) { lines.push("## Files", ""); for (const f of sections.files) lines.push("- " + f); lines.push(""); }
    const cp = data.checkpoints[project];
    if (cp) { lines.push("## Checkpoint", ""); if (cp.file) lines.push("- File: " + cp.file + (cp.line ? ":" + cp.line : "")); if (cp.command) lines.push("- Last command: " + cp.command); if (cp.checks) lines.push("- Checks: " + cp.checks); if (cp.nextStep) lines.push("- Next step: " + cp.nextStep); lines.push(""); }
    lines.push("## Verification", "", "- Verify current git status, relevant notes, and branch claims before editing.", "- Re-read dead ends and superseded decisions before repeating an approach.");
    return lines.join("\\n");
  }
  function render() {
    const project = projectSel.value || (data.projects[0] && data.projects[0].key) || "";
    const qRaw = topicInput.value.trim();
    const q = norm(qRaw);
    if (projectLink) projectLink.href = "project.html?key=" + encodeURIComponent(project);
    const pName = (data.projects.find((p) => p.key === project) || {}).name || project;
    const sessions = data.sessions.filter((s) => s.project === project && matches([s.title, s.goal, s.summary, s.decisions.join(" "), s.pending.join(" "), s.files.join(" "), s.themes.join(" ")].join(" "), q)).sort((a, b) => b.created - a.created);
    const notes = data.notes.filter((n) => n.project === project && matches([n.title, n.goal, n.files.join(" "), n.decisions.join(" ")].join(" "), q)).sort((a, b) => b.date - a.date);
    const decisions = data.decisions.filter((d) => d.project === project && matches([d.text, d.title].join(" "), q)).sort((a, b) => b.date - a.date);
    const pending = data.pending.filter((p) => p.project === project && matches([p.text, p.title].join(" "), q)).sort((a, b) => b.date - a.date);
    const threads = data.threads.filter((t) => t.project === project && matches([t.text, t.sourceTitle, (t.files || []).join(" ")].join(" "), q)).sort((a, b) => b.createdAt - a.createdAt);
    const deadEnds = data.deadEnds.filter((d) => d.project === project && (matches([d.text, d.file].join(" "), q) || !q));
    const fileSet = new Set();
    for (const s of sessions) for (const f of s.files || []) if (matches(f, q) || !q) fileSet.add(f);
    for (const n of notes) for (const f of n.files || []) if (matches(f, q) || !q) fileSet.add(f);
    for (const d of deadEnds) if (d.file) fileSet.add(d.file);
    const files = [...fileSet].sort();
    const cp = data.checkpoints[project] || null;
    const pack = contextPack(project, pName, qRaw, { sessions, notes, decisions, pending, threads, deadEnds, files });
    const sessionParam = qs("session");
    const linkedSession = sessionParam ? data.sessions.find((s) => s.id === sessionParam) : (sessions[0] || null);
    const riskList = deadEnds.length
      ? deadEnds.map((d) => '<li><span class="badge cat-sem-retomada">Dead end</span> ' + escHtml(d.text) + (d.file ? ' <span class="chip mono neutral">' + escHtml(d.file) + '</span>' : '') + ' <button type="button" class="btn sm" data-deadend-dismiss data-key="' + escHtml(project) + '" data-id="' + escHtml(d.id) + '">Dismiss</button></li>').join("")
      : '<li class="muted">No dead ends recorded for this context.</li>';
    const decisionList = decisions.length
      ? decisions.slice(0, 12).map((d) => '<li>' + (d.supersededBy ? '<span class="badge neutral">Superseded</span> ' : '') + '<span' + (d.supersededBy ? ' style="text-decoration:line-through"' : '') + '>' + escHtml(d.text) + '</span>' + (d.supersededBy ? ' <span class="small muted">→ ' + escHtml(d.supersededBy) + '</span>' : '') + ' <span class="small muted">· ' + escHtml(d.title) + '</span> ' + (d.supersededBy ? '<button type="button" class="btn sm" data-decision-restore data-id="' + escHtml(d.id) + '">Restore</button>' : '<button type="button" class="btn sm" data-decision-supersede data-id="' + escHtml(d.id) + '">Supersede</button>') + '</li>').join("")
      : '<li class="muted">No decisions match this context.</li>';
    const sessionList = sessions.length
      ? sessions.slice(0, 10).map((s) => '<li>' + statusHtml(s.status) + ' <a href="' + escHtml(s.sessionHref) + '">' + escHtml(s.title) + '</a> <span class="small muted">· ' + escHtml(fmtDate(s.created)) + '</span>' + (s.summary ? '<div class="small muted">' + escHtml(s.summary.slice(0, 220)) + '</div>' : '') + '</li>').join("")
      : '<li class="muted">No related sessions found.</li>';
    const pendingList = pending.length
      ? pending.slice(0, 10).map((p) => '<li>' + escHtml(p.text) + ' <span class="small muted">· ' + escHtml(p.title) + '</span> <a class="small" href="' + escHtml(p.link) + '">Open note</a></li>').join("")
      : '<li class="muted">No open items match this context.</li>';
    const threadList = threads.length
      ? threads.slice(0, 8).map((t) => '<li><span class="badge ' + categoryClass(t.category) + '">' + escHtml(categoryText(t.category)) + '</span> ' + escHtml(t.text) + ' <span class="small muted">· ' + escHtml(t.sourceTitle) + '</span>' + (t.relatedSessionId ? ' <a class="small" href="session.html?project=' + encodeURIComponent(t.project) + '&id=' + encodeURIComponent(t.relatedSessionId) + '">Open session lens</a>' : '') + '</li>').join("")
      : '<li class="muted">No open topics match this context.</li>';
    const fileList = files.length ? files.slice(0, 30).map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>').join("") : '<span class="muted small">No files matched this context.</span>';
    const cpHtml = cp
      ? '<div class="cp-grid">' + (cp.file ? '<div class="cp-field"><div class="l">File</div><div class="v mono">' + escHtml(cp.file) + (cp.line ? ':' + cp.line : '') + '</div></div>' : '') + (cp.command ? '<div class="cp-field"><div class="l">Last command</div><div class="v mono">' + escHtml(cp.command) + '</div></div>' : '') + (cp.checks ? '<div class="cp-field"><div class="l">Checks</div><div class="v">' + escHtml(cp.checks) + '</div></div>' : '') + (cp.nextStep ? '<div class="cp-field"><div class="l">Next step</div><div class="v">' + escHtml(cp.nextStep) + '</div></div>' : '') + '</div>'
      : '<p class="small muted" style="margin:4px 0 0">No checkpoint saved for this project yet. Save one from a session lens.</p>';
    root.innerHTML =
      '<div class="hero-lead-card"><div class="lead-kicker"><span class="badge">Brief</span> <span class="badge">' + escHtml(pName) + '</span>' + (qRaw ? ' <span class="badge accent">' + escHtml(qRaw) + '</span>' : '') + '</div>' +
      '<h2 class="lead-title" style="margin-top:8px">Pre-flight brief' + (qRaw ? ' for ' + escHtml(qRaw) : '') + '</h2>' +
      '<p class="lead-meta">' + escHtml(pName) + ' · ' + sessions.length + ' session(s) · ' + decisions.length + ' decision(s) · ' + deadEnds.length + ' dead end(s) · ' + (pending.length + threads.length) + ' open loop(s)</p>' +
      '<div class="action-row card-actions"><button type="button" class="btn primary" data-copy="' + escHtml(pack) + '">Copy context pack</button>' + (linkedSession ? '<a class="btn" href="' + escHtml(linkedSession.sessionHref) + '">Open session lens</a>' : '') + '<a class="btn" href="project.html?key=' + encodeURIComponent(project) + '">Open project</a>' + '<button type="button" class="btn" data-print>Print</button></div></div>' +
      '<div class="sl-grid"><div>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Risks and dead ends</h2><span class="small muted">' + deadEnds.length + ' recorded</span></div><ul class="sl-list">' + riskList + '</ul>' +
      '<details class="fold"><summary>Add dead end</summary><form class="cp-form" data-deadend-form data-project="' + escHtml(project) + '"><label>What should not be repeated?<input type="text" name="text" placeholder="Tried approach X; it breaks Y"></label><label>File (optional)<input type="text" name="file" value="' + escHtml(qRaw) + '"></label><div class="action-row"><button type="button" class="btn primary sm" data-deadend-add>Save dead end</button><span class="small muted">Works with the local hub.</span></div></form></details></section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Decisions</h2><span class="small muted">' + decisions.length + ' match(es)</span></div><ul class="sl-list">' + decisionList + '</ul></section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Related sessions</h2><span class="small muted">' + sessions.length + ' session(s)</span></div><ul class="sl-list">' + sessionList + '</ul></section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Handoff notes</h2><span class="small muted">' + notes.length + ' note(s)</span></div>' + (notes.length ? '<ul class="sl-list">' + notes.slice(0, 8).map((n) => '<li><a href="' + escHtml(n.href) + '">' + escHtml(n.title) + '</a> <span class="small muted">· ' + escHtml(fmtDate(n.date)) + '</span></li>').join("") + '</ul>' : '<p class="sl-empty">No handoff notes matched.</p>') + '</section>' +
      '</div><aside>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Open loops</h2></div><p class="small muted" style="margin:4px 0 2px">Open items</p><ul class="sl-list">' + pendingList + '</ul><p class="small muted" style="margin:10px 0 2px">Open topics</p><ul class="sl-list">' + threadList + '</ul></section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Files</h2><span class="small muted">' + files.length + '</span></div><div class="sl-file-grid">' + fileList + '</div></section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Resume checkpoint</h2></div>' + cpHtml + '</section>' +
      '<section class="section-card sl-panel"><div class="hub-section-head" style="margin-top:0"><h2>Verification commands</h2></div><p class="small muted" style="margin:4px 0 2px">' + (cp && cp.command ? 'Last command: <span class="mono">' + escHtml(cp.command) + '</span>' : 'No command recorded in checkpoint.') + '</p><p class="small">Verify current git status, relevant notes, and branch claims before editing. Re-read dead ends and superseded decisions before repeating an approach.</p></section>' +
      '</aside></div>';
  }
  const initialProject = qs("project") || (data.projects[0] && data.projects[0].key) || "";
  if (projectSel) projectSel.value = initialProject;
  if (topicInput) topicInput.value = qs("file") || qs("topic") || "";
  if (projectSel) projectSel.addEventListener("change", render);
  document.getElementById("briefPicker").addEventListener("submit", (ev) => { ev.preventDefault(); setParam("project", projectSel.value); setParam("file", topicInput.value.trim()); if (qs("session")) setParam("session", ""); render(); });
  if (topicInput) topicInput.addEventListener("input", debounce(render, 180));
  render();
})();`;

  return hubPage({
    page: "brief.html",
    title: "Brief",
    subtitle: "Pre-flight dossier for a project, file or topic",
    body,
    script,
    now,
    gl,
  });
}

export { buildBriefData };
