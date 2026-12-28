// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 13:31 | Tipo: criacao | Motivo: Pagina de projeto em ingles dentro do hub (v1.3.0) | Antes: links abriam views antigas em portugues | Depois: project.html com resumo, trabalho recente, topicos, pendencias e detalhes
// @data 28-12-2026 13:50 | Tipo: correcao | Motivo: Ativar Quick Peek no hero da pagina de projeto | Antes: data-peek ficava em div oculta | Depois: hero usa data-peek e div oculta removida
// @data 28-12-2026 14:30 | Tipo: correcao | Motivo: Simplificar pagina de projeto apos screenshots (v1.3.1) | Antes: hero alto, 5 cartoes e decisoes longas | Depois: hero compacto, KPIs em faixa, menu More e decisoes recolhiveis
// @data 28-12-2026 15:24 | Tipo: melhoria | Motivo: Secao How the work happened com metricas reais do OpenCode (v1.4.0) | Antes: projeto so mostrava ledger e notas | Depois: sessoes rastreadas, tools, tokens, custo e checklists reais
// @data 28-12-2026 17:00 | Tipo: correcao | Motivo: Sincronizar URL do seletor de projeto (v0.1.4) | Antes: trocar o select nao atualizava ?key= | Depois: change atualiza show + setParam
// @data 28-12-2026 17:23 | Tipo: melhoria | Motivo: Mover telemetria OpenCode para details recolhido apos o conteudo principal (v0.1.7) | Antes: How the work happened ocupava o topo antes de topics/items | Depois: detalhes recolhidos no fim, ocultos no Simple view
// @data 28-12-2026 17:51 | Tipo: melhoria | Motivo: Alinhar botoes do hero do projeto com card-actions (v0.2.1) | Antes: More era btn sm em linha com btn normal | Depois: todos btn na mesma altura via card-actions

// Hub-native plain-English project page (project.html?key=...).

import {
  badge,
  categoryLabel,
  compactNumber,
  esc,
  formatCost,
  formatDurationShort,
  formatTokens,
  helpTip,
  hubPage,
  humanStatus,
  kindBadge,
  nameFor,
  openCodeForProject,
  peekData,
  projectPageHref,
  statusBadge,
  taskStatusBadge,
  themeChips,
  timeTag,
} from "./base.mjs";

function safeCopyButton(gl, text, label = "Copy summary") {
  return `<button type="button" class="btn sm copy-btn" data-copy="${esc(text)}">${esc(label)}</button>`;
}

