// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 13:31 | Tipo: criacao | Motivo: History mais leve e interativa (v1.3.0) | Antes: todos os eventos no HTML (2MB) | Depois: preview + JSON compacto, filtros por tipo/status, subtasks, mes e densidade

// Plain-English History page with compact data and client-side rendering.

import { scrubAbsolutePaths } from "../common.mjs";
import { stackedBars } from "../charts.mjs";
import { badge, DAY_MS, esc, hubPage, localIsoWeek, nameFor, PALETTE, safeJson, taskStatusBadge, timeTag } from "./base.mjs";

function collectEvents(gl) {
  const events = [];
  for (const s of gl.sessions || []) {
    const kind = s.parentId ? "subagent" : "session";
    events.push({
      type: "session",
      kind,
      project: s.project,
      projectName: s.projectName || nameFor(gl, s.project),
      date: s.created,
      title: s.title,
      status: s.status,
      summary: s.summary || s.goal,
      href: s.noteFile ? `../${s.project}/${s.noteFile}` : `project.html?key=${encodeURIComponent(s.project)}`,
      themes: s.themes || [],
      files: s.files || [],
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
    });
  }
  events.sort((a, b) => b.date - a.date || a.title.localeCompare(b.title));
  return events;
}

function kindText(kind) {
  return kind === "manual" ? "Handoff note" : kind === "subagent" ? "Subtask" : "Work session";
}

