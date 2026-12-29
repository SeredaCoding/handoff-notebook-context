// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Barras de intensidade na paleta do tema workbench (v0.3.0) | Antes: teal/azul/laranja antigos hardcoded | Depois: azul, violeta e ambar do tema
// Light-theme timeline HTML with SVG charts, intensity strip, filters and detail drawer.

import { escapeHtml, formatLocal, formatLocalWithOffset, localDateKey, localIsoWeek, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";
import { miniBar, stackedArea, stackedBars } from "./charts.mjs";
import {
  displayStatus,
  effectiveDecisions,
  effectivePending,
  effectiveSummary,
  effectiveThemes,
  noteLink,
} from "./ledger.mjs";
import { noteTitleFor } from "./extract.mjs";
import { buildFilterOptions, normalizeText, recordText, timelineCharts } from "./insights.mjs";

function statusClass(status) {
  const s = String(status || "").toLowerCase();
  return s === "done" ? "status-done" : s === "in progress" ? "status-progress" : s === "blocked" ? "status-blocked" : "";
}
function statusLabel(status) {
  return { done: "concluída", "in progress": "em andamento", blocked: "bloqueada", unknown: "desconhecida" }[status] || status;
}
function monthOf(ms) {
  const d = new Date(Number(ms));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function humanDuration(ms) {
  if (!ms || ms < 0) return "—";
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  return `${h}h${String(m % 60).padStart(2, "0")}`;
}

function renderSessionCard(r, { child = false, ledger, max } = {}) {
  const title = noteTitleFor(r);
  const status = displayStatus(r);
  const pending = effectivePending(r);
  const decisions = effectiveDecisions(r);
  const themes = effectiveThemes(r);
  const files = (r.filesTouched || []).slice(0, child ? 4 : 8);
  const search = normalizeText(recordText(r));
  const href = `../${noteLink(r)}`;
  const parent = r.parentId && ledger?.sessions?.[r.parentId];
  const goalFull = oneLine(r.goal || "", 800);
  const summaryText = oneLine(effectiveSummary(r) || "", child ? 360 : 700);
  const dur = r.durationMs || 0;
  const filesCount = (r.filesTouched || []).length;
  const parts = [];
  parts.push(
    `<article class="session ${child ? "child" : "root"}" data-session data-id="${escapeHtml(r.id)}" data-parent-id="${escapeHtml(
      r.parentId || ""
    )}" data-week="${escapeHtml(localIsoWeek(r.created))}" data-search="${escapeHtml(search)}" data-agent="${escapeHtml(
      r.agent || ""
    )}" data-status="${escapeHtml(status)}" data-worktree="${escapeHtml(r.worktree || "")}" data-areas="${escapeHtml(
      (r.areas || []).join(" ")
    )}" data-themes="${escapeHtml(themes.join(" "))}" data-month="${escapeHtml(monthOf(r.created))}">`
  );
  parts.push(
    `<div class="meta"><h3><a href="${href}">${escapeHtml(title)}</a></h3>` +
      `<span class="badge agent">${escapeHtml(r.agent || "agent ?")}</span>` +
      `<span class="badge ${statusClass(status)}">${escapeHtml(statusLabel(status))}</span>` +
      (r.worktree && r.worktree !== "main" ? `<span class="badge">${escapeHtml(r.worktree)}</span>` : "") +
      (child ? `<span class="badge neutral">subagente</span>` : "") +
      (child && parent ? `<a class="small" href="#root-${escapeHtml(r.parentId)}">↑ ${escapeHtml(oneLine(noteTitleFor(parent), 30))}</a>` : "") +
      `<span class="mono muted">${escapeHtml(r.id)}</span>` +
      `<button class="btn sm ghost detail-btn" type="button" data-detail="${escapeHtml(r.id)}">Ver detalhes</button></div>`
  );
  parts.push(`<div class="when">${escapeHtml(formatLocalWithOffset(r.created))} → ${escapeHtml(formatLocal(r.updated).slice(11))}</div>`);
  if (summaryText) parts.push(`<p class="summary" data-raw="${escapeHtml(summaryText)}">${escapeHtml(summaryText)}</p>`);
  if (!child) {
    parts.push(
      `<div class="intensity">` +
        `<span class="bar-label">Duração ${escapeHtml(humanDuration(dur))} ${miniBar(dur, max.duration, "#1f4fd8", `Duração: ${humanDuration(dur)}`)}</span>` +
        `<span class="bar-label">Arquivos ${filesCount} ${miniBar(filesCount, max.files, "#6a3fc7", `Arquivos tocados: ${filesCount}`)}</span>` +
        `<span class="bar-label">Pendências ${pending.length} ${miniBar(pending.length, Math.max(1, max.pending), "#9a5b06", `Pendências: ${pending.length}`)}</span>` +
        `</div>`
    );
  }
  const detailParts = [];
  if (r.goal) detailParts.push(`<p class="goal small" data-raw="${escapeHtml(goalFull)}"><strong>Pedido:</strong> ${escapeHtml(goalFull)}</p>`);
  if (decisions.length) detailParts.push(`<div class="small"><strong>Decisões</strong><ul>${decisions.slice(0, 6).map((d) => `<li>${escapeHtml(oneLine(d, 260))}</li>`).join("")}</ul></div>`);
  if (pending.length) detailParts.push(`<div class="small"><strong>Pendências</strong><ul>${pending.slice(0, 6).map((p) => `<li>${escapeHtml(oneLine(p, 260))}</li>`).join("")}</ul></div>`);
  if (files.length) {
    detailParts.push(
      `<div class="chips">${files.map((f) => `<span class="chip mono" title="${escapeHtml(f.path)}">${escapeHtml(f.path.split("/").slice(-2).join("/"))}</span>`).join("")}${
        filesCount > files.length ? `<span class="chip neutral">+${filesCount - files.length}</span>` : ""
      }</div>`
    );
  }
  if (themes.length) detailParts.push(`<div class="chips">${themes.map((t) => `<span class="badge neutral">${escapeHtml(t)}</span>`).join("")}</div>`);
  if (r.checks?.length || r.skills?.length) {
    detailParts.push(`<div class="small muted">${r.checks?.length ? `Checks: ${escapeHtml(r.checks.join(", "))}` : ""}${r.checks?.length && r.skills?.length ? " · " : ""}${r.skills?.length ? `Skills: ${escapeHtml(r.skills.join(", "))}` : ""}</div>`);
  }
  if (detailParts.length) parts.push(`<details class="fold"><summary>Pedido, decisões, pendências e arquivos</summary>${detailParts.join("")}</details>`);
  if (!child && r.childIds && r.childIds.length) {
    const kids = r.childIds.map((id) => ledger?.sessions?.[id]).filter(Boolean);
    if (kids.length) {
      parts.push('<details class="children-block" data-children>');
      parts.push(`<summary>Mostrar ${kids.length} subagente(s) deste trabalho</summary>`);
      for (const kid of kids.sort((a, b) => a.created - b.created)) parts.push(renderSessionCard(kid, { child: true, ledger, max }));
      parts.push("</details>");
    }
  }
  parts.push("</article>");
  return parts.join("\n");
}

export function renderTimelineHtml(ledger, ctx, records) {
  const options = buildFilterOptions(ledger);
  const byId = new Map(records.map((r) => [r.id, r]));
  const topLevel = records.filter((r) => !r.parentId || !byId.has(r.parentId));
  const days = new Map();
  for (const r of topLevel) {
    const key = localDateKey(r.created);
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(r);
  }
  const dayKeys = [...days.keys()].sort().reverse();
  const max = {
    duration: Math.max(1, ...records.map((r) => r.durationMs || 0)),
    files: Math.max(1, ...records.map((r) => (r.filesTouched || []).length)),
    pending: Math.max(1, ...records.map((r) => effectivePending(r).length)),
  };
  const dayGroups = dayKeys.map((key) => {
    const roots = days.get(key).sort((a, b) => b.created - a.created);
    const totalHere = roots.reduce((n, r) => n + 1 + (r.childIds || []).filter((id) => byId.has(id)).length, 0);
    return (
      `<section class="day-group" data-day="${escapeHtml(key)}"><h2 class="day">${escapeHtml(key)} <span class="muted">· ${totalHere} sessão(ões)</span></h2>` +
      roots.map((r) => renderSessionCard(r, { ledger, max })).join("\n") +
      "</section>"
    );
  });
  const rootsCount = records.filter((r) => !r.parentId).length;
  const pendingCount = records.reduce((n, r) => n + effectivePending(r).length, 0);
  const filesCount = new Set(records.flatMap((r) => (r.filesTouched || []).map((f) => f.path))).size;
  const span = records.length
    ? `${formatLocal(records[records.length - 1].created).slice(0, 10)} → ${formatLocal(records[0].created).slice(0, 10)}`
    : "—";
  const charts = timelineCharts(records);
  const chartTop = `
<div class="chart-grid">
  <div class="chart-panel"><h2>Atividade por semana</h2><p class="hint">Sessões raiz × subagentes. Clique numa barra para filtrar aquela semana.</p>${stackedBars({ rows: charts.activityRows, series: charts.activitySeries, width: 720, height: 190, ariaLabel: "Sessões por semana", legend: true })}</div>
  <div class="chart-panel"><h2>Temas ao longo do tempo</h2><p class="hint">Top 5 temas + Outros. Clique numa coluna para filtrar a semana; use a legenda para filtrar pelo tema.</p>${stackedArea({ rows: charts.themeRows, series: charts.themeSeries, width: 720, height: 190, ariaLabel: "Temas por semana", legend: true })}</div>
</div>`;
  const selectOptions = (list, allLabel) => `<option value="">${allLabel}</option>` + list.map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("");
  const details = {};
  for (const r of records) {
    details[r.id] = {
      id: r.id,
      title: noteTitleFor(r),
      date: formatLocalWithOffset(r.created),
      agent: r.agent,
      status: statusLabel(displayStatus(r)),
      worktree: r.worktree,
      outcome: r.outcome,
      goal: oneLine(r.goal || "", 1000),
      summary: oneLine(effectiveSummary(r) || "", 1600),
      decisions: effectiveDecisions(r).slice(0, 8),
      pending: effectivePending(r).slice(0, 8),
      files: (r.filesTouched || []).map((f) => f.path),
      themes: effectiveThemes(r),
      checks: r.checks || [],
      skills: r.skills || [],
      note: noteLink(r),
      parentId: r.parentId || null,
      children: (r.childIds || []).map((id) => ({ id, title: byId.get(id) ? noteTitleFor(byId.get(id)) : id })),
      tokens: r.tokens || null,
      messageCount: r.messageCount,
    };
  }
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${records.length}</div><div class="l">sessões</div><div class="small muted">${rootsCount} raízes · ${records.length - rootsCount} subagentes</div></div>
  <div class="card metric compact"><div class="n">${escapeHtml(span)}</div><div class="l">período</div><div class="small muted">${dayKeys.length} dia(s) com atividade</div></div>
  <div class="card metric"><div class="n">${filesCount}</div><div class="l">arquivos tocados</div></div>
  <div class="card metric"><div class="n">${pendingCount}</div><div class="l">pendências extraídas</div></div>
</div>
${chartTop}
<div class="toolbar sticky" role="search">
  <div class="field grow">
    <label for="q">Buscar</label>
    <input id="q" type="search" placeholder="Texto, título, arquivo, tema..." autocomplete="off">
  </div>
  <div class="field"><label for="agent">Agente</label><select id="agent">${selectOptions(options.agents, "Todos")}</select></div>
  <div class="field"><label for="status">Status</label><select id="status"><option value="">Todos</option>${options.statuses.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(statusLabel(s))}</option>`).join("")}</select></div>
  <div class="field"><label for="area">Área</label><select id="area">${selectOptions(options.areas, "Todas")}</select></div>
  <div class="field"><label for="theme">Tema</label><select id="theme">${selectOptions(options.themes, "Todos")}</select></div>
  <div class="field"><label for="worktree">Worktree</label><select id="worktree">${selectOptions(options.worktrees, "Todos")}</select></div>
  <div class="field"><label for="month">Mês</label><select id="month">${selectOptions(options.months, "Todos")}</select></div>
  <label class="check"><input type="checkbox" id="showSubs"> Mostrar subagentes</label>
  <span class="result-count" id="count"></span>
  <div id="activeFilters" class="chips" style="width:100%;margin-top:2px"></div>
</div>
<div id="groups">${dayGroups.join("\n") || '<div class="card empty-state">Nenhuma sessão encontrada.</div>'}</div>
<div class="load-more"><button class="btn" id="loadMore" type="button">Mostrar mais dias</button></div>
<div class="drawer-backdrop" id="drawerBackdrop" hidden></div>
<aside class="drawer-panel" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawerTitle" hidden>
  <button class="btn sm drawer-close" type="button" id="drawerClose">Fechar ✕</button>
  <div id="drawerBody"></div>
</aside>`;
  const script = `
(() => {
  const DETAILS = ${JSON.stringify(details).replace(/</g, "\\u003c")};
  const q = document.getElementById('q'), agent = document.getElementById('agent'), status = document.getElementById('status'), area = document.getElementById('area'), theme = document.getElementById('theme'), worktree = document.getElementById('worktree'), month = document.getElementById('month'), showSubs = document.getElementById('showSubs');
  const count = document.getElementById('count'), loadMore = document.getElementById('loadMore'), activeFilters = document.getElementById('activeFilters');
  const groups = [...document.querySelectorAll('.day-group')];
  const PAGE = 8;
  let visibleDays = PAGE;
  const params = new URLSearchParams(location.search);
  const state = { week: params.get('week') || '', session: params.get('session') || '' };
  function ensureOption(select, value) {
    if (!value) return;
    if (![...select.options].some((o) => o.value === value)) { const o = document.createElement('option'); o.value = value; o.textContent = value; select.appendChild(o); }
    select.value = value;
  }
  if (params.get('month')) ensureOption(month, params.get('month'));
  if (params.get('theme')) ensureOption(theme, params.get('theme'));
  if (params.get('agent')) ensureOption(agent, params.get('agent'));
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function highlight(el, term) {
    const raw = el.dataset.raw || '';
    el.textContent = raw;
    if (!term) return;
    const lower = raw.toLowerCase();
    let start = 0, idx, html = '';
    while ((idx = lower.indexOf(term, start)) >= 0) {
      html += esc(raw.slice(start, idx)) + '<mark>' + esc(raw.slice(idx, idx + term.length)) + '</mark>';
      start = idx + term.length;
    }
    if (!html) return;
    el.innerHTML = html + esc(raw.slice(start));
  }
  function matches(el, term) {
    if (state.week && el.dataset.week !== state.week) return false;
    if (state.session) {
      const rootId = el.closest('.session.root')?.dataset.id || '';
      if (el.dataset.id !== state.session && el.dataset.parentId !== state.session && rootId !== state.session) return false;
    }
    if (term && !el.dataset.search.includes(term)) return false;
    if (agent.value && el.dataset.agent !== agent.value) return false;
    if (status.value && el.dataset.status !== status.value) return false;
    if (area.value && !(el.dataset.areas || '').split(' ').includes(area.value)) return false;
    if (theme.value && !(el.dataset.themes || '').split(' ').includes(theme.value)) return false;
    if (worktree.value && el.dataset.worktree !== worktree.value) return false;
    if (month.value && el.dataset.month !== month.value) return false;
    return true;
  }
  function renderChips() {
    const chips = [];
    if (state.week) chips.push(['week', 'Semana ' + state.week]);
    if (state.session) chips.push(['session', 'Sessão ' + state.session.slice(-6)]);
    if (agent.value) chips.push(['agent', 'Agente: ' + agent.value]);
    if (status.value) chips.push(['status', 'Status: ' + status.value]);
    if (area.value) chips.push(['area', 'Área: ' + area.value]);
    if (theme.value) chips.push(['theme', 'Tema: ' + theme.value]);
    if (worktree.value) chips.push(['worktree', 'Worktree: ' + worktree.value]);
    if (month.value) chips.push(['month', 'Mês: ' + month.value]);
    activeFilters.innerHTML = chips.map(([k, label]) => '<button type="button" class="chip" data-clear="' + k + '" title="Remover filtro">' + esc(label) + ' ✕</button>').join('');
    activeFilters.querySelectorAll('[data-clear]').forEach((btn) => btn.addEventListener('click', () => {
      const k = btn.dataset.clear;
      if (k === 'week') state.week = '';
      else if (k === 'session') state.session = '';
      else document.getElementById(k).value = '';
      applyFilters(true);
    }));
  }
  function applyFilters(resetPage) {
    if (resetPage) visibleDays = PAGE;
    const term = (q.value || '').trim().toLowerCase();
    const active = Boolean(term || agent.value || status.value || area.value || theme.value || worktree.value || month.value || state.week || state.session);
    let matchedRoots = 0, matchedGroups = 0;
    const matchedGroupEls = [], matchedRootCounts = [];
    for (const group of groups) {
      const roots = [...group.querySelectorAll(':scope > .session.root')];
      let groupHas = false, groupRoots = 0;
      for (const root of roots) {
        const rootMatch = matches(root, term);
        const childEls = [...root.querySelectorAll('[data-children] > .session.child')];
        let childMatchAny = false;
        for (const child of childEls) {
          const ok = matches(child, term) || (state.session && (root.dataset.id === state.session || child.dataset.id === state.session) && !term);
          child.hidden = !ok;
          if (ok) childMatchAny = true;
          highlight(child.querySelector('.summary'), term);
          highlight(child.querySelector('.goal'), term);
        }
        const visible = rootMatch || childMatchAny;
        root.hidden = !visible;
        highlight(root.querySelector('.summary'), term);
        highlight(root.querySelector('.goal'), term);
        if (visible) {
          matchedRoots++; groupRoots++; groupHas = true;
          const details = root.querySelector(':scope > [data-children]');
          if (details) {
            if (term && childMatchAny) details.open = true;
            else if (state.session && (root.dataset.id === state.session || childMatchAny)) details.open = true;
            else if (showSubs.checked) details.open = true;
            else details.open = false;
          }
        }
      }
      group.hidden = !groupHas;
      if (groupHas) { matchedGroups++; matchedGroupEls.push(group); matchedRootCounts.push(groupRoots); }
    }
    let shownRoots = 0;
    for (let i = 0; i < matchedGroupEls.length; i++) {
      const showGroup = i < visibleDays;
      matchedGroupEls[i].hidden = !showGroup;
      if (showGroup) shownRoots += matchedRootCounts[i];
    }
    const remaining = Math.max(0, matchedGroups - visibleDays);
    loadMore.hidden = remaining === 0;
    loadMore.textContent = 'Mostrar mais dias (' + remaining + ' restantes)';
    count.textContent = shownRoots + ' de ' + document.querySelectorAll('.session.root').length + ' raiz(es) exibida(s) · ' + matchedGroups + ' dia(s)' + (active ? ' com filtros' : '');
    renderChips();
  }
  let debounce = null;
  q.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(() => applyFilters(true), 120); });
  for (const el of [agent, status, area, theme, worktree, month]) el.addEventListener('change', () => applyFilters(true));
  showSubs.addEventListener('change', () => applyFilters(false));
  loadMore.addEventListener('click', () => { visibleDays += PAGE; applyFilters(false); });
  document.querySelectorAll('[data-chart-key]').forEach((el) => {
    const toggle = () => { state.week = state.week === el.dataset.chartKey ? '' : el.dataset.chartKey; applyFilters(true); };
    el.addEventListener('click', toggle);
    el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); } });
  });
  document.querySelectorAll('[data-legend-key]').forEach((el) => el.addEventListener('click', () => {
    const key = el.dataset.legendKey;
    if (key === '__other') return;
    ensureOption(theme, theme.value === key ? '' : key);
    applyFilters(true);
  }));
  // Drawer
  const backdrop = document.getElementById('drawerBackdrop'), drawer = document.getElementById('drawer'), drawerBody = document.getElementById('drawerBody'), drawerClose = document.getElementById('drawerClose');
  let lastFocus = null;
  function esc2(s) { return esc(s); }
  function openDrawer(id) {
    const d = DETAILS[id];
    if (!d) return;
    lastFocus = document.activeElement;
    const files = d.files.slice(0, 30).map((f) => '<li class="mono">' + esc2(f) + '</li>').join('');
    const list = (arr) => arr.length ? '<ul>' + arr.map((x) => '<li>' + esc2(x) + '</li>').join('') + '</ul>' : '<p class="small muted">Nenhum registro.</p>';
    drawerBody.innerHTML = '<h2 id="drawerTitle">' + esc2(d.title) + '</h2>' +
      '<p class="small muted">' + esc2(d.date) + ' · ' + esc2(d.agent || 'agent ?') + ' · ' + esc2(d.status) + (d.worktree && d.worktree !== 'main' ? ' · ' + esc2(d.worktree) : '') + ' · <span class="mono">' + esc2(d.id) + '</span></p>' +
      '<p><a class="btn sm primary" href="../' + esc2(d.note) + '">Abrir nota →</a> <a class="btn sm" href="#root-' + esc2(d.id) + '">Ver na timeline</a></p>' +
      '<h4>Resumo</h4><p>' + esc2(d.summary || '(sem resumo)') + '</p>' +
      '<h4>Pedido</h4><p>' + esc2(d.goal || '(sem pedido)') + '</p>' +
      '<h4>Decisões</h4>' + list(d.decisions) +
      '<h4>Pendências</h4>' + list(d.pending) +
      '<h4>Arquivos (' + d.files.length + ')</h4>' + (d.files.length ? '<ul>' + files + '</ul>' + (d.files.length > 30 ? '<p class="small muted">… +' + (d.files.length - 30) + ' arquivos no ledger</p>' : '') : '<p class="small muted">Nenhum arquivo capturado.</p>') +
      (d.themes.length ? '<h4>Temas</h4><div class="chips">' + d.themes.map((t) => '<span class="chip">' + esc2(t) + '</span>').join('') + '</div>' : '') +
      (d.children.length ? '<h4>Subagentes</h4><ul>' + d.children.map((c) => '<li><a href="#" data-open-child="' + esc2(c.id) + '">' + esc2(c.title) + '</a></li>').join('') + '</ul>' : '') +
      '<p class="small muted" style="margin-top:14px">Snapshot histórico: confirme o estado atual do repositório antes de reutilizar decisões.</p>';
    drawer.hidden = false; backdrop.hidden = false;
    drawerBody.querySelectorAll('[data-open-child]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); openDrawer(a.dataset.openChild); }));
    drawerClose.focus();
  }
  function closeDrawer() {
    drawer.hidden = true; backdrop.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.querySelectorAll('[data-detail]').forEach((btn) => btn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); openDrawer(btn.dataset.detail); }));
  drawerClose.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !drawer.hidden) closeDrawer(); });
  applyFilters(true);
})();`;
  return htmlPage({
    title: "Timeline — caderno de sessões",
    subtitle: "Linha do tempo narrativa das sessões do OpenCode",
    project: ctx.key,
    active: "timeline.html",
    body,
    script,
    extraCss: `.toolbar.sticky { position: sticky; top: 0; z-index: 8; box-shadow: 0 8px 20px -16px rgba(16,24,40,.4); } .day { position: static; } .chart-panel + .chart-panel { margin-top: 0; }`,
  });
}
