// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:15 | Tipo: melhoria | Motivo: Exportar buildNudges para a Home mostrar contagem de nudges (v0.3.6) | Antes: funcao privada | Depois: export buildNudges
// @hist 29-12-2026 17:55 criação — Motivo: Pagina Inbox com nudges locais, topicos obsoletos, claims, saude e resolvidos (v0.3.5) (Antes: sem inbox unificado → Depois: inbox.html com derivacao de nudges e acoes dismiss/snooze/restore via /api/nudge)

// Hub-native Inbox / Review page: local nudges, stale topics, active edits, health and recently resolved.

import { sha256 } from "../common.mjs";
import { badge, categoryLabel, esc, hubPage, nameFor, serverNote, timeTag } from "./base.mjs";

function buildNudges(gl, now) {
  const cfg = gl.config || {};
  const nudgesCfg = cfg.nudges || { prefs: {}, states: {} };
  const prefs = nudgesCfg.prefs || {};
  const states = nudgesCfg.states || {};
  const items = [];
  const add = (type, project, title, detail, href) => {
    if (prefs[type] === false) return;
    const id = `${type}:${sha256(`${type}\n${project}\n${title}`).slice(0, 12)}`;
    const state = states[id] || {};
    if (state.dismissed) return;
    if (Number(state.snoozedUntil) > now) return;
    items.push({ id, type, project, projectName: nameFor(gl, project), title, detail, href });
  };
  const threads = gl.threads || [];
  for (const t of threads.filter((x) => x.category === "retomar").slice(0, 6)) {
    add("decision", t.project, t.text, `Ready to pick up · from ${t.sourceTitle || "session"}`, t.relatedSessionId ? `session.html?project=${encodeURIComponent(t.project)}&id=${encodeURIComponent(t.relatedSessionId)}` : `project.html?key=${encodeURIComponent(t.project)}#topics`);
  }
  for (const p of (gl.pending || []).filter((x) => Number(x.date) && now - Number(x.date) > 14 * 86400000).slice(-6).reverse()) {
    const days = Math.floor((now - Number(p.date)) / 86400000);
    add("stale", p.project, p.text, `Open for ${days} day${days === 1 ? "" : "s"} · ${p.title}`, p.link || `project.html?key=${encodeURIComponent(p.project)}`);
  }
  for (const c of (gl.claims || []).filter((x) => x.state === "expired" || (x.state === "open" && Number.isFinite(Date.parse(x.expires_at)) && Date.parse(x.expires_at) < now + 48 * 3600000)).slice(0, 6)) {
    const detail = c.state === "expired" ? `Expired · branch ${c.branch || "?"}` : `Expires soon · branch ${c.branch || "?"}`;
    add("claim", c.project, c.task || "(no task title)", detail, `project.html?key=${encodeURIComponent(c.project)}`);
  }
  for (const c of (gl.claims || []).filter((x) => x.state === "open" && Date.parse(x.updated_at) && now - Date.parse(x.updated_at) > 3 * 86400000 && !(Date.parse(x.expires_at) < now + 48 * 3600000)).slice(0, 6)) {
    const days = Math.floor((now - Date.parse(c.updated_at)) / 86400000);
    add("drift", c.project, c.task || "(no task title)", `No update for ${days} day${days === 1 ? "" : "s"} · branch ${c.branch || "?"}`, `project.html?key=${encodeURIComponent(c.project)}`);
  }
  for (const s of (gl.sessions || []).filter((x) => !x.parentId && (x.status === "in progress" || x.status === "blocked")).slice(0, 6)) {
    add("unfinished", s.project, s.title, `${s.status === "blocked" ? "Blocked" : "In progress"} · ${s.projectName || nameFor(gl, s.project)}`, `session.html?project=${encodeURIComponent(s.project)}&id=${encodeURIComponent(s.id)}`);
  }
  return items;
}

const NUDGE_LABELS = { decision: "Decision follow-up", stale: "Stale pending", claim: "Claim expiry", drift: "Branch drift", unfinished: "Unfinished session" };

