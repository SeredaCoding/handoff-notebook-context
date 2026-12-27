// Light-theme timeline HTML for timeline.mjs.

import { escapeHtml, formatLocal, formatLocalWithOffset, localDateKey, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";
import {
  displayStatus,
  effectiveDecisions,
  effectivePending,
  effectiveSummary,
  effectiveThemes,
  noteLink,
} from "./ledger.mjs";
import { noteTitleFor } from "./extract.mjs";
import { buildFilterOptions, normalizeText, recordText } from "./insights.mjs";

function statusClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "done") return "status-done";
  if (s === "in progress") return "status-progress";
  if (s === "blocked") return "status-blocked";
  return "";
}

function statusLabel(status) {
  const map = { done: "concluída", "in progress": "em andamento", blocked: "bloqueada", unknown: "desconhecida" };
  return map[status] || status;
}

function monthOf(ms) {
  const d = new Date(Number(ms));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function renderSessionCard(r, { child = false, ledger } = {}) {
  const title = noteTitleFor(r);
  const status = displayStatus(r);
  const pending = effectivePending(r);
  const decisions = effectiveDecisions(r);
  const themes = effectiveThemes(r);
  const files = (r.filesTouched || []).slice(0, child ? 3 : 6);
  const search = normalizeText(recordText(r));
  const href = `../${noteLink(r)}`;
  const parent = r.parentId && ledger?.sessions?.[r.parentId];
  const parts = [];
  parts.push(
    `<article class="session ${child ? "child" : "root"}" data-session data-parent-id="${escapeHtml(r.parentId || "")}" data-search="${escapeHtml(search)}" data-agent="${escapeHtml(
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
      (child && parent ? `<a class="small" href="#root-${escapeHtml(r.parentId)}">↑ ${escapeHtml(oneLine(noteTitleFor(parent), 32))}</a>` : "") +
      `<span class="mono muted">${escapeHtml(r.id)}</span></div>`
  );
  parts.push(`<div class="when">${escapeHtml(formatLocalWithOffset(r.created))} → ${escapeHtml(formatLocal(r.updated).slice(11))}</div>`);
  if (r.goal) parts.push(`<p class="goal"><strong>Pedido:</strong> ${escapeHtml(oneLine(r.goal, child ? 260 : 520))}</p>`);
  if (effectiveSummary(r)) parts.push(`<p class="summary">${escapeHtml(oneLine(effectiveSummary(r), child ? 320 : 640))}</p>`);
  if (decisions.length || pending.length) {
    parts.push('<details class="fold">');
    parts.push(`<summary>${decisions.length ? `Decisões (${decisions.length})` : ""}${decisions.length && pending.length ? " · " : ""}${pending.length ? `Pendências (${pending.length})` : ""}</summary>`);
    parts.push('<div class="small">');
    if (decisions.length) parts.push(`<div><strong>Decisões</strong><ul>${decisions.slice(0, 5).map((d) => `<li>${escapeHtml(oneLine(d, 220))}</li>`).join("")}</ul></div>`);
    if (pending.length) parts.push(`<div><strong>Pendências</strong><ul>${pending.slice(0, 5).map((p) => `<li>${escapeHtml(oneLine(p, 220))}</li>`).join("")}</ul></div>`);
    parts.push("</div></details>");
  }
  if (files.length) {
    parts.push(
      `<div class="chips">${files
        .map((f) => `<span class="chip mono" title="${escapeHtml(f.path)}">${escapeHtml(f.path.split("/").slice(-2).join("/"))}</span>`)
        .join("")}${(r.filesTouched || []).length > files.length ? `<span class="chip neutral">+${r.filesTouched.length - files.length}</span>` : ""}</div>`
    );
  }
  if (themes.length) {
    parts.push(`<div class="chips">${themes.map((t) => `<span class="badge neutral">${escapeHtml(t)}</span>`).join("")}</div>`);
  }
  if (!child && r.childIds && r.childIds.length) {
    const kids = r.childIds.map((id) => ledger?.sessions?.[id]).filter(Boolean);
    if (kids.length) {
      parts.push('<details class="children-block" data-children>');
      parts.push(`<summary>Mostrar ${kids.length} subagente(s) deste trabalho</summary>`);
      for (const kid of kids.sort((a, b) => a.created - b.created)) parts.push(renderSessionCard(kid, { child: true, ledger }));
      parts.push("</details>");
    }
  }
  parts.push("</article>");
  return parts.join("\n");
}

export function renderTimelineHtml(ledger, ctx, records) {
  const options = buildFilterOptions(ledger);
  const byId = new Map(records.map((r) => [r.id, r]));
  const renderedChildIds = new Set();
  for (const r of records) if (r.parentId && byId.has(r.parentId)) renderedChildIds.add(r.id);
  const topLevel = records.filter((r) => !r.parentId || !byId.has(r.parentId));
  const days = new Map();
  for (const r of topLevel) {
    const key = localDateKey(r.created);
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(r);
  }
  const dayKeys = [...days.keys()].sort().reverse();
  const dayGroups = [];
  for (const key of dayKeys) {
    const roots = days.get(key).sort((a, b) => b.created - a.created);
    const totalHere = roots.reduce((n, r) => n + 1 + (r.childIds || []).filter((id) => byId.has(id)).length, 0);
    dayGroups.push(
      `<section class="day-group" data-day="${escapeHtml(key)}"><h2 class="day">${escapeHtml(key)} <span class="muted">· ${totalHere} sessão(ões)</span></h2>` +
        roots.map((r) => renderSessionCard(r, { ledger })).join("\n") +
        "</section>"
    );
  }

  const rootsCount = records.filter((r) => !r.parentId).length;
  const pendingCount = records.reduce((n, r) => n + effectivePending(r).length, 0);
  const filesCount = new Set(records.flatMap((r) => (r.filesTouched || []).map((f) => f.path))).size;
  const span = records.length
    ? `${formatLocal(records[records.length - 1].created).slice(0, 10)} → ${formatLocal(records[0].created).slice(0, 10)}`
    : "—";

  const selectOptions = (list, allLabel) => `<option value="">${allLabel}</option>` + list.map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("");
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${records.length}</div><div class="l">sessões</div><div class="small muted">${rootsCount} raízes · ${records.length - rootsCount} subagentes</div></div>
  <div class="card metric compact"><div class="n">${escapeHtml(span)}</div><div class="l">período</div><div class="small muted">${dayKeys.length} dia(s) com atividade</div></div>
  <div class="card metric"><div class="n">${filesCount}</div><div class="l">arquivos tocados</div></div>
  <div class="card metric"><div class="n">${pendingCount}</div><div class="l">pendências extraídas</div></div>
</div>
<div class="toolbar sticky" role="search">
  <div class="field grow">
    <label for="q">Buscar</label>
    <input id="q" type="search" placeholder="Texto, título, arquivo, tema..." autocomplete="off">
  </div>
  <div class="field"><label for="agent">Agente</label><select id="agent">${selectOptions(options.agents, "Todos")}</select></div>
  <div class="field"><label for="status">Status</label><select id="status"><option value="">Todos</option>${options.statuses.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(statusLabel(s))}</option>`).join("")}</select></div>
  <div class="field"><label for="area">Área</label><select id="area">${selectOptions(options.areas, "Todas")}</select></div>
  <div class="field"><label for="theme">Tema</label><select id="theme">${selectOptions(options.themes.slice(0, 40), "Todos")}</select></div>
  <div class="field"><label for="worktree">Worktree</label><select id="worktree">${selectOptions(options.worktrees, "Todos")}</select></div>
  <div class="field"><label for="month">Mês</label><select id="month">${selectOptions(options.months, "Todos")}</select></div>
  <label class="check"><input type="checkbox" id="showSubs"> Mostrar subagentes</label>
  <span class="result-count" id="count"></span>
</div>
<div id="groups">${dayGroups.join("\n") || '<div class="card empty-state">Nenhuma sessão encontrada.</div>'}</div>
<div class="load-more"><button class="btn" id="loadMore" type="button">Mostrar mais dias</button></div>`;
  const script = `
(() => {
  const q = document.getElementById('q'), agent = document.getElementById('agent'), status = document.getElementById('status'), area = document.getElementById('area'), theme = document.getElementById('theme'), worktree = document.getElementById('worktree'), month = document.getElementById('month'), showSubs = document.getElementById('showSubs');
  const count = document.getElementById('count'), loadMore = document.getElementById('loadMore');
  const groups = [...document.querySelectorAll('.day-group')];
  const PAGE = 8;
  let visibleDays = PAGE;
  function matches(el, term) {
    if (term && !el.dataset.search.includes(term)) return false;
    if (agent.value && el.dataset.agent !== agent.value) return false;
    if (status.value && el.dataset.status !== status.value) return false;
    if (area.value && !(el.dataset.areas || '').split(' ').includes(area.value)) return false;
    if (theme.value && !(el.dataset.themes || '').split(' ').includes(theme.value)) return false;
    if (worktree.value && el.dataset.worktree !== worktree.value) return false;
    if (month.value && el.dataset.month !== month.value) return false;
    return true;
  }
  function applyFilters(resetPage) {
    if (resetPage) visibleDays = PAGE;
    const term = (q.value || '').trim().toLowerCase();
    const active = Boolean(term || agent.value || status.value || area.value || theme.value || worktree.value || month.value);
    let matchedRoots = 0;
    let matchedGroups = 0;
    const matchedGroupEls = [];
    const matchedRootCounts = [];
    for (const group of groups) {
      const roots = [...group.querySelectorAll(':scope > .session.root')];
      let groupHas = false;
      let groupRoots = 0;
      for (const root of roots) {
        const rootMatch = matches(root, term);
        const childEls = [...root.querySelectorAll('[data-children] > .session.child')];
        let childMatchAny = false;
        for (const child of childEls) {
          const ok = matches(child, term);
          child.hidden = !ok;
          if (ok) childMatchAny = true;
        }
        const visible = rootMatch || childMatchAny;
        root.hidden = !visible;
        if (visible) {
          matchedRoots++;
          groupRoots++;
          groupHas = true;
          const details = root.querySelector(':scope > [data-children]');
          if (details) {
            if (term && childMatchAny) details.open = true;
            else if (showSubs.checked) details.open = true;
            else if (!term || !childMatchAny) details.open = false;
          }
        }
      }
      group.hidden = !groupHas;
      if (groupHas) {
        matchedGroups++;
        matchedGroupEls.push(group);
        matchedRootCounts.push(groupRoots);
      }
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
  }
  let debounce = null;
  q.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(() => applyFilters(true), 120); });
  for (const el of [agent, status, area, theme, worktree, month]) el.addEventListener('change', () => applyFilters(true));
  showSubs.addEventListener('change', () => applyFilters(false));
  loadMore.addEventListener('click', () => { visibleDays += PAGE; applyFilters(false); });
  applyFilters(true);
})();`;
  return htmlPage({
    title: "Timeline — caderno de sessões",
    subtitle: "Linha do tempo narrativa das sessões do OpenCode",
    project: ctx.key,
    active: "timeline.html",
    body,
    script,
    extraCss: `.toolbar.sticky { position: sticky; top: 0; z-index: 8; } .day { position: static; }`,
  });
}