function eventCardServer(gl, e, now) {
  const cls = e.kind === "manual" ? "manual" : e.kind === "subagent" ? "child" : "session-root";
  const text = kindText(e.kind);
  const chips = [...(e.themes || []).slice(0, 4).map((t) => `<span class="chip">${esc(t)}</span>`), ...(e.files || []).slice(0, 3).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`)].join("");
  return `<article class="event-card ${cls}" data-project="${esc(e.project)}" data-week="${esc(localIsoWeek(e.date))}" data-date="${e.date}" data-kind="${esc(e.kind)}">
    <div class="meta">
      <span class="when small muted">${timeTag(e.date, now)}</span>
      ${badge(text, e.kind === "manual" ? "kind-manual" : e.kind === "subagent" ? "neutral" : "kind-retro")}
      <a class="badge" href="project.html?key=${encodeURIComponent(e.project)}">${esc(e.projectName)}</a>
      ${taskStatusBadge(e.status)}
      <h3><a href="${esc(e.href)}">${esc(e.title)}</a></h3>
    </div>
    ${e.summary ? `<p class="excerpt">${esc(e.summary)}</p>` : ""}
    ${chips ? `<div class="chips">${chips}</div>` : ""}
  </article>`;
}

function sanitizeEvent(e) {
  return {
    ...e,
    projectName: scrubAbsolutePaths(e.projectName || ""),
    title: scrubAbsolutePaths(e.title || ""),
    summary: scrubAbsolutePaths(e.summary || ""),
    href: e.href,
    themes: (e.themes || []).map((x) => scrubAbsolutePaths(x)),
    files: (e.files || []).map((x) => scrubAbsolutePaths(x)),
  };
}

function renderTimelinePage(gl, { now = gl.now || Date.now() } = {}) {
  const events = collectEvents(gl);
  const projects = gl.projects || [];
  const projectOptions = projects.map((p) => ({ key: p.key, name: p.name || nameFor(gl, p.key) })).sort((a, b) => a.name.localeCompare(b.name));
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
  const chartWeeks = [...weekCounts.keys()].sort().slice(-26);
  const topProjects = [...projectTotals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([k]) => k);
  const hasOthers = [...projectTotals.keys()].some((k) => !topProjects.includes(k));
  const series = topProjects.map((k, i) => ({ key: k, label: nameFor(gl, k), color: PALETTE[i % PALETTE.length] }));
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
    return { key: week, label: week.slice(5), values, href: `timeline.html?week=${encodeURIComponent(week)}`, title: `${week}: ${w.total} update(s) - click to show this week` };
  });
  const chartHtml = chartRows.length
    ? stackedBars({ rows: chartRows, series, width: 1000, height: 230, ariaLabel: "Work by week and project", legend: true })
    : '<p class="empty-state">No history to show yet. Work sessions and handoff notes will appear here.</p>';
  const weeksDesc = [...weekCounts.keys()].sort().reverse();
  const preview = events.slice(0, 40).map((e) => eventCardServer(gl, e, now)).join("\n");
  const compactEvents = events.map(sanitizeEvent);

  const body = `
<div class="chart-panel">
  <h2>Work by week and project</h2>
  <p class="hint">Each bar is one week. Click a bar to show only that week below. ${events.length} update(s) in total.</p>
  ${chartHtml}
</div>

<form class="toolbar hub-toolbar timeline-controls" id="timelineToolbar" action="timeline.html" method="get">
  <div class="field"><label for="tlProject">Project</label><select id="tlProject"><option value="">All projects</option>${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}</select></div>
  <div class="field"><label for="tlWeek">Week</label><select id="tlWeek"><option value="">Any week</option>${weeksDesc.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join("")}</select></div>
  <div class="field"><label for="tlKind">Type</label><select id="tlKind"><option value="">All types</option><option value="session">Work sessions</option><option value="manual">Handoff notes</option><option value="subagent">Subtasks</option></select></div>
  <div class="field"><label for="tlStatus">Status</label><select id="tlStatus"><option value="">Any status</option><option value="done">Done</option><option value="in progress">In progress</option><option value="blocked">Blocked</option></select></div>
  <div class="field"><label for="tlPeriod">Time range</label><select id="tlPeriod"><option value="">Any time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 365 days</option></select></div>
  <div class="field"><label for="tlQ">Text search</label><input type="search" id="tlQ" placeholder="Title, summary, topic, file"></div>
  <label class="check" title="Hide subtask rows"><input type="checkbox" id="tlHideSubtasks"> Hide subtasks</label>
  <label class="check" title="Use compact rows"><input type="checkbox" id="tlCompact"> Compact rows</label>
  <button type="button" class="btn" id="tlClear">Clear filters</button>
  <span class="result-count" id="tlCount">${events.length} update(s)</span>
</form>
<div class="filter-chips" id="tlChips" aria-label="Active filters"></div>

<div id="tlList" data-now="${now}">
  ${preview || '<p class="empty-state">No updates recorded yet.</p>'}
</div>
<div class="load-more"><button type="button" class="btn" id="tlMore" hidden>Show more</button></div>
<script id="timeline-events" type="application/json">${safeJson(compactEvents)}</script>`;

  const script = `
(function () {
  const list = document.getElementById("tlList");
  const store = document.getElementById("timeline-events");
  let events = [];
  try { events = JSON.parse(store.textContent || "[]"); } catch (e) { events = []; }
  const projectSel = document.getElementById("tlProject");
  const weekSel = document.getElementById("tlWeek");
  const kindSel = document.getElementById("tlKind");
  const statusSel = document.getElementById("tlStatus");
  const periodSel = document.getElementById("tlPeriod");
  const qInput = document.getElementById("tlQ");
  const hideSub = document.getElementById("tlHideSubtasks");
  const compact = document.getElementById("tlCompact");
  const count = document.getElementById("tlCount");
  const more = document.getElementById("tlMore");
  const chips = document.getElementById("tlChips");
  const NOW = Number(list.dataset.now) || Date.now();
  const PAGE = 40;
  let shown = PAGE;
  function isoWeek(ms) {
    const d = new Date(Number(ms));
    const day = (d.getDay() + 6) % 7;
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - day + 3);
    const firstThursday = new Date(d.getFullYear(), 0, 4);
    const fday = (firstThursday.getDay() + 6) % 7;
    firstThursday.setHours(0, 0, 0, 0);
    firstThursday.setDate(firstThursday.getDate() - fday + 3);
    const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
    return d.getFullYear() + "-W" + String(week).padStart(2, "0");
  }
  function kindLabel(kind) { return kind === "manual" ? "Handoff note" : kind === "subagent" ? "Subtask" : "Work session"; }
  function kindClass(kind) { return kind === "manual" ? "kind-manual" : kind === "subagent" ? "neutral" : "kind-retro"; }
  function statusHtml(status) {
    if (!status || status === "unknown") return "";
    if (status === "done") return '<span class="badge status-done">Done</span>';
    if (status === "in progress") return '<span class="badge status-progress">In progress</span>';
    if (status === "blocked") return '<span class="badge status-blocked">Blocked</span>';
    return '<span class="badge neutral">' + escHtml(status) + '</span>';
  }
  function cardHtml(e) {
    const cls = e.kind === "manual" ? "manual" : e.kind === "subagent" ? "child" : "session-root";
    const label = kindLabel(e.kind);
    const chipsHtml = (e.themes || []).slice(0, 4).map((t) => '<span class="chip">' + escHtml(t) + '</span>').concat((e.files || []).slice(0, 3).map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>')).join("");
    const iso = new Date(e.date).toISOString();
    return '<article class="event-card ' + cls + '">' +
      '<div class="meta">' +
      '<span class="when small muted"><time datetime="' + escHtml(iso) + '" title="' + escHtml(fmtDate(e.date)) + '">' + escHtml(timeAgo(e.date)) + '</time></span>' +
      '<span class="badge ' + kindClass(e.kind) + '">' + escHtml(label) + '</span>' +
      '<a class="badge" href="project.html?key=' + encodeURIComponent(e.project) + '">' + escHtml(e.projectName) + '</a>' +
      statusHtml(e.status) +
      '<h3><a href="' + escHtml(e.href) + '">' + escHtml(e.title) + '</a></h3>' +
      '</div>' +
      (e.summary ? '<p class="excerpt">' + escHtml(e.summary) + '</p>' : '') +
      (chipsHtml ? '<div class="chips">' + chipsHtml + '</div>' : '') +
      '</article>';
  }
  function monthLabel(ms) {
    return new Date(Number(ms)).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }
  function apply(updateUrl, keepPage) {
    const project = projectSel.value;
    const week = weekSel.value;
    const kind = kindSel.value;
    const status = statusSel.value;
    const period = periodSel.value;
    const q = qInput.value.trim().toLowerCase();
    const hide = hideSub.checked;
    if (updateUrl) { setParam("project", project); setParam("week", week); setParam("kind", kind); setParam("status", status); setParam("period", period); setParam("q", q); }
    if (!keepPage) shown = PAGE;
    const cutoff = period ? NOW - Number(period) * 86400000 : null;
    const matched = events.filter((e) => {
      if (project && e.project !== project) return false;
      if (week && isoWeek(e.date) !== week) return false;
      if (kind && e.kind !== kind) return false;
      if (status && e.status !== status) return false;
      if (hide && e.kind === "subagent") return false;
      if (cutoff != null && e.date < cutoff) return false;
      if (q) {
        const hay = norm([e.project, e.projectName, e.title, e.summary, kindLabel(e.kind)].concat(e.themes || [], e.files || []).join(" "));
        if (!hay.includes(norm(q))) return false;
      }
      return true;
    });
    const slice = matched.slice(0, shown);
    list.className = compact.checked ? "event-list compact" : "event-list";
    if (!slice.length) {
      list.innerHTML = '<p class="empty-state">No updates matched these filters. Try clearing a filter or choosing a wider time range.</p>';
    } else {
      let html = "";
      let lastMonth = "";
      for (const e of slice) {
        const ml = monthLabel(e.date);
        if (ml !== lastMonth) { html += '<div class="month-head">' + escHtml(ml) + '</div>'; lastMonth = ml; }
        html += cardHtml(e);
      }
      list.innerHTML = html;
    }
    count.textContent = matched.length + " update(s)" + (matched.length > shown ? " (showing " + shown + ")" : "");
    more.hidden = matched.length <= shown;
    renderFilterChips(chips, [
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Week", value: week, text: week, clear: () => { weekSel.value = ""; apply(true); } },
      { label: "Type", value: kind, text: kindSel.options[kindSel.selectedIndex].text, clear: () => { kindSel.value = ""; apply(true); } },
      { label: "Status", value: status, text: statusSel.options[statusSel.selectedIndex].text, clear: () => { statusSel.value = ""; apply(true); } },
      { label: "Time range", value: period, text: periodSel.options[periodSel.selectedIndex].text, clear: () => { periodSel.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
      { label: "Subtasks", value: hide ? "1" : "", text: "hidden", clear: () => { hideSub.checked = false; apply(true); } },
    ]);
  }
  projectSel.value = qs("project");
  weekSel.value = qs("week");
  kindSel.value = qs("kind");
  statusSel.value = qs("status");
  periodSel.value = qs("period");
  qInput.value = qs("q");
  try { compact.checked = localStorage.getItem("hubTimelineCompact") === "1"; } catch (e) {}
  for (const el of [projectSel, weekSel, kindSel, statusSel, periodSel, hideSub, compact]) el.addEventListener("change", () => {
    if (el === compact) { try { localStorage.setItem("hubTimelineCompact", compact.checked ? "1" : "0"); } catch (e) {} }
    apply(true);
  });
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("tlClear").addEventListener("click", () => {
    projectSel.value = ""; weekSel.value = ""; kindSel.value = ""; statusSel.value = ""; periodSel.value = ""; qInput.value = ""; hideSub.checked = false;
    apply(true);
  });
  more.addEventListener("click", () => { shown += PAGE; apply(false, true); });
  document.getElementById("timelineToolbar").addEventListener("submit", (ev) => { ev.preventDefault(); apply(true); });
  apply(false, true);
})();`;

  return hubPage({ page: "timeline.html", title: "History", subtitle: "What changed across all projects, newest first", body, script, now, gl });
}

export { renderTimelinePage };