function renderOpenCodeSection(oc) {
  if (!oc || !oc.sessions) return "";
  const kv = [];
  kv.push(`<div class="kv"><div class="n">${compactNumber(oc.sessions)}</div><div class="l">tracked sessions</div></div>`);
  if (oc.tools && oc.tools.total > 0) {
    const failed = oc.tools.errors ? ` · ${oc.tools.errors} failed` : "";
    kv.push(`<div class="kv"><div class="n">${compactNumber(oc.tools.total)}</div><div class="l">tool calls${esc(failed)}</div></div>`);
  }
  if (oc.tokens && oc.tokens.total > 0) {
    kv.push(`<div class="kv"><div class="n">${formatTokens(oc.tokens.total)}</div><div class="l">tokens used</div></div>`);
  }
  if (oc.cost > 0) {
    kv.push(`<div class="kv"><div class="n">${formatCost(oc.cost)}</div><div class="l">recorded cost</div></div>`);
  }
  if (oc.todos && oc.todos.total > 0) {
    kv.push(`<div class="kv"><div class="n">${oc.todos.done}/${oc.todos.total}</div><div class="l">checklist items done</div></div>`);
  }
  const toolChips = (oc.tools && oc.tools.top ? oc.tools.top : [])
    .slice(0, 6)
    .map((tool) => {
      const failed = tool.errors ? ` · ${tool.errors} failed` : "";
      return `<span class="chip" title="${esc(`${tool.count} call(s)${failed}`)}">${esc(tool.name)} · ${compactNumber(tool.count)}${tool.errors ? ` · ${tool.errors} failed` : ""}</span>`;
    })
    .join("");
  const openItems = (oc.todos && oc.todos.items ? oc.todos.items : []).filter((item) => item.status !== "completed");
  const checklistHtml = openItems.length
    ? `<ul class="checklist-items">${openItems
        .slice(0, 6)
        .map((item) => `<li>${badge(item.status === "in progress" ? "In progress" : "Open", item.priority === "high" ? "level-warn" : "neutral")} <span>${esc(item.text)}</span></li>`)
        .join("")}</ul>${openItems.length > 6 ? `<p class="small muted">… and ${openItems.length - 6} more open checklist item(s).</p>` : ""}`
    : "";
  const fileChips = (oc.files || [])
    .map((file) => `<span class="chip mono neutral">${esc(file.path)} · ${file.edits}</span>`)
    .join("");
  const agentNames = (oc.agents || []).map((agent) => `${agent.name} (${agent.count})`).join(", ");
  const modelNames = (oc.models || []).map((model) => `${model.name} (${model.count})`).join(", ");
  const detailParts = [];
  if (oc.medianDurationMs > 0) detailParts.push(`Median session length ${formatDurationShort(oc.medianDurationMs)}.`);
  if (oc.tokens && oc.tokens.cacheRead > 0) detailParts.push(`${formatTokens(oc.tokens.cacheRead)} cached tokens.`);
  if (oc.forks || oc.subagents || oc.archived) detailParts.push(`${oc.forks} fork(s), ${oc.subagents} subtask session(s), ${oc.archived} archived.`);
  if (oc.files && oc.files.length) detailParts.push(`<br>Files edited most: <span class="chips">${fileChips}</span>`);
  if (agentNames) detailParts.push(`<br>Agents: ${esc(agentNames)}.`);
  if (modelNames) detailParts.push(`<br>Models: ${esc(modelNames)}.`);

  return `<details class="tech-details section-card opencode-card" style="margin-top:12px" data-opencode-project="${esc(oc.key || "")}">
  <summary><strong>How the work happened</strong> <span class="small muted">· OpenCode activity (read-only, summaries only)</span></summary>
  <div style="margin-top:10px">
    <div class="kv-grid">${kv.join("")}</div>
    ${toolChips ? `<p class="small muted" style="margin:10px 0 2px">Most used tools</p><div class="chips">${toolChips}</div>` : ""}
    ${checklistHtml ? `<p class="small muted" style="margin:10px 0 2px">Real checklists from work sessions</p>${checklistHtml}` : ""}
    <details class="tech-details"><summary>Show models, files and checklist totals</summary><div>
      <p class="small muted">${detailParts.length ? detailParts.join(" ") : "No extra runtime details recorded for this project yet."}</p>
      ${oc.todos && oc.todos.total ? `<p class="small muted">Checklist totals: ${oc.todos.done} done · ${oc.todos.open} open${oc.todos.cancelled ? ` · ${oc.todos.cancelled} cancelled` : ""}.</p>` : ""}
    </div></details>
  </div>
</details>`;
}

