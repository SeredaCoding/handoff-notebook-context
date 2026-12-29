// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 16:45 | Tipo: melhoria | Motivo: Modos Episodes/Lanes/Threads/Events no History e links para o Session lens (v0.3.2) | Antes: somente lista de eventos | Depois: abas de modo com episodios por projeto/dia, lanes por projeto, threads e eventos preservados
// @hist 28-12-2026 13:31 criação — Motivo: History mais leve e interativa (v1.3.0) (Antes: todos os eventos no HTML (2MB) → Depois: preview + JSON compacto, filtros por tipo/status, subtasks, mes e densidade) · 28-12-2026 15:24 melhoria — Motivo: Timeline clara com meses por padrao, semanas continuas e datas completas (v1.4.0) (Antes: rotulos W22 sem ano e apenas semanas ativas → Depois: graficos Meses/Semanas, eixo com datas, tooltips e filtros legiveis) · 28-12-2026 17:00 correção — Motivo: Clear filters desabilitado sem filtro ativo (v0.1.4) (Antes: botao ativo sem efeito → Depois: disabled ate existir filtro) · 28-12-2026 17:35 melhoria — Motivo: Agrupar filtros secundarios do History em More filters (v0.1.9) (Antes: 7 selects e 2 checkboxes expostos → Depois: projeto+busca na barra e secundarios recolhidos, abrindo com URL/compacto)

// Plain-English History page with compact data and client-side rendering.

import { localMonthKey, scrubAbsolutePaths } from "../common.mjs";
import { stackedBars } from "../charts.mjs";
import { badge, DAY_MS, esc, formatCost, hubPage, localIsoWeek, nameFor, PALETTE, safeJson, taskStatusBadge, timeTag } from "./base.mjs";