export function renderInboxPage(gl, { now = gl.now || Date.now() } = {}) {
  const nudges = buildNudges(gl, now);
  const staleTopics = (gl.threads || [])
    .filter((t) => !t.topicState?.done && !(t.topicState?.snoozedUntil > now) && (t.category === "sem-retomada" || (Number(t.ageDays) || 0) >= 14))
    .slice(0, 12);
  const claims = (gl.claims || []).filter((c) => c.state === "open" || c.state === "expired");
  const resolvedTopics = (gl.handledTopics || []).slice(0, 12);
  const doneClaims = (gl.claims || []).filter((c) => c.state === "done").slice(0, 8);
  const conflicts = gl.conflictGroups || [];
  const health = gl.health || { summary: {} };

  const nudgeHtml = nudges.length
    ? nudges.map((n) => `<article class="event-card claim-card" data-nudge="${esc(n.id)}">
        <div class="meta"><span class="badge type-topic">${esc(NUDGE_LABELS[n.type] || n.type)}</span><a class="badge" href="project.html?key=${encodeURIComponent(n.project)}">${esc(n.projectName)}</a></div>
        <div class="thread-text" style="font-weight:600">${esc(n.title)}</div>
        <div class="small muted">${esc(n.detail)}</div>
        <div class="action-row" style="margin-top:8px"><a class="btn sm" href="${esc(n.href)}">Open</a><button type="button" class="btn sm" data-action="nudge-snooze" data-id="${esc(n.id)}">Snooze 7d</button><button type="button" class="btn sm" data-action="nudge-dismiss" data-id="${esc(n.id)}">Dismiss</button></div>
      </article>`).join("")
    : '<p class="empty-state">No nudges right now. Dismissed or snoozed nudges stay hidden until restored in Settings.</p>';

  const staleHtml = staleTopics.length
    ? staleTopics.map((t) => `<article class="event-card">
        <div class="meta"><span class="badge ${["retomar", "aguardando", "pergunta", "parado"].includes(t.category) ? `cat-${t.category}` : "cat-sem-retomada"}">${esc(categoryLabel(t.category))}</span><a class="badge" href="project.html?key=${encodeURIComponent(t.project)}">${esc(nameFor(gl, t.project))}</a><span class="small muted">${esc(String(t.ageDays || 0))} day(s) old</span></div>
        <div class="thread-text" style="font-weight:600">${esc(t.text)}</div>
        <div class="small muted">From: ${esc(t.sourceTitle || "session")} · ${timeTag(t.createdAt, now)}</div>
        <div class="action-row" style="margin-top:8px"><a class="btn sm" href="project.html?key=${encodeURIComponent(t.project)}#topics">Open topics</a>${t.relatedSessionId ? `<a class="btn sm" href="session.html?project=${encodeURIComponent(t.project)}&id=${encodeURIComponent(t.relatedSessionId)}">Open session lens</a>` : ""}<button type="button" class="btn sm" data-action="topic-snooze" data-gid="${esc(t.gid)}">Snooze 7d</button><button type="button" class="btn sm" data-action="topic-done" data-gid="${esc(t.gid)}">Done</button></div>
      </article>`).join("")
    : '<p class="empty-state">No stale topics to review.</p>';

  const claimsHtml = claims.length
    ? claims.map((c) => `<article class="claim-card ${esc(c.state)}">
        <div class="meta">${badge(c.state === "open" ? "Active" : "Expired", c.state === "open" ? "level-ok" : "level-warn")}<a class="badge" href="project.html?key=${encodeURIComponent(c.project)}">${esc(c.projectName || nameFor(gl, c.project))}</a>${c.branch ? `<span class="mono small">${esc(c.branch)}</span>` : ""}</div>
        <div class="thread-text" style="font-weight:600">${esc(c.task || "(no task title)")}</div>
        <div class="small muted">Updated ${timeTag(Date.parse(c.updated_at) || 0, now)} · expires ${esc(c.expires_at || "unknown")}</div>
        <div class="action-row" style="margin-top:8px"><a class="btn sm" href="project.html?key=${encodeURIComponent(c.project)}">Open project</a><button type="button" class="btn sm" data-action="claim-done" data-key="${esc(c.project)}" data-file="${esc(c.file)}" data-task="${esc(c.task || "")}">Mark done</button></div>
      </article>`).join("")
    : '<p class="empty-state">No active edits right now.</p>';

  const resolvedHtml = resolvedTopics.length || doneClaims.length
    ? `${resolvedTopics.map((t) => `<article class="event-card"><div class="meta"><span class="badge neutral">Handled topic</span><a class="badge" href="project.html?key=${encodeURIComponent(t.project)}">${esc(nameFor(gl, t.project))}</a><span class="small muted">${t.topicState?.done ? "Done" : "Snoozed"}</span></div><div class="thread-text" style="font-weight:600">${esc(t.text)}</div><div class="action-row" style="margin-top:6px"><button type="button" class="btn sm" data-action="topic-restore" data-gid="${esc(t.gid)}">Restore</button></div></article>`).join("")}${doneClaims.map((c) => `<article class="event-card"><div class="meta"><span class="badge neutral">Finished edit</span><a class="badge" href="project.html?key=${encodeURIComponent(c.project)}">${esc(c.projectName || nameFor(gl, c.project))}</a></div><div class="small muted">${esc(c.task || "(no task title)")} · ${esc(c.file)}</div></article>`).join("")}`
    : '<p class="empty-state">Nothing resolved recently.</p>';

  const body = `
<div class="kv-grid" style="margin-bottom:12px">
  <div class="kv"><div class="n">${nudges.length}</div><div class="l">nudges</div></div>
  <div class="kv"><div class="n">${staleTopics.length}</div><div class="l">stale topics</div></div>
  <div class="kv"><div class="n">${claims.length}</div><div class="l">active / expired edits</div></div>
  <div class="kv"><div class="n">${(gl.handledTopics || []).length + doneClaims.length}</div><div class="l">recently resolved</div></div>
</div>
${serverNote()}
<section class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Nudges</h2><span class="small muted">Local reminders derived from the ledger — snooze, dismiss or restore in Settings</span></div>
  ${nudgeHtml}
</section>
<section class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Stale topics to review</h2><span class="small muted">${staleTopics.length} shown</span></div>
  ${staleHtml}
</section>
<section class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Active edits</h2><span class="small muted">${claims.length} open/expired · ${conflicts.length} conflict group(s) · <a href="claims.html">Open Active Edits</a></span></div>
  ${claimsHtml}
</section>
<section class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Health and hygiene</h2><span class="small muted"><a href="health.html">Open Health</a></span></div>
  <p class="small muted" style="margin:4px 0">Notebooks: ${health.summary.ok || 0} look good · ${health.summary.warn || 0} need attention · ${health.summary.error || 0} error(s) · ${health.summary.issues || 0} issue(s).</p>
  <p class="small muted" style="margin:4px 0">Settings: <a href="settings.html">Appearance, launchers, nudges, agent bridge preview and workspace note</a>.</p>
</section>
<section class="section-card">
  <div class="hub-section-head" style="margin-top:0"><h2>Recently resolved</h2><span class="small muted">Handled by evidence or manually</span></div>
  ${resolvedHtml}
</section>`;

  return hubPage({
    page: "inbox.html",
    title: "Inbox",
    subtitle: "Nudges, stale topics, active edits and what was resolved recently",
    body,
    now,
    gl,
  });
}

export { buildNudges };