function buildProjectSection(gl, p, now) {
  const key = p.key;
  const name = p.name || nameFor(gl, key);
  const sessions = (gl.sessions || []).filter((s) => s.project === key).sort((a, b) => b.created - a.created);
  const manuals = (gl.manualNotes || []).filter((n) => n.project === key).sort((a, b) => b.date - a.date);
  const threads = (gl.threads || []).filter((t) => t.project === key && !t.topicState?.done && !(t.topicState?.snoozedUntil > now));
  const pending = (gl.pending || []).filter((x) => x.project === key).slice(0, 12);
  const decisions = (gl.decisions || []).filter((x) => x.project === key).slice(0, 10);
  const claims = (gl.claims || []).filter((c) => c.project === key && c.state === "open");
  const recent = [
    ...sessions.map((s) => ({ kind: s.parentId ? "Subtask" : "Work session", date: s.created, title: s.title, status: s.status, summary: s.summary || s.goal, decisions: s.decisions || [], pending: s.pending || [], files: s.files || [], themes: s.themes || [], href: s.noteFile ? `../${key}/${s.noteFile}` : "" })),
    ...manuals.map((n) => ({ kind: "Handoff note", date: n.date, title: n.title, status: n.status, summary: n.goal || n.summary, decisions: n.decisions || [], pending: n.pending || [], files: n.files || [], themes: [], href: `../${key}/${n.file}` })),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, 8);

  const last = p.lastHandoff;
  const statusText = humanStatus(p, now);
  const shortSummary = `${name} is ${p.status === "archived" ? "archived" : p.status === "active" ? "active" : "quiet for a while"}. Last work: ${last ? last.title : "nothing recorded yet"}. Open items: ${p.counts.pending}; open topics: ${threads.length}.`;

  const pendingHtml = pending.length
    ? `<ul class="plain-list">${pending
        .map((item) => `<li>${esc(item.text)} <span class="small muted">· ${timeTag(item.date, now)} · ${esc(item.title)}</span></li>`)
        .join("")}</ul>`
    : '<p class="muted">No open items for this project.</p>';

  const topicsHtml = threads.length
    ? threads
        .slice(0, 8)
        .map((t) => {
          const briefing = `Project: ${name}\nTopic: ${t.text}\nStatus: ${categoryLabel(t.category)}\nFrom: ${t.sourceTitle}\nAge: ${t.ageDays} day(s)`;
          return `<div class="attention-item">
            <div class="body">
              <div class="row">${badge(categoryLabel(t.category), ["retomar", "aguardando", "pergunta", "parado"].includes(t.category) ? `cat-${t.category}` : "cat-sem-retomada")}${badge(`${t.ageDays} day${t.ageDays === 1 ? "" : "s"} old`)}</div>
              <div class="thread-text">${esc(t.text)}</div>
              <div class="small muted">From: ${esc(t.sourceTitle)} · ${timeTag(t.createdAt, now)}</div>
              <div class="briefing-actions">${safeCopyButton(gl, briefing)}</div>
            </div>
          </div>`;
        })
        .join("")
    : '<p class="muted">No open topics for this project.</p>';

  const decisionsHtml = decisions.length
    ? `${decisions.length > 4 ? `<ul class="plain-list">${decisions.slice(0, 4).map((d) => `<li>${timeTag(d.date, now)} · ${esc(d.text)} <span class="small muted">· ${esc(d.title)}</span></li>`).join("")}</ul><details class="tech-details"><summary>Show all ${decisions.length} decisions</summary><div><ul class="plain-list">${decisions.slice(4).map((d) => `<li>${timeTag(d.date, now)} · ${esc(d.text)} <span class="small muted">· ${esc(d.title)}</span></li>`).join("")}</ul></div></details>` : `<ul class="plain-list">${decisions.map((d) => `<li>${timeTag(d.date, now)} · ${esc(d.text)} <span class="small muted">· ${esc(d.title)}</span></li>`).join("")}</ul>`}`
    : '<p class="muted">No decisions recorded yet.</p>';

  const claimsHtml = claims.length
    ? `<ul class="plain-list">${claims
        .map((c) => `<li>${badge(c.state === "open" ? "Active" : c.state, c.state === "open" ? "level-ok" : "")} ${esc(c.task || "(no task title)")} ${c.branch ? `· branch <span class="mono">${esc(c.branch)}</span>` : ""}</li>`)
        .join("")}</ul>`
    : "";
  const openCodeSection = renderOpenCodeSection(openCodeForProject(gl, key));

  const recentHtml = recent.length
    ? recent
        .map((item) => {
          const details = [];
          if (item.summary) details.push(`<p><strong>Summary:</strong> ${esc(item.summary)}</p>`);
          if (item.decisions.length) details.push(`<p><strong>Decisions:</strong></p><ul class="plain-list">${item.decisions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
          if (item.pending.length) details.push(`<p><strong>Still open:</strong></p><ul class="plain-list">${item.pending.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
          if (item.files.length) details.push(`<div class="chips">${item.files.slice(0, 6).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`).join("")}</div>`);
          return `<details class="fold"><summary>${timeTag(item.date, now)} · ${esc(item.kind)} · ${esc(item.title)} ${taskStatusBadge(item.status)}</summary><div>${details.join("")}${item.href ? `<p><a class="small" href="${esc(item.href)}">Open raw note</a></p>` : ""}</div></details>`;
        })
        .join("")
    : '<p class="muted">No work recorded yet.</p>';

  const peekBody = `<div class="peek-section"><h4>At a glance</h4><p>${esc(shortSummary)}</p></div>
    <div class="peek-section"><h4>Latest</h4>${recent.slice(0, 3).map((r) => `<p class="small">${timeTag(r.date, now)} · ${esc(r.title)}</p>`).join("") || '<p class="muted small">No work yet.</p>'}</div>
    <div class="peek-section"><h4>Next step</h4><p class="small">${last ? esc(last.title) : "Save a handoff note or start a work session to see a next step."}</p></div>`;
  const peek = peekData({
    title: name,
    subtitle: `${statusText} · ${p.counts.sessions} work sessions · ${p.counts.notes} handoff notes`,
    meta: last ? `Last work ${last.title}` : "",
    bodyHtml: `<div class="peek-section"><h4>At a glance</h4><p>${esc(shortSummary)}</p></div><div class="peek-section"><h4>Open now</h4><p>${p.counts.pending} open item(s) · ${threads.length} open topic(s) · ${claims.length} active edit(s)</p></div><div class="peek-section"><h4>Next step</h4><p>${last ? `<a href="${esc(last.href)}">${esc(last.title)}</a>` : "No work recorded yet."}</p></div><div class="action-row" style="margin-top:12px"><a class="btn primary" href="timeline.html?project=${encodeURIComponent(key)}">Open History</a><button type="button" class="btn" data-print>Print</button></div>`,
  });

  return `<section class="project-view" data-project-view="${esc(key)}"${p.defaultView ? "" : " hidden"}>
  <div class="hero-lead-card" data-peek="${peek}">
    <div class="lead-kicker">${statusBadge(p.status, p, now)} ${p.pinned ? badge("Pinned", "accent") : ""}</div>
    <h2 class="lead-title" style="margin-top:8px">${esc(name)}</h2>
    <p class="lead-meta">${esc(shortSummary)}</p>
    <div class="action-row card-actions">
      <a class="btn primary" href="timeline.html?project=${encodeURIComponent(key)}">Open History</a>
      <a class="btn" href="index.html#projects">Back to projects</a>
      <details class="card-menu"><summary class="btn">More</summary><div class="menu-list">
        <button type="button" data-action="rename" data-key="${esc(key)}" data-name="${esc(name)}">Rename</button>
        <button type="button" data-action="${p.pinned ? "unpin" : "pin"}" data-key="${esc(key)}">${p.pinned ? "Unpin" : "Pin"}</button>
        <button type="button" class="copy-btn" data-copy="${esc(shortSummary)}">Copy summary</button>
        <button type="button" data-print>Print</button>
      </div></details>
    </div>
    ${last ? `<div class="resume" style="margin-top:10px"><div class="r-label">Pick up where you left off</div><div class="r-text"><a href="${esc(last.href)}">${esc(last.title)}</a></div><div class="small muted">${timeTag(last.date, now)} · ${kindBadge(last.kind)}</div></div>` : ""}
  </div>

  <div class="kv-grid" style="margin-bottom:12px">
    <div class="kv"><div class="n">${p.counts.sessions}</div><div class="l">work sessions</div></div>
    <div class="kv"><div class="n">${p.counts.notes}</div><div class="l">handoff notes</div></div>
    <div class="kv"><div class="n">${p.counts.pending}</div><div class="l">open items</div></div>
    <div class="kv"><div class="n">${threads.length}</div><div class="l">open topics</div></div>
    <div class="kv"><div class="n">${claims.length}</div><div class="l">active edits</div></div>
  </div>

  ${claimsHtml ? `<section class="section-card"><h3>Active edits ${helpTip("Someone is working in this project right now. Avoid editing the same folder or branch.")}</h3>${claimsHtml}</section>` : ""}

  <div class="two-col">
    <section>
      <div class="hub-section-head"><h2 id="topics">Open topics</h2><span class="small muted">${threads.length} open topic(s)</span></div>
      <div class="section-card">${topicsHtml}</div>
      <div class="hub-section-head"><h2>Open items</h2><span class="small muted">${pending.length} shown</span></div>
      <div class="section-card">${pendingHtml}</div>
      <div class="hub-section-head"><h2>Recent work</h2><span class="small muted">Expand any row for details</span></div>
      ${recentHtml}
    </section>
    <aside>
      <div class="hub-section-head"><h2>Decisions</h2></div>
      <div class="section-card">${decisionsHtml}</div>
      <div class="hub-section-head"><h2>Topics</h2></div>
      <div class="section-card">${themeChips((p.themesTop || []).map((t) => t.name)) || '<span class="muted small">No topics yet.</span>'}</div>
      <details class="tech-details"><summary>Technical details</summary><div>
        <p class="small muted">Project ID: <span class="mono">${esc(key)}</span></p>
        <p class="small muted">${p.rootsAvailable === false ? "The project folder was not found on this computer." : "Project folder is available."} ${p.workspaces && p.workspaces.length ? `Folder: ${esc(p.workspaces.join(", "))}` : ""}</p>
        ${(() => {
          const book = (gl.projects || []).find((x) => x.key === key);
          return book && book.hasNotebook !== false ? `<p class="small"><a href="../${encodeURIComponent(key)}/views/index.html">Open full project notebook (older pages)</a></p>` : "";
        })()}
      </div></details>
    </aside>
  </div>
  ${openCodeSection}
</section>`;
}

export function renderProjectPage(gl, { now = gl.now || Date.now() } = {}) {
  const allProjects = gl.projects || [];
  const projects = allProjects.slice().sort((a, b) => (a.name || nameFor(gl, a.key)).localeCompare(b.name || nameFor(gl, b.key)));
  const defaultKey = (allProjects.slice().sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivityAt - a.lastActivityAt)[0] || {}).key || "";
  const sections = projects.map((p) => buildProjectSection(gl, { ...p, defaultView: p.key === defaultKey }, now)).join("\n");
  const options = projects.map((p) => `<option value="${esc(p.key)}"${p.key === defaultKey ? " selected" : ""}>${esc(p.name || nameFor(gl, p.key))}</option>`).join("");
  const body = `
<form class="toolbar hub-toolbar" id="projectPickerToolbar" action="project.html" method="get">
  <div class="field grow">
    <label for="projectPicker">Choose a project</label>
    <select id="projectPicker" name="key">${options}</select>
  </div>
  <button type="submit" class="btn">Open project</button>
  <a class="btn" href="index.html#projects">All projects</a>
  <span class="result-count">${projects.length} project(s)</span>
</form>
<div id="projectViews" data-default-project="${esc(defaultKey)}">
  ${sections || '<p class="empty-state">No projects found yet.</p>'}
</div>`;

  const script = `
(function () {
  const wrap = document.getElementById("projectViews");
  const sections = Array.from(document.querySelectorAll("[data-project-view]"));
  const select = document.getElementById("projectPicker");
  const keys = sections.map((s) => s.dataset.projectView);
  const FALLBACK = wrap ? wrap.dataset.defaultProject : "";
  function show(key) {
    if (!keys.includes(key)) key = keys.includes(FALLBACK) ? FALLBACK : keys[0] || "";
    sections.forEach((s) => { s.hidden = s.dataset.projectView !== key; });
    if (select) select.value = key;
    const active = sections.find((s) => s.dataset.projectView === key);
    const title = active ? active.querySelector(".lead-title") : null;
    if (title && title.textContent) document.title = title.textContent + " · Handoff Hub";
  }
  show(qs("key"));
  if (select) select.addEventListener("change", () => { show(select.value); setParam("key", select.value); });
  document.getElementById("projectPickerToolbar").addEventListener("submit", (ev) => {
    ev.preventDefault();
    show(select.value);
    setParam("key", select.value);
  });
})();`;

  return hubPage({
    page: "project.html",
    title: "Project",
    subtitle: "A plain-English view of one project notebook",
    body,
    script,
    now,
    gl,
  });
}
