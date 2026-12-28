// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: paginas index (portfolio/visao do dia), timeline e busca global

// Global hub pages: portfolio + daily view (index), global timeline, global search.

import { stackedBars } from "../charts.mjs";
import { buildSearchIndex } from "../hubstore.mjs";
import {
  ago,
  badge,
  DAY_MS,
  esc,
  fmt,
  hubPage,
  kindBadge,
  localIsoWeek,
  nowStamp,
  PALETTE,
  projectLink,
  safeJson,
  statusBadge,
  taskStatusBadge,
  themeChips,
} from "./base.mjs";

function eventSummaryText(s) {
  return s.parentId ? s.summary || s.goal : s.summary || s.goal;
}

function recentHandoffs(gl, limit = 12) {
  const items = [];
  for (const note of gl.manualNotes || []) {
    items.push({
      kind: "manual",
      project: note.project,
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

function attentionBriefing(t) {
  return [
    `Projeto: ${t.project}`,
    `Fio: ${t.text}`,
    `Categoria: ${t.category}`,
    `Idade: ${t.ageDays} dia(s)`,
    `Confiança: ${t.confidenceLabel || "-"}`,
    `Fonte: ${t.sourceTitle}`,
    `Link: ${t.href}`,
  ].join("\n");
}

export function renderIndexPage(gl, { now = gl.now || Date.now() } = {}) {
  const totals = gl.totals;
  const since7 = now - 7 * DAY_MS;
  const recentSessions = gl.sessions.filter((s) => s.created >= since7);
  const recentNotes = gl.manualNotes.filter((n) => n.date >= since7);
  const recentDecisions = gl.decisions.filter((d) => d.date >= since7);
  const projects = gl.projects || [];
  const attention = (gl.attention || []).slice(0, 10);
  const pendingTop = (gl.pending || []).slice(0, 6);
  const handoffs = recentHandoffs(gl, 12);

  const projectByKey = new Map(projects.map((p) => [p.key, p]));
  const resumeThread = attention.find((t) => t.category !== "sem-retomada") || attention[0] || null;
  const latestProject = projects.find((p) => p.lastHandoff) || null;
  let resumeHtml = `<div class="resume"><div class="r-label">Sugestão de retomada</div>`;
  if (resumeThread) {
    resumeHtml += `<div class="r-text">${esc(resumeThread.text)}</div>
      <div class="small muted">Projeto ${esc(resumeThread.project)} · ${esc(resumeThread.category)} · ${resumeThread.ageDays} dia(s) · <a href="${esc(resumeThread.href)}">abrir fio</a></div>`;
  } else if (latestProject && latestProject.lastHandoff) {
    resumeHtml += `<div class="r-text">${esc(latestProject.lastHandoff.title)}</div>
      <div class="small muted">Projeto ${esc(latestProject.key)} · ${esc(fmt(latestProject.lastHandoff.date))} · <a href="${esc(latestProject.lastHandoff.href)}">abrir handoff</a></div>`;
  } else {
    resumeHtml += `<div class="r-text">Sem atividade registrada ainda.</div>`;
  }
  resumeHtml += `</div>`;

  const hero = `
<section class="hero-summary" id="daily">
  <div class="hub-section-head" style="margin-top:0">
    <h2>Visão do dia — ${esc(gl.day)}</h2>
    ${nowStamp(now)}
  </div>
  <div class="kv-grid">
    <div class="kv"><div class="n">${recentSessions.length}</div><div class="l">sessões (7 dias)</div></div>
    <div class="kv"><div class="n">${recentNotes.length}</div><div class="l">handoffs manuais (7 dias)</div></div>
    <div class="kv"><div class="n">${recentDecisions.length}</div><div class="l">decisões (7 dias)</div></div>
    <div class="kv"><div class="n">${totals.pending}</div><div class="l">pendências abertas</div></div>
    <div class="kv"><div class="n">${totals.claimsOpen}</div><div class="l">claims abertos</div></div>
    <div class="kv"><div class="n">${totals.conflicts}</div><div class="l">conflitos</div></div>
  </div>
  ${resumeHtml}
  ${
    pendingTop.length
      ? `<div class="small muted" style="margin-top:8px">Pendências recentes</div><ul>${pendingTop
          .map(
            (p) =>
              `<li><a class="badge" href="?project=${encodeURIComponent(p.project)}">${esc(p.project)}</a> ${esc(p.text)} <a class="small" href="${esc(p.link)}">origem</a></li>`
          )
          .join("")}</ul>`
      : ""
  }
  ${totals.claimsOpen ? `<p class="small muted" style="margin-top:8px">Há claims abertos — veja <a href="claims.html">Claims</a> e conflitos antes de editar em paralelo.</p>` : ""}
</section>`;

  const kpis = `
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.projects}</div><div class="l">projetos</div><div class="small muted">${totals.active} ativo(s) · ${totals.paused} parado(s) · ${totals.archived} arquivado(s)</div></div>
  <div class="card metric"><div class="n">${totals.sessions}</div><div class="l">sessões</div><div class="small muted">${totals.roots} raiz(es) · ${totals.subagents} subagente(s)</div></div>
  <div class="card metric"><div class="n">${totals.manualNotes + totals.retroNotes}</div><div class="l">notas / handoffs</div><div class="small muted">${totals.manualNotes} manual(is) · ${totals.retroNotes} retroativa(s)</div></div>
  <div class="card metric"><div class="n">${totals.decisions}</div><div class="l">decisões</div><div class="small muted">${totals.pending} pendência(s)</div></div>
  <div class="card metric"><div class="n">${totals.threads}</div><div class="l">fios canônicos</div><div class="small muted">${totals.attention} em atenção</div></div>
  <div class="card metric"><div class="n">${totals.claimsOpen}</div><div class="l">claims abertos</div><div class="small muted">${totals.claimsExpired} expirado(s) · ${totals.claimsDone} concluído(s)</div></div>
</div>`;

  const attentionHtml = attention.length
    ? `<section id="attention">${attention
        .map((t, i) => {
          const catClass = ["retomar", "aguardando", "pergunta"].includes(t.category) ? `cat-${t.category}` : "cat-sem-retomada";
          return `<div class="attention-item">
            <span class="idx">${i + 1}</span>
            <div class="body">
              <div class="row">
                <a class="badge" href="?project=${encodeURIComponent(t.project)}">${esc(t.project)}</a>
                <span class="badge ${catClass}">${esc(t.category)}</span>
                ${badge(`${t.ageDays} dia(s)`)}${badge(t.confidenceLabel || "confiança ?")}
                ${t.sourceCount > 1 ? badge(`${t.sourceCount} fontes`, "accent") : ""}
              </div>
              <div class="thread-text">${esc(t.text)}</div>
              <div class="small muted">Fonte: ${esc(t.sourceTitle)} · ${esc(fmt(t.createdAt))}${t.files && t.files.length ? ` · ${esc(t.files.slice(0, 3).join(", "))}` : ""}</div>
              <div class="briefing-actions">
                <button type="button" class="btn sm copy-btn" data-copy="${esc(attentionBriefing(t))}">Copiar briefing</button>
                <a class="btn sm" href="${esc(t.href)}">Abrir fio</a>
                <a class="btn sm" href="../${encodeURIComponent(t.project)}/views/threads.html">Fios do projeto</a>
              </div>
            </div>
          </div>`;
        })
        .join("")}</section>`
    : `<section id="attention"><p class="empty-state">Nenhum fio precisa de atenção agora.</p></section>`;

  const statusOptions = [
    ["", "Todos os status"],
    ["active", "Ativos"],
    ["paused", "Parados"],
    ["archived", "Arquivados"],
  ];
  const projectOptions = ["", ...projects.map((p) => p.key)];
  const allThemes = [...new Set(projects.flatMap((p) => (p.themesTop || []).map((t) => t.name)))].sort();

  const projectCards = projects
    .map((p) => {
      const themes = (p.themesTop || []).map((t) => t.name);
      const last = p.lastHandoff;
      const tags = [...themes, ...(p.workspaces || []), p.key].map((x) => String(x).toLowerCase());
      const searchText = [p.key, ...(p.workspaces || []), ...themes, last ? last.title : ""].join(" ").toLowerCase();
      return `<article class="card project-card" data-key="${esc(p.key)}" data-status="${esc(p.status)}" data-tags="${esc(tags.join("|"))}" data-search="${esc(searchText)}">
        <div class="card-head">
          <h3><a href="../${encodeURIComponent(p.key)}/views/index.html">${esc(p.key)}</a></h3>
          ${statusBadge(p.status)}
          ${p.rootsAvailable === false ? badge("raiz indisponível", "level-info") : ""}
        </div>
        ${p.workspaces && p.workspaces.length ? `<div class="small muted">workspace: ${esc(p.workspaces.join(", "))}</div>` : ""}
        ${
          last
            ? `<div class="last-handoff"><div class="small muted">${esc(fmt(last.date))} · ${kindBadge(last.kind)}</div><div class="lh-title"><a href="${esc(last.href)}">${esc(last.title)}</a></div></div>`
            : `<div class="small muted">Sem handoff registrado.</div>`
        }
        <div class="kv-grid">
          <div class="kv"><div class="n">${p.counts.sessions}</div><div class="l">sessões</div></div>
          <div class="kv"><div class="n">${p.counts.notes}</div><div class="l">notas</div></div>
          <div class="kv"><div class="n">${p.counts.pending}</div><div class="l">pendências</div></div>
          <div class="kv"><div class="n">${p.counts.attentionThreads}</div><div class="l">atenção</div></div>
        </div>
        ${themeChips(themes)}
        <div class="actions">
          <a class="btn sm" href="../${encodeURIComponent(p.key)}/views/index.html">Notebook</a>
          <a class="btn sm" href="../${encodeURIComponent(p.key)}/views/timeline.html">Timeline</a>
          <a class="btn sm" href="../${encodeURIComponent(p.key)}/views/threads.html">Fios</a>
          <a class="btn sm" href="../${encodeURIComponent(p.key)}/views/digest.html">Digest</a>
        </div>
      </article>`;
    })
    .join("\n");

  const handoffHtml = handoffs.length
    ? `<div class="table-wrap"><table>
      <thead><tr><th>Data</th><th>Projeto</th><th>Tipo</th><th>Handoff</th><th>Status</th></tr></thead>
      <tbody>${handoffs
        .map(
          (h) => `<tr>
        <td class="mono" style="white-space:nowrap">${esc(fmt(h.date))}</td>
        <td><a class="badge" href="?project=${encodeURIComponent(h.project)}">${esc(h.project)}</a></td>
        <td>${kindBadge(h.kind)}</td>
        <td><a href="${esc(h.href)}">${esc(h.title)}</a>${h.summary ? `<div class="table-sub">${esc(h.summary)}</div>` : ""}</td>
        <td>${taskStatusBadge(h.status) || '<span class="muted small">—</span>'}</td>
      </tr>`
        )
        .join("")}</tbody></table></div>`
    : `<p class="empty-state">Nenhum handoff ainda.</p>`;

  const body = `
${hero}
${kpis}

<h2>Buscar e filtrar projetos</h2>
<form class="toolbar hub-toolbar" id="projectToolbar" action="search.html" method="get">
  <div class="field grow">
    <label for="hubQ">Busca rápida (Enter busca em tudo)</label>
    <input type="search" id="hubQ" name="q" placeholder="Projeto, tema, handoff...">
  </div>
  <div class="field">
    <label for="statusFilter">Status</label>
    <select id="statusFilter">${statusOptions.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="projectFilter">Projeto</label>
    <select id="projectFilter">${projectOptions.map((k) => `<option value="${esc(k)}">${k ? esc(k) : "Todos os projetos"}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="tagFilter">Tema / tag</label>
    <input type="text" id="tagFilter" list="themeList" placeholder="ex.: phinx">
    <datalist id="themeList">${allThemes.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist>
  </div>
  <button type="button" class="btn" id="clearFilters">Limpar</button>
  <span class="result-count" id="projectCount">${projects.length} projeto(s)</span>
</form>

<div class="hub-section-head"><h2>Precisa da sua atenção</h2><span class="small muted">Fios canônicos entre projetos, ordenados por prioridade</span></div>
${attentionHtml}

<div class="hub-section-head"><h2>Projetos</h2><span class="small muted">Ativos, parados e arquivados (defina em <span class="mono">hub-config.json</span>)</span></div>
<div class="hub-grid" id="projectGrid">${projectCards || '<p class="empty-state">Nenhum projeto encontrado em HANDOFF_HOME.</p>'}</div>

<h2>Últimos handoffs</h2>
${handoffHtml}

<h2>Manutenção do hub</h2>
<div class="view-grid">
  <div class="card view-card"><h3>Atualizar tudo</h3><p>Atualiza views dos projetos alterados e reconstrói o hub de forma incremental.</p><pre>node hub.mjs update</pre><a class="btn sm" href="health.html">Ver saúde</a></div>
  <div class="card view-card"><h3>Reconstruir o hub</h3><p>Força a leitura de todos os stores e regera as 9 páginas globais.</p><pre>node hub.mjs build --force</pre><a class="btn sm" href="archive.html">Ver arquivo</a></div>
  <div class="card view-card"><h3>Arquivar projeto</h3><p>Marca um projeto como arquivado no hub, sem apagar nenhuma nota.</p><pre>node hub.mjs archive &lt;chave&gt;</pre><a class="btn sm" href="claims.html">Ver claims</a></div>
</div>`;

  const script = `
(function () {
  const statusSel = document.getElementById("statusFilter");
  const projectSel = document.getElementById("projectFilter");
  const tagInput = document.getElementById("tagFilter");
  const qInput = document.getElementById("hubQ");
  const count = document.getElementById("projectCount");
  const cards = Array.from(document.querySelectorAll(".project-card"));
  function stateFromUrl() {
    return { status: qs("status"), project: qs("project"), tag: qs("tag"), q: qs("q") };
  }
  function apply(updateUrl) {
    const status = statusSel.value;
    const project = projectSel.value;
    const tag = tagInput.value.trim().toLowerCase();
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) {
      setParam("status", status);
      setParam("project", project);
      setParam("tag", tag);
      setParam("q", q);
    }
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
    if (count) count.textContent = visible + " de " + cards.length + " projeto(s)";
  }
  const init = stateFromUrl();
  if (init.status) statusSel.value = init.status;
  if (init.project) projectSel.value = init.project;
  if (init.tag) tagInput.value = init.tag;
  if (init.q) qInput.value = init.q;
  statusSel.addEventListener("change", () => apply(true));
  projectSel.addEventListener("change", () => apply(true));
  tagInput.addEventListener("input", debounce(() => apply(true), 150));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("clearFilters").addEventListener("click", () => {
    statusSel.value = ""; projectSel.value = ""; tagInput.value = ""; qInput.value = "";
    apply(true);
  });
  const form = document.getElementById("projectToolbar");
  form.addEventListener("submit", (ev) => {
    const q = qInput.value.trim();
    if (!q) { ev.preventDefault(); return; }
  });
  apply(false);
  if (location.search.includes("project=") && init.project) {
    const card = document.querySelector('.project-card[data-key="' + CSS.escape(init.project) + '"]');
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "center" });
  }
})();`;

  return hubPage({
    page: "index.html",
    title: "Hub global de handoffs",
    subtitle: "Portfólio entre projetos: visão do dia, atenção global, projetos e últimos handoffs",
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
      date: s.created,
      title: s.title,
      status: s.status,
      summary: eventSummaryText(s),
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

export function renderTimelinePage(gl, { now = gl.now || Date.now() } = {}) {
  const events = collectEvents(gl);
  const projectKeys = [...new Set([...(gl.projects || []).map((p) => p.key), ...events.map((e) => e.project)])].sort();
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
  const series = topProjects.map((k, i) => ({ key: k, label: k, color: PALETTE[i % PALETTE.length] }));
  if (hasOthers) series.push({ key: "__others", label: "Outros", color: "#64748b" });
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
      title: `${week}: ${w.total} evento(s) — clique para filtrar a semana`,
    };
  });
  const chartHtml = chartRows.length
    ? stackedBars({
        rows: chartRows,
        series,
        width: 1000,
        height: 230,
        ariaLabel: "Eventos por semana empilhados por projeto",
        legend: true,
      })
    : `<p class="empty-state">Sem eventos para desenhar o gráfico.</p>`;
  const weeksDesc = [...weekCounts.keys()].sort().reverse();
  const cardHtml = events
    .map((e) => {
      const cls = e.type === "manual" ? "manual" : e.kind === "subagent" ? "child" : "session-root";
      const kind = e.kind === "manual" ? "Handoff manual" : e.kind === "subagent" ? "Subagente" : "Sessão";
      const searchText = [e.project, e.title, e.summary, kind, ...(e.themes || []), ...(e.files || [])].join(" ").toLowerCase();
      const chips = [...(e.themes || []).slice(0, 4).map((t) => `<span class="chip">${esc(t)}</span>`), ...(e.files || []).slice(0, 3).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`)].join("");
      return `<article class="event-card ${cls}" data-project="${esc(e.project)}" data-week="${esc(localIsoWeek(e.date))}" data-date="${e.date}" data-kind="${esc(e.kind)}" data-search="${esc(searchText)}">
        <div class="meta">
          <span class="when mono small muted">${esc(fmt(e.date))}</span>
          ${badge(kind, e.kind === "manual" ? "kind-manual" : e.kind === "subagent" ? "neutral" : "kind-retro")}
          <a class="badge" href="../${encodeURIComponent(e.project)}/views/index.html">${esc(e.project)}</a>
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
  <h2>Atividade semanal por projeto</h2>
  <p class="hint">Últimas ${chartRows.length} semana(s) com eventos; clique numa barra para filtrar a semana na lista abaixo. ${events.length} evento(s) no total.</p>
  ${chartHtml}
</div>

<form class="toolbar hub-toolbar" id="timelineToolbar" action="timeline.html" method="get">
  <div class="field">
    <label for="tlProject">Projeto</label>
    <select id="tlProject"><option value="">Todos os projetos</option>${projectKeys.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="tlWeek">Semana</label>
    <select id="tlWeek"><option value="">Todas as semanas</option>${weeksDesc.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join("")}</select>
  </div>
  <div class="field">
    <label for="tlPeriod">Período</label>
    <select id="tlPeriod">
      <option value="">Todo o período</option>
      <option value="7">Últimos 7 dias</option>
      <option value="30">Últimos 30 dias</option>
      <option value="90">Últimos 90 dias</option>
      <option value="365">Últimos 365 dias</option>
    </select>
  </div>
  <div class="field">
    <label for="tlQ">Texto</label>
    <input type="search" id="tlQ" placeholder="título, resumo, tema, arquivo">
  </div>
  <button type="button" class="btn" id="tlClear">Limpar</button>
  <span class="result-count" id="tlCount">${events.length} evento(s)</span>
</form>

<div id="tlList" data-now="${now}">
  ${cardHtml || '<p class="empty-state">Nenhum evento registrado.</p>'}
</div>
<div class="load-more"><button type="button" class="btn" id="tlMore" hidden>Carregar mais</button></div>`;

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
  const NOW = Number(list.dataset.now) || Date.now();
  const PAGE = 40;
  let shown = PAGE;
  function getFilters() {
    return { project: projectSel.value, week: weekSel.value, period: periodSel.value, q: qInput.value.trim().toLowerCase() };
  }
  function apply(updateUrl, keepPage) {
    const f = getFilters();
    if (updateUrl) {
      setParam("project", f.project); setParam("week", f.week); setParam("period", f.period); setParam("q", f.q);
    }
    if (!keepPage) shown = PAGE;
    const cutoff = f.period ? NOW - Number(f.period) * 86400000 : null;
    const matched = cards.filter((c) => {
      if (f.project && c.dataset.project !== f.project) return false;
      if (f.week && c.dataset.week !== f.week) return false;
      if (cutoff != null && Number(c.dataset.date) < cutoff) return false;
      if (f.q && !(c.dataset.search || "").includes(f.q)) return false;
      return true;
    });
    const set = new Set(matched.slice(0, shown));
    for (const c of cards) c.hidden = !set.has(c);
    count.textContent = matched.length + " evento(s)" + (matched.length > shown ? " (mostrando " + shown + ")" : "");
    more.hidden = matched.length <= shown;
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
    title: "Timeline global",
    subtitle: "Atividade de todos os projetos por semana, com filtros por projeto, semana e período",
    body,
    script,
    now,
  });
}

