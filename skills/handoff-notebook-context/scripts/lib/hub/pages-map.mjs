// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 29-12-2026 18:35 | Tipo: criacao | Motivo: Pagina Map de impacto por arquivo/projeto com sessoes, claims, threads e active only (v0.3.7) | Antes: somente grafo de relacoes | Depois: map.html / impact explorer com filtro de projeto/busca/active-only e links para brief/history/files

// Hub-native Map / impact explorer (map.html): where files and projects overlap with activity.

import { scrubAbsolutePaths } from "../common.mjs";
import { badge, esc, hubPage, nameFor, safeJson, statusBadge, timeTag } from "./base.mjs";

function clean(v) {
  return scrubAbsolutePaths(v == null ? "" : String(v));
}

function buildMapData(gl, now) {
  const names = gl.projectNames || {};
  const files = new Map();
  const touch = (project, rawPath, kind, date) => {
    const path = clean(rawPath);
    if (!path) return;
    if (!files.has(path)) files.set(path, { path, projects: new Map(), touches: 0, sessions: 0, notes: 0, threads: 0, lastAt: 0 });
    const entry = files.get(path);
    entry.touches++;
    if (kind === "session") entry.sessions++;
    else if (kind === "note") entry.notes++;
    else if (kind === "thread") entry.threads++;
    entry.lastAt = Math.max(entry.lastAt, Number(date) || 0);
    if (!entry.projects.has(project)) entry.projects.set(project, { key: project, name: clean(names[project] || project), touches: 0, sessions: 0, notes: 0, threads: 0, lastAt: 0 });
    const p = entry.projects.get(project);
    p.touches++;
    if (kind === "session") p.sessions++;
    else if (kind === "note") p.notes++;
    else if (kind === "thread") p.threads++;
    p.lastAt = Math.max(p.lastAt, Number(date) || 0);
  };
  for (const s of gl.sessions || []) for (const f of s.files || []) touch(s.project, f, "session", s.created);
  for (const n of gl.manualNotes || []) for (const f of n.files || []) touch(n.project, f, "note", n.date);
  for (const t of gl.threads || []) for (const f of t.files || []) touch(t.project, f, "thread", t.createdAt);
  const projectStats = (gl.projects || []).map((p) => {
    const claims = (gl.claims || []).filter((c) => c.project === p.key && c.state !== "done");
    return {
      key: p.key,
      name: clean(p.name || nameFor(gl, p.key)),
      status: p.status || "",
      sessions: p.counts.sessions || 0,
      notes: p.counts.notes || 0,
      files: (p.counts.files || 0) || 0,
      claimsOpen: claims.filter((c) => c.state === "open").length,
      claimsExpired: claims.filter((c) => c.state === "expired").length,
      threads: p.counts.threads || 0,
      lastActivityAt: Number(p.lastActivityAt) || 0,
      active: p.status === "active",
    };
  }).sort((a, b) => b.lastActivityAt - a.lastActivityAt);
  const activeProjects = new Set(projectStats.filter((p) => p.status === "active").map((p) => p.key));
  const fileList = [...files.values()]
    .map((f) => {
      const projects = [...f.projects.values()].sort((a, b) => b.touches - a.touches || a.name.localeCompare(b.name));
      const recent = now - Number(f.lastAt || 0) <= 30 * 86400000;
      return { path: f.path, projects, touches: f.touches, sessions: f.sessions, notes: f.notes, threads: f.threads, lastAt: f.lastAt, active: recent || projects.some((p) => activeProjects.has(p.key)) };
    })
    .sort((a, b) => b.touches - a.touches || b.lastAt - a.lastAt || a.path.localeCompare(b.path))
    .slice(0, 400);
  const deadEnds = ((gl.config && gl.config.deadEnds) || []).map((d) => ({ project: d.project, file: clean(d.file), text: clean(d.text) }));
  const filesWithRisks = fileList.map((f) => ({ ...f, deadEnds: deadEnds.filter((d) => d.file && (d.file === f.path || f.path.endsWith(d.file))).length }));
  return { generatedAt: Number(now) || Date.now(), files: filesWithRisks, projects: projectStats };
}