function runtimeChips(runtime) {
  if (!runtime) return [];
  const out = [];
  if (runtime.toolCalls > 0) out.push(`${runtime.toolCalls} tool call${runtime.toolCalls === 1 ? "" : "s"}`);
  if (runtime.toolErrors > 0) out.push(`${runtime.toolErrors} failed`);
  if (runtime.compactions > 0) out.push(`${runtime.compactions} compaction${runtime.compactions === 1 ? "" : "s"}`);
  if (runtime.cost > 0) out.push(formatCost(runtime.cost));
  return out;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthParts(key) {
  const [year, month] = String(key || "").split("-").map(Number);
  return { year: year || 0, month: month || 1 };
}

function monthLabelFull(key) {
  const { year, month } = monthParts(key);
  return `${MONTH_NAMES[Math.min(12, Math.max(1, month)) - 1]} ${year}`;
}

function monthLabelShort(key) {
  const { year, month } = monthParts(key);
  return `${MONTH_SHORT[Math.min(12, Math.max(1, month)) - 1]} ${year}`;
}

function monthKeysEndingAt(ms, count) {
  const d = new Date(Number(ms) || Date.now());
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

function isoWeekMonday(key) {
  const match = /^(\d{4})-W(\d{2})$/.exec(String(key || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(year, 0, 4);
  const jan4Day = (jan4.getDay() + 6) % 7;
  const week1Monday = new Date(year, 0, 4 - jan4Day);
  return new Date(week1Monday.getFullYear(), week1Monday.getMonth(), week1Monday.getDate() + (week - 1) * 7);
}

function isoWeekStartDay(ms) {
  const d = new Date(Number(ms) || Date.now());
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

function weekKeysEndingAt(ms, count) {
  const monday = isoWeekStartDay(ms);
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const x = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - i * 7);
    out.push(localIsoWeek(x.getTime()));
  }
  return out;
}

function weekNumber(key) {
  const match = /^(\d{4})-W(\d{2})$/.exec(String(key || ""));
  return match ? Number(match[2]) : 0;
}

function weekRange(key) {
  const start = isoWeekMonday(key);
  if (!start) return null;
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return { start, end };
}

function weekRangeLabel(key) {
  const range = weekRange(key);
  if (!range) return String(key || "");
  const { start, end } = range;
  const sy = start.getFullYear();
  const ey = end.getFullYear();
  if (sy !== ey) return `${MONTH_NAMES[start.getMonth()]} ${start.getDate()}, ${sy} – ${MONTH_NAMES[end.getMonth()]} ${end.getDate()}, ${ey}`;
  if (start.getMonth() === end.getMonth()) return `${MONTH_NAMES[start.getMonth()]} ${start.getDate()}–${end.getDate()}, ${sy}`;
  return `${MONTH_NAMES[start.getMonth()]} ${start.getDate()} – ${MONTH_NAMES[end.getMonth()]} ${end.getDate()}, ${sy}`;
}

function dateSpanLabel(start, end) {
  if (!start || !end) return "";
  const sy = start.getFullYear();
  const ey = end.getFullYear();
  if (sy === ey) return `${MONTH_SHORT[start.getMonth()]} ${start.getDate()} – ${MONTH_SHORT[end.getMonth()]} ${end.getDate()}, ${sy}`;
  return `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}, ${sy} – ${MONTH_SHORT[end.getMonth()]} ${end.getDate()}, ${ey}`;
}

function collectEvents(gl) {
  const events = [];
  const opencode = gl.opencode && gl.opencode.available && Array.isArray(gl.opencode.sessions) ? gl.opencode.sessions : [];
  const runtimeById = new Map(opencode.map((s) => [s.id, s]));
  for (const s of gl.sessions || []) {
    const kind = s.parentId ? "subagent" : "session";
    const oc = runtimeById.get(s.id);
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
      sessionHref: s.id ? `session.html?project=${encodeURIComponent(s.project)}&id=${encodeURIComponent(s.id)}` : "",
      themes: s.themes || [],
      files: s.files || [],
      ...(oc
        ? {
            runtime: {
              toolCalls: Number(oc.toolCalls) || 0,
              toolErrors: Number(oc.toolErrors) || 0,
              compactions: Number(oc.compactions) || 0,
              cost: Number(oc.cost) || 0,
            },
          }
        : {}),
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
  const chips = [
    ...runtimeChips(e.runtime).map((c) => `<span class="chip neutral">${esc(c)}</span>`),
    ...(e.themes || []).slice(0, 4).map((t) => `<span class="chip">${esc(t)}</span>`),
    ...(e.files || []).slice(0, 3).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`),
  ].join("");
  return `<article class="event-card ${cls}" data-project="${esc(e.project)}" data-week="${esc(localIsoWeek(e.date))}" data-date="${e.date}" data-kind="${esc(e.kind)}">
    <div class="meta">
      <span class="when small muted">${timeTag(e.date, now)}</span>
      ${badge(text, e.kind === "manual" ? "kind-manual" : e.kind === "subagent" ? "neutral" : "kind-retro")}
      <a class="badge" href="project.html?key=${encodeURIComponent(e.project)}">${esc(e.projectName)}</a>
      ${taskStatusBadge(e.status)}
      <h3><a href="${esc(e.href)}">${esc(e.title)}</a></h3>
      ${e.sessionHref ? `<a class="small" href="${esc(e.sessionHref)}">Session lens</a>` : ""}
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
  const monthCounts = new Map();
  const projectTotals = new Map();
  let latestEventAt = 0;
  for (const e of events) {
    const created = Number(e.date) || 0;
    latestEventAt = Math.max(latestEventAt, created);
    const week = localIsoWeek(e.date);
    if (!weekCounts.has(week)) weekCounts.set(week, { total: 0, projects: new Map() });
    const w = weekCounts.get(week);
    w.total++;
    w.projects.set(e.project, (w.projects.get(e.project) || 0) + 1);
    const month = localMonthKey(e.date);
    if (!monthCounts.has(month)) monthCounts.set(month, { total: 0, projects: new Map() });
    const m = monthCounts.get(month);
    m.total++;
    m.projects.set(e.project, (m.projects.get(e.project) || 0) + 1);
    projectTotals.set(e.project, (projectTotals.get(e.project) || 0) + 1);
  }
  const anchorMs = latestEventAt || Number(now) || Date.now();
  const chartMonths = monthKeysEndingAt(anchorMs, 12);
  const chartWeeks = weekKeysEndingAt(anchorMs, 26);
  const topProjects = [...projectTotals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6).map(([k]) => k);
  const hasOthers = [...projectTotals.keys()].some((k) => !topProjects.includes(k));
  const series = topProjects.map((k, i) => ({ key: k, label: nameFor(gl, k), color: PALETTE[i % PALETTE.length] }));
  if (hasOthers) series.push({ key: "__others", label: "Others", color: "#64748b" });
  const buildRows = (keys, counts, { labelFor, hrefFor, titleFor }) =>
    keys.map((key) => {
      const bucket = counts.get(key) || { total: 0, projects: new Map() };
      const values = {};
      let others = 0;
      for (const [k, n] of bucket.projects) {
        if (topProjects.includes(k)) values[k] = n;
        else others += n;
      }
      if (hasOthers) values.__others = others;
      return {
        key,
        label: labelFor(key),
        values,
        href: bucket.total > 0 ? hrefFor(key) : "",
        title: titleFor(key, bucket.total),
      };
    });
  const monthRows = buildRows(chartMonths, monthCounts, {
    labelFor: monthLabelShort,
    hrefFor: (key) => `timeline.html?month=${encodeURIComponent(key)}`,
    titleFor: (key, total) => (total > 0 ? `${monthLabelFull(key)}: ${total} update(s) - click to show this month` : `${monthLabelFull(key)}: no updates`),
  });
  const weekRows = buildRows(chartWeeks, weekCounts, {
    labelFor: (key) => {
      const start = isoWeekMonday(key);
      return start ? `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}` : key;
    },
    hrefFor: (key) => `timeline.html?week=${encodeURIComponent(key)}&granularity=week`,
    titleFor: (key, total) =>
      total > 0
        ? `${weekRangeLabel(key)} (week ${weekNumber(key)}): ${total} update(s) - click to show this week`
        : `${weekRangeLabel(key)} (week ${weekNumber(key)}): no updates`,
  });
  const monthCaption = chartMonths.length ? `${monthLabelShort(chartMonths[0])} – ${monthLabelShort(chartMonths[chartMonths.length - 1])}` : "";
  const firstWeekStart = chartWeeks.length ? isoWeekMonday(chartWeeks[0]) : null;
  const lastWeekStart = chartWeeks.length ? isoWeekMonday(chartWeeks[chartWeeks.length - 1]) : null;
  const lastWeekEnd = lastWeekStart ? new Date(lastWeekStart.getFullYear(), lastWeekStart.getMonth(), lastWeekStart.getDate() + 6) : null;
  const weekCaption = dateSpanLabel(firstWeekStart, lastWeekEnd);
  const emptyHint = "No updates yet. Work sessions and handoff notes will appear here.";
  const monthHint = events.length ? `Each bar is one calendar month (${monthCaption}). Click a bar to show only that month below. ${events.length} update(s) in total.` : emptyHint;
  const weekHint = events.length ? `Each bar is one week (${weekCaption}), including weeks with no activity. Click a bar to show only that week below. ${events.length} update(s) in total.` : emptyHint;
  const monthChartHtml = events.length
    ? stackedBars({ rows: monthRows, series, width: 1000, height: 230, ariaLabel: "Work by month and project", legend: true })
    : "";
  const weekChartHtml = events.length
    ? stackedBars({ rows: weekRows, series, width: 1000, height: 230, ariaLabel: "Work by week and project", legend: true })
    : "";
  const weeksDesc = [...weekCounts.keys()].sort().reverse();
  const monthsDesc = [...monthCounts.keys()].sort().reverse();
  const preview = events.slice(0, 40).map((e) => eventCardServer(gl, e, now)).join("\n");
  const compactEvents = events.map(sanitizeEvent);
  const compactThreads = (gl.threads || [])
    .map((t) => ({
      id: t.id,
      gid: t.gid,
      project: t.project,
      projectName: scrubAbsolutePaths(t.projectName || nameFor(gl, t.project)),
      text: scrubAbsolutePaths(t.text || ""),
      category: t.category || "",
      ageDays: Number(t.ageDays) || 0,
      createdAt: Number(t.createdAt) || 0,
      lastAt: Number(t.lastAt) || 0,
      sourceTitle: scrubAbsolutePaths(t.sourceTitle || ""),
      sourceNote: t.sourceNote ? scrubAbsolutePaths(String(t.sourceNote)) : "",
      files: (t.files || []).map((f) => scrubAbsolutePaths(f)),
      themes: (t.themes || []).map((x) => scrubAbsolutePaths(x)),
      relatedSessionId: t.relatedSessionId || "",
      done: Boolean(t.topicState && t.topicState.done),
      snoozed: Boolean(t.topicState && t.topicState.snoozedUntil > now),
      href: t.relatedSessionId
        ? `session.html?project=${encodeURIComponent(t.project)}&id=${encodeURIComponent(t.relatedSessionId)}`
        : `project.html?key=${encodeURIComponent(t.project)}#topics`,
    }))
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));

  const body = `
<nav class="tl-modes" id="tlModes" role="tablist" aria-label="History mode">
  <button type="button" class="tl-mode active" data-tl-mode="episodes" role="tab" aria-selected="true">Episodes</button>
  <button type="button" class="tl-mode" data-tl-mode="lanes" role="tab" aria-selected="false">Lanes</button>
  <button type="button" class="tl-mode" data-tl-mode="threads" role="tab" aria-selected="false">Threads <span class="tl-mode-count" id="tlThreadCount">${compactThreads.length}</span></button>
  <button type="button" class="tl-mode" data-tl-mode="events" role="tab" aria-selected="false">Events</button>
</nav>
<div class="chart-panel">
  <div class="chart-head">
    <h2>Work over time by project</h2>
    <div class="field">
      <label for="tlGranularity">View by</label>
      <select id="tlGranularity" aria-label="Chart time scale">
        <option value="month">Months</option>
        <option value="week">Weeks</option>
      </select>
    </div>
  </div>
  <p class="hint" id="tlChartHint" data-month="${esc(monthHint)}" data-week="${esc(weekHint)}">${esc(monthHint)}</p>
  ${
    events.length
      ? `<div id="tlChartMonth" class="tl-chart">${monthChartHtml}</div>
  <div id="tlChartWeek" class="tl-chart" hidden>${weekChartHtml}</div>`
      : '<p class="empty-state">No history to show yet. Work sessions and handoff notes will appear here.</p>'
  }
</div>

<form class="toolbar hub-toolbar timeline-controls" id="timelineToolbar" action="timeline.html" method="get">
  <div class="field"><label for="tlProject">Project</label><select id="tlProject"><option value="">All projects</option>${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}</select></div>
  <div class="field grow"><label for="tlQ">Text search</label><input type="search" id="tlQ" placeholder="Title, summary, topic, file"></div>
  <button type="button" class="btn" id="tlClear" disabled>Clear filters</button>
  <span class="result-count" id="tlCount">${events.length} update(s)</span>
  <details class="filter-more" id="tlMoreFilters">
    <summary>More filters</summary>
    <div class="filter-more-body">
      <div class="field"><label for="tlMonth">Month</label><select id="tlMonth"><option value="">Any month</option>${monthsDesc.map((m) => `<option value="${esc(m)}">${esc(monthLabelFull(m))}</option>`).join("")}</select></div>
      <div class="field"><label for="tlWeek">Week</label><select id="tlWeek"><option value="">Any week</option>${weeksDesc.map((w) => `<option value="${esc(w)}">${esc(weekRangeLabel(w))} (week ${weekNumber(w)})</option>`).join("")}</select></div>
      <div class="field"><label for="tlKind">Type</label><select id="tlKind"><option value="">All types</option><option value="session">Work sessions</option><option value="manual">Handoff notes</option><option value="subagent">Subtasks</option></select></div>
      <div class="field"><label for="tlStatus">Status</label><select id="tlStatus"><option value="">Any status</option><option value="done">Done</option><option value="in progress">In progress</option><option value="blocked">Blocked</option></select></div>
      <div class="field"><label for="tlPeriod">Time range</label><select id="tlPeriod"><option value="">Any time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 365 days</option></select></div>
      <label class="check" title="Hide subtask rows"><input type="checkbox" id="tlHideSubtasks"> Hide subtasks</label>
      <label class="check" title="Use compact rows"><input type="checkbox" id="tlCompact"> Compact rows</label>
    </div>
  </details>
</form>
<div class="filter-chips" id="tlChips" aria-label="Active filters"></div>

<div id="tlEpisodes" class="tl-panel"></div>
<div id="tlLanes" class="tl-panel" hidden></div>
<div id="tlThreads" class="tl-panel" hidden></div>
<div id="tlList" class="tl-panel" data-now="${now}" hidden>
  ${preview || '<p class="empty-state">No updates recorded yet.</p>'}
</div>
<div class="load-more"><button type="button" class="btn" id="tlMore" hidden>Show more</button></div>
<script id="timeline-events" type="application/json">${safeJson(compactEvents)}</script>
<script id="timeline-threads" type="application/json">${safeJson(compactThreads)}</script>`;

  const script = `
(function () {
  const list = document.getElementById("tlList");
  const store = document.getElementById("timeline-events");
  let events = [];
  try { events = JSON.parse(store.textContent || "[]"); } catch (e) { events = []; }
  const projectSel = document.getElementById("tlProject");
  const monthSel = document.getElementById("tlMonth");
  const weekSel = document.getElementById("tlWeek");
  const granSel = document.getElementById("tlGranularity");
  const chartHint = document.getElementById("tlChartHint");
  const chartMonth = document.getElementById("tlChartMonth");
  const chartWeek = document.getElementById("tlChartWeek");
  const kindSel = document.getElementById("tlKind");
  const statusSel = document.getElementById("tlStatus");
  const periodSel = document.getElementById("tlPeriod");
  const qInput = document.getElementById("tlQ");
  const hideSub = document.getElementById("tlHideSubtasks");
  const compact = document.getElementById("tlCompact");
  const count = document.getElementById("tlCount");
  const clearBtn = document.getElementById("tlClear");
  const more = document.getElementById("tlMore");
  const chips = document.getElementById("tlChips");
  const episodesEl = document.getElementById("tlEpisodes");
  const lanesEl = document.getElementById("tlLanes");
  const threadsEl = document.getElementById("tlThreads");
  const modeButtons = Array.from(document.querySelectorAll("[data-tl-mode]"));
  let threads = [];
  try { threads = JSON.parse((document.getElementById("timeline-threads") || {}).textContent || "[]"); } catch (e) { threads = []; }
  const NOW = Number(list.dataset.now) || Date.now();
  const PAGE = 40;
  let shown = PAGE;
  let mode = qs("mode");
  if (!["episodes", "lanes", "threads", "events"].includes(mode)) mode = "episodes";
  function localDayKey(ms) {
    const d = new Date(Number(ms));
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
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
  function episodeHtml(matched) {
    const groups = new Map();
    for (const e of matched) {
      const key = e.project + "|" + localDayKey(e.date);
      if (!groups.has(key)) groups.set(key, { project: e.project, projectName: e.projectName, date: e.date, events: [], themes: new Set(), files: new Set() });
      const g = groups.get(key);
      g.events.push(e);
      for (const t of e.themes || []) g.themes.add(t);
      for (const f of e.files || []) g.files.add(f);
      g.date = Math.max(g.date, e.date);
    }
    const listItems = [...groups.values()].sort((a, b) => b.date - a.date || a.project.localeCompare(b.project));
    if (!listItems.length) return '<p class="empty-state">No updates matched these filters. Try clearing a filter or choosing a wider time range.</p>';
    return listItems.map((g) => {
      const day = new Date(g.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
      const rows = g.events.map((e) => {
        const link = e.sessionHref ? ' <a class="small" href="' + escHtml(e.sessionHref) + '">Session lens</a>' : '';
        return '<li><span class="badge ' + kindClass(e.kind) + '">' + escHtml(kindLabel(e.kind)) + '</span> <a href="' + escHtml(e.href) + '">' + escHtml(e.title) + '</a>' + link + ' <span class="small muted">' + escHtml(timeAgo(e.date)) + '</span></li>';
      }).join("");
      const chipsHtml = [...g.themes].slice(0, 4).map((t) => '<span class="chip">' + escHtml(t) + '</span>').concat([...g.files].slice(0, 3).map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>')).join("");
      return '<article class="section-card tl-episode">' +
        '<div class="tl-ep-head"><a class="badge" href="project.html?key=' + encodeURIComponent(g.project) + '">' + escHtml(g.projectName) + '</a><span class="small muted">' + escHtml(day) + '</span><span class="small muted">' + g.events.length + ' update' + (g.events.length === 1 ? '' : 's') + '</span></div>' +
        '<ul class="plain-list">' + rows + '</ul>' +
        (chipsHtml ? '<div class="chips">' + chipsHtml + '</div>' : '') +
        '</article>';
    }).join("");
  }
  function lanesHtml(matched) {
    if (!matched.length) return '<p class="empty-state">No updates matched these filters. Try clearing a filter or choosing a wider time range.</p>';
    const groups = new Map();
    let min = Infinity, max = -Infinity;
    for (const e of matched) {
      if (!groups.has(e.project)) groups.set(e.project, { project: e.project, projectName: e.projectName, events: [] });
      groups.get(e.project).events.push(e);
      min = Math.min(min, e.date);
      max = Math.max(max, e.date);
    }
    const lanes = [...groups.values()].sort((a, b) => b.events.length - a.events.length || a.projectName.localeCompare(b.projectName));
    const span = Math.max(1, max - min);
    const startLabel = new Date(min).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const endLabel = new Date(max).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return lanes.map((lane) => {
      const dots = lane.events.map((e) => {
        const pct = max === min ? 50 : ((e.date - min) / span) * 100;
        return '<a class="tl-lane-dot ' + (e.kind === "manual" ? "manual" : e.kind === "subagent" ? "subagent" : "session") + '" style="left:' + Math.max(0, Math.min(100, pct)).toFixed(2) + '%" href="' + escHtml(e.href) + '" title="' + escHtml(fmtDate(e.date) + ' · ' + kindLabel(e.kind) + ' · ' + e.title) + '"></a>';
      }).join("");
      return '<div class="tl-lane"><div class="tl-lane-head"><a class="badge" href="project.html?key=' + encodeURIComponent(lane.project) + '">' + escHtml(lane.projectName) + '</a><span class="small muted">' + lane.events.length + ' update' + (lane.events.length === 1 ? '' : 's') + '</span></div>' +
        '<div class="tl-lane-scroll"><div class="tl-lane-track">' + dots + '</div><div class="tl-lane-axis"><span>' + escHtml(startLabel) + '</span><span>' + escHtml(endLabel) + '</span></div></div></div>';
    }).join("");
  }
  function threadsHtml(filtered) {
    if (!filtered.length) return '<p class="empty-state">No threads matched these filters.</p>';
    return filtered.map((t) => {
      const state = t.done ? '<span class="badge neutral">Handled</span>' : t.snoozed ? '<span class="badge neutral">Snoozed</span>' : '';
      const files = (t.files || []).slice(0, 4).map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>').join("");
      const link = t.relatedSessionId ? '<a class="btn sm" href="' + escHtml(t.href) + '">Open session lens</a>' : '';
      return '<article class="tl-thread"><div class="meta-row"><span class="badge ' + categoryClass(t.category) + '">' + escHtml(categoryText(t.category)) + '</span><a class="badge" href="project.html?key=' + encodeURIComponent(t.project) + '">' + escHtml(t.projectName) + '</a>' + state + '<span class="small muted">' + (Number(t.ageDays) || 0) + ' day(s) old</span></div>' +
        '<div class="thread-text">' + escHtml(t.text) + '</div>' +
        '<div class="small muted">From: ' + escHtml(t.sourceTitle || "session") + ' · ' + escHtml(timeAgo(t.createdAt)) + '</div>' +
        (files ? '<div class="chips">' + files + '</div>' : '') +
        '<div class="action-row" style="margin-top:8px"><a class="btn sm" href="project.html?key=' + encodeURIComponent(t.project) + '#topics">Open project topics</a>' + link + '</div></article>';
    }).join("");
  }
  function setMode(next, updateUrl) {
    if (!["episodes", "lanes", "threads", "events"].includes(next)) next = "episodes";
    mode = next;
    modeButtons.forEach((b) => {
      const on = b.dataset.tlMode === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    if (episodesEl) episodesEl.hidden = mode !== "episodes";
    if (lanesEl) lanesEl.hidden = mode !== "lanes";
    if (threadsEl) threadsEl.hidden = mode !== "threads";
    if (list) list.hidden = mode !== "events";
    if (updateUrl) setParam("mode", mode === "episodes" ? "" : mode);
  }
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
  function monthKey(ms) {
    const d = new Date(Number(ms));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }
  function applyGranularity(updateUrl) {
    const value = granSel && granSel.value === "week" ? "week" : "month";
    if (chartMonth) chartMonth.hidden = value !== "month";
    if (chartWeek) chartWeek.hidden = value !== "week";
    if (chartHint) chartHint.textContent = chartHint.dataset[value] || "";
    if (updateUrl) setParam("granularity", value === "week" ? "week" : "");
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
  function runtimeItems(r) {
    if (!r) return [];
    const out = [];
    if (r.toolCalls > 0) out.push(r.toolCalls + " tool call" + (r.toolCalls === 1 ? "" : "s"));
    if (r.toolErrors > 0) out.push(r.toolErrors + " failed");
    if (r.compactions > 0) out.push(r.compactions + " compaction" + (r.compactions === 1 ? "" : "s"));
    if (r.cost > 0) out.push("$" + Number(r.cost).toFixed(2));
    return out;
  }
  function cardHtml(e) {
    const cls = e.kind === "manual" ? "manual" : e.kind === "subagent" ? "child" : "session-root";
    const label = kindLabel(e.kind);
    const chipsHtml = runtimeItems(e.runtime).map((c) => '<span class="chip neutral">' + escHtml(c) + '</span>').concat((e.themes || []).slice(0, 4).map((t) => '<span class="chip">' + escHtml(t) + '</span>')).concat((e.files || []).slice(0, 3).map((f) => '<span class="chip mono neutral">' + escHtml(f) + '</span>')).join("");
    const iso = new Date(e.date).toISOString();
    return '<article class="event-card ' + cls + '">' +
      '<div class="meta">' +
      '<span class="when small muted"><time datetime="' + escHtml(iso) + '" title="' + escHtml(fmtDate(e.date)) + '">' + escHtml(timeAgo(e.date)) + '</time></span>' +
      '<span class="badge ' + kindClass(e.kind) + '">' + escHtml(label) + '</span>' +
      '<a class="badge" href="project.html?key=' + encodeURIComponent(e.project) + '">' + escHtml(e.projectName) + '</a>' +
      statusHtml(e.status) +
      '<h3><a href="' + escHtml(e.href) + '">' + escHtml(e.title) + '</a></h3>' +
      (e.sessionHref ? '<a class="small" href="' + escHtml(e.sessionHref) + '">Session lens</a>' : '') +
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
    const month = monthSel ? monthSel.value : "";
    const week = weekSel.value;
    const kind = kindSel.value;
    const status = statusSel.value;
    const period = periodSel.value;
    const q = qInput.value.trim().toLowerCase();
    const hide = hideSub.checked;
    if (updateUrl) { setParam("project", project); setParam("month", month); setParam("week", week); setParam("kind", kind); setParam("status", status); setParam("period", period); setParam("q", q); }
    if (clearBtn) clearBtn.disabled = !(project || month || week || kind || status || period || q || hide);
    if (!keepPage) shown = PAGE;
    const cutoff = period ? NOW - Number(period) * 86400000 : null;
    const matched = events.filter((e) => {
      if (project && e.project !== project) return false;
      if (month && monthKey(e.date) !== month) return false;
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
    const filteredThreads = threads.filter((t) => {
      if (project && t.project !== project) return false;
      if (month && monthKey(t.createdAt) !== month) return false;
      if (week && isoWeek(t.createdAt) !== week) return false;
      if (cutoff != null && t.createdAt < cutoff) return false;
      if (status === "done" && !t.done) return false;
      if (q) {
        const hay = norm([t.project, t.projectName, t.text, t.sourceTitle, categoryText(t.category)].concat(t.files || [], t.themes || []).join(" "));
        if (!hay.includes(norm(q))) return false;
      }
      return true;
    });
    if (episodesEl) episodesEl.hidden = mode !== "episodes";
    if (lanesEl) lanesEl.hidden = mode !== "lanes";
    if (threadsEl) threadsEl.hidden = mode !== "threads";
    if (list) list.hidden = mode !== "events";
    if (mode === "events") {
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
    } else if (mode === "episodes") {
      if (episodesEl) episodesEl.innerHTML = episodeHtml(slice);
      count.textContent = matched.length + " update(s)" + (matched.length > shown ? " (showing " + shown + ")" : "");
      more.hidden = matched.length <= shown;
    } else if (mode === "lanes") {
      if (lanesEl) lanesEl.innerHTML = lanesHtml(matched);
      const laneCount = new Set(matched.map((e) => e.project)).size;
      count.textContent = laneCount + " project lane(s) · " + matched.length + " update(s)";
      more.hidden = true;
    } else {
      if (threadsEl) threadsEl.innerHTML = threadsHtml(filteredThreads);
      count.textContent = filteredThreads.length + " thread(s)";
      more.hidden = true;
    }
    renderFilterChips(chips, [
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Month", value: month, text: month && monthSel && monthSel.selectedIndex >= 0 ? monthSel.options[monthSel.selectedIndex].text : month, clear: () => { if (monthSel) monthSel.value = ""; apply(true); } },
      { label: "Week", value: week, text: week && weekSel.selectedIndex >= 0 ? weekSel.options[weekSel.selectedIndex].text : week, clear: () => { weekSel.value = ""; apply(true); } },
      { label: "Type", value: kind, text: kindSel.options[kindSel.selectedIndex].text, clear: () => { kindSel.value = ""; apply(true); } },
      { label: "Status", value: status, text: statusSel.options[statusSel.selectedIndex].text, clear: () => { statusSel.value = ""; apply(true); } },
      { label: "Time range", value: period, text: periodSel.options[periodSel.selectedIndex].text, clear: () => { periodSel.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
      { label: "Subtasks", value: hide ? "1" : "", text: "hidden", clear: () => { hideSub.checked = false; apply(true); } },
    ]);
  }
  projectSel.value = qs("project");
  if (monthSel) monthSel.value = qs("month");
  weekSel.value = qs("week");
  kindSel.value = qs("kind");
  statusSel.value = qs("status");
  periodSel.value = qs("period");
  qInput.value = qs("q");
  if (granSel) {
    const gParam = qs("granularity");
    granSel.value = gParam === "week" ? "week" : gParam === "month" ? "month" : qs("week") ? "week" : "month";
    granSel.addEventListener("change", () => applyGranularity(true));
  }
  applyGranularity(false);
  try { compact.checked = localStorage.getItem("hubTimelineCompact") === "1"; } catch (e) {}
  const moreFilters = document.getElementById("tlMoreFilters");
  if (moreFilters && (qs("month") || qs("week") || qs("kind") || qs("status") || qs("period") || compact.checked)) moreFilters.open = true;
  for (const el of [projectSel, monthSel, weekSel, kindSel, statusSel, periodSel, hideSub, compact]) {
    if (!el) continue;
    el.addEventListener("change", () => {
      if (el === compact) { try { localStorage.setItem("hubTimelineCompact", compact.checked ? "1" : "0"); } catch (e) {} }
      apply(true);
    });
  }
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("tlClear").addEventListener("click", () => {
    projectSel.value = ""; if (monthSel) monthSel.value = ""; weekSel.value = ""; kindSel.value = ""; statusSel.value = ""; periodSel.value = ""; qInput.value = ""; hideSub.checked = false;
    apply(true);
  });
  more.addEventListener("click", () => { shown += PAGE; apply(false, true); });
  document.getElementById("timelineToolbar").addEventListener("submit", (ev) => { ev.preventDefault(); apply(true); });
  modeButtons.forEach((btn) => btn.addEventListener("click", () => { setMode(btn.dataset.tlMode, true); apply(false, true); }));
  setMode(mode, false);
  apply(false, true);
})();`;

  return hubPage({ page: "timeline.html", title: "History", subtitle: "What changed across all projects, newest first", body, script, now, gl });
}

export { renderTimelinePage };