function searchItemHtml(item) {
  const kindClass = item.kind === "Sessão" ? "kind-retro" : item.kind === "Handoff" ? "kind-manual" : item.kind === "Decisão" ? "accent" : "neutral";
  return `<article class="result-item">
    <div class="meta">
      <span class="when mono small muted">${esc(fmt(item.date))}</span>
      ${badge(item.kind, kindClass)}
      <a class="badge" href="index.html?project=${encodeURIComponent(item.project)}">${esc(item.project)}</a>
      ${item.kind === "Sessão" ? taskStatusBadge(item.status) : ""}
      <h3><a href="${esc(item.href)}">${esc(item.title)}</a></h3>
    </div>
    ${item.sub ? `<p>${esc(item.sub)}</p>` : ""}
  </article>`;
}

export function renderSearchPage(gl, { now = gl.now || Date.now() } = {}) {
  const index = buildSearchIndex(gl);
  const kinds = [...new Set(index.map((i) => i.kind))];
  const projectKeys = [...new Set([...(gl.projects || []).map((p) => p.key), ...index.map((i) => i.project)])].sort();
  const initial = index.slice(0, 20).map(searchItemHtml).join("");
  const body = `
<form class="toolbar hub-toolbar" id="searchToolbar" action="search.html" method="get">
  <div class="field grow">
    <label for="searchQ">Busca global</label>
    <input type="search" id="searchQ" name="q" placeholder="palavra, projeto, tema, arquivo, sessão..." autocomplete="off">
  </div>
  <div class="field">
    <label for="searchKind">Tipo</label>
    <select id="searchKind" name="kind">
      <option value="">Todos os tipos</option>
      ${kinds.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}
    </select>
  </div>
  <div class="field">
    <label for="searchProject">Projeto</label>
    <select id="searchProject" name="project">
      <option value="">Todos os projetos</option>
      ${projectKeys.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}
    </select>
  </div>
  <button type="submit" class="btn primary">Buscar</button>
  <button type="button" class="btn" id="searchClear">Limpar</button>
  <span class="result-count" id="searchCount">${index.length} item(ns) indexado(s)</span>
</form>
<p class="small muted">Índice embutido com sessões, handoffs manuais, decisões e fios canônicos de todos os projetos. Os links abrem o arquivo ou a view do projeto correspondente.</p>
<div id="searchResults">${initial}</div>
<div class="load-more"><button type="button" class="btn" id="searchMore" hidden>Mostrar mais</button></div>
<script id="search-index" type="application/json">${safeJson(index)}</script>`;

  const script = `
(function () {
  const items = JSON.parse(document.getElementById("search-index").textContent || "[]");
  const qInput = document.getElementById("searchQ");
  const kindSel = document.getElementById("searchKind");
  const projectSel = document.getElementById("searchProject");
  const results = document.getElementById("searchResults");
  const count = document.getElementById("searchCount");
  const more = document.getElementById("searchMore");
  const PAGE = 50;
  let matches = items;
  let shown = PAGE;
  function render() {
    const slice = matches.slice(0, shown);
    if (!slice.length) {
      results.innerHTML = '<p class="empty-state">Nenhum resultado para os filtros atuais.</p>';
    } else {
      results.innerHTML = slice.map((item) => {
        const kindClass = item.kind === "Sessão" ? "kind-retro" : item.kind === "Handoff" ? "kind-manual" : item.kind === "Decisão" ? "accent" : "neutral";
        return '<article class="result-item"><div class="meta">' +
          '<span class="when mono small muted">' + escHtml(fmtDate(item.date)) + '</span>' +
          '<span class="badge ' + kindClass + '">' + escHtml(item.kind) + '</span>' +
          '<a class="badge" href="index.html?project=' + encodeURIComponent(item.project) + '">' + escHtml(item.project) + '</a>' +
          '<h3><a href="' + escHtml(item.href) + '">' + escHtml(item.title) + '</a></h3></div>' +
          (item.sub ? '<p>' + escHtml(item.sub) + '</p>' : '') + '</article>';
      }).join("");
    }
    count.textContent = matches.length + " resultado(s) de " + items.length + (matches.length > shown ? " (mostrando " + shown + ")" : "");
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
    title: "Busca global",
    subtitle: "Pesquise em sessões, handoffs, decisões e fios de todos os projetos",
    body,
    script,
    now,
  });
}