function fileCard(f, now) {
  const top = f.projects[0] || { key: "", name: "" };
  const projectChips = f.projects.slice(0, 6).map((p) => `<a class="badge" href="project.html?key=${encodeURIComponent(p.key)}">${esc(p.name)} · ${p.touches}</a>`).join(" ");
  return `<article class="event-card" data-file="${esc(f.path)}" data-projects="${esc(f.projects.map((p) => p.key).join(","))}" data-active="${f.active ? "1" : "0"}">
    <div class="meta"><span class="badge type-file">File</span>${f.deadEnds ? badge(`${f.deadEnds} dead end(s)`, "cat-sem-retomada") : ""}<span class="small muted">${f.touches} touch(es) · ${f.sessions} session(s) · ${f.notes} note(s)${f.threads ? ` · ${f.threads} thread(s)` : ""} · last ${timeTag(f.lastAt, now)}</span></div>
    <div class="mono" style="font-size:13px;font-weight:600;margin:4px 0">${esc(f.path)}</div>
    <div class="chips">${projectChips}</div>
    <div class="action-row" style="margin-top:8px">${top.key ? `<a class="btn sm primary" href="brief.html?project=${encodeURIComponent(top.key)}&file=${encodeURIComponent(f.path)}">Brief me</a><a class="btn sm" href="timeline.html?project=${encodeURIComponent(top.key)}&q=${encodeURIComponent(f.path)}">Search History</a><a class="btn sm" href="project.html?key=${encodeURIComponent(top.key)}&tab=files">Open Files graph</a>` : ""}<button type="button" class="btn sm" data-copy="${esc(f.path)}">Copy path</button></div>
  </article>`;
}

function projectCard(p, now) {
  return `<article class="section-card" data-map-project="${esc(p.key)}" data-status="${esc(p.status)}">
    <div class="meta-row">${statusBadge(p.status, null, now)}<a class="badge" href="project.html?key=${encodeURIComponent(p.key)}">${esc(p.name)}</a></div>
    <div class="kv-grid" style="margin-top:8px"><div class="kv"><div class="n">${p.sessions}</div><div class="l">sessions</div></div><div class="kv"><div class="n">${p.notes}</div><div class="l">notes</div></div><div class="kv"><div class="n">${p.claimsOpen + p.claimsExpired}</div><div class="l">active/expired edits</div></div><div class="kv"><div class="n">${p.threads}</div><div class="l">open topics</div></div></div>
    <div class="action-row" style="margin-top:8px"><a class="btn sm" href="project.html?key=${encodeURIComponent(p.key)}&tab=files">Files and graph</a><a class="btn sm" href="brief.html?project=${encodeURIComponent(p.key)}">Brief me</a></div>
  </article>`;
}

export function renderMapPage(gl, { now = gl.now || Date.now() } = {}) {
  const data = buildMapData(gl, now);
  const preview = data.files.slice(0, 20).map((f) => fileCard(f, now)).join("");
  const projectOptions = data.projects.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("");
  const projectPreview = data.projects.slice(0, 12).map((p) => projectCard(p, now)).join("");
  const body = `
<div class="callout plain" style="margin-bottom:14px">
  <strong>Impact map.</strong> Where files and projects overlap: touches, sessions, notes, active edits, open topics and dead ends. Use it before editing a shared file or starting a refactor.
</div>
<form class="toolbar hub-toolbar" id="mapToolbar" action="map.html" method="get">
  <div class="field grow"><label for="mapQ">Find a file or folder</label><input type="search" id="mapQ" placeholder="src/app.ts, migrations, docs..."></div>
  <div class="field"><label for="mapProject">Project</label><select id="mapProject"><option value="">All projects</option>${projectOptions}</select></div>
  <label class="check"><input type="checkbox" id="mapActiveOnly"> Active only</label>
  <button type="button" class="btn" id="mapClear" disabled>Clear filters</button>
  <span class="result-count" id="mapCount">${data.files.length} file(s) · ${data.projects.length} project(s)</span>
</form>
<div id="mapFiles">${preview || '<p class="empty-state">No files recorded yet. File impact appears after sessions or handoff notes list touched files.</p>'}</div>
<div class="hub-section-head"><h2>Projects in motion</h2><span class="small muted">${data.projects.filter((p) => p.claimsOpen || p.claimsExpired).length} with active edits</span></div>
<div class="hub-grid" id="mapProjects">${projectPreview || '<p class="empty-state">No projects yet.</p>'}</div>
<script id="map-data" type="application/json">${safeJson(data)}</script>`;

  const script = `
(function () {
  const root = document.getElementById("mapFiles");
  const data = JSON.parse((document.getElementById("map-data") || {}).textContent || '{"files":[],"projects":[]}');
  const qInput = document.getElementById("mapQ");
  const projectSel = document.getElementById("mapProject");
  const activeOnly = document.getElementById("mapActiveOnly");
  const clearBtn = document.getElementById("mapClear");
  const count = document.getElementById("mapCount");
  const NOW = Number(data.generatedAt) || Date.now();
  function kindBadge(f) { return f.deadEnds ? '<span class="badge cat-sem-retomada">' + f.deadEnds + ' dead end(s)</span>' : ''; }
  function cardHtml(f) {
    const top = f.projects[0] || { key: "", name: "" };
    const chips = f.projects.slice(0, 6).map((p) => '<a class="badge" href="project.html?key=' + encodeURIComponent(p.key) + '">' + escHtml(p.name) + ' · ' + p.touches + '</a>').join(" ");
    return '<article class="event-card" data-file="' + escHtml(f.path) + '">' +
      '<div class="meta"><span class="badge type-file">File</span>' + kindBadge(f) + '<span class="small muted">' + f.touches + ' touch(es) · ' + f.sessions + ' session(s) · ' + f.notes + ' note(s)' + (f.threads ? ' · ' + f.threads + ' thread(s)' : '') + ' · last ' + escHtml(timeAgo(f.lastAt)) + '</span></div>' +
      '<div class="mono" style="font-size:13px;font-weight:600;margin:4px 0">' + escHtml(f.path) + '</div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="action-row" style="margin-top:8px">' + (top.key ? '<a class="btn sm primary" href="brief.html?project=' + encodeURIComponent(top.key) + '&file=' + encodeURIComponent(f.path) + '">Brief me</a><a class="btn sm" href="timeline.html?project=' + encodeURIComponent(top.key) + '&q=' + encodeURIComponent(f.path) + '">Search History</a><a class="btn sm" href="project.html?key=' + encodeURIComponent(top.key) + '&tab=files">Open Files graph</a>' : '') + '<button type="button" class="btn sm" data-copy="' + escHtml(f.path) + '">Copy path</button></div></article>';
  }
  function apply(updateUrl) {
    const q = qInput.value.trim().toLowerCase();
    const project = projectSel.value;
    const active = activeOnly.checked;
    if (updateUrl) { setParam("q", q); setParam("project", project); setParam("active", active ? "1" : ""); }
    if (clearBtn) clearBtn.disabled = !(q || project || active);
    const matched = data.files.filter((f) => {
      if (project && !f.projects.some((p) => p.key === project)) return false;
      if (active && !f.active) return false;
      if (q && !(f.path.toLowerCase().includes(q) || f.projects.some((p) => p.name.toLowerCase().includes(q)))) return false;
      return true;
    });
    root.innerHTML = matched.length ? matched.slice(0, 80).map(cardHtml).join("") : '<p class="empty-state">No files matched these filters. Try clearing a filter or a shorter path.</p>';
    count.textContent = matched.length + ' file(s) · ' + data.projects.length + ' project(s)' + (matched.length > 80 ? ' (showing 80)' : '');
  }
  qInput.value = qs("q");
  projectSel.value = qs("project");
  activeOnly.checked = qs("active") === "1";
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  projectSel.addEventListener("change", () => apply(true));
  activeOnly.addEventListener("change", () => apply(true));
  document.getElementById("mapClear").addEventListener("click", () => { qInput.value = ""; projectSel.value = ""; activeOnly.checked = false; apply(true); });
  document.getElementById("mapToolbar").addEventListener("submit", (ev) => { ev.preventDefault(); apply(true); });
  apply(false);
})();`;

  return hubPage({
    page: "map.html",
    title: "Impact map",
    subtitle: "Where files and projects overlap: touches, sessions, notes, active edits, topics and dead ends",
    body,
    script,
    now,
    gl,
  });
}
