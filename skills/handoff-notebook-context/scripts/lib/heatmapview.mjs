// Light-theme interactive heatmap/rework view with period filters and cross-filter details.

import { escapeHtml, formatLocal, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";
import { displayStatus, effectiveSummary, effectiveThemes, noteLink, recordsOf } from "./ledger.mjs";
import { noteTitleFor } from "./extract.mjs";

export function renderHeatmapHtml(data, ctx, by, ledger) {
  const records = ledger ? recordsOf(ledger) : [];
  const slim = records.map((r) => ({
    id: r.id, created: r.created, title: noteTitleFor(r), date: formatLocal(r.created), agent: r.agent,
    status: displayStatus(r), worktree: r.worktree, note: noteLink(r), isRoot: !r.parentId,
    themes: effectiveThemes(r), areas: r.areas || [], files: (r.filesTouched || []).map((f) => f.path),
    summary: oneLine(effectiveSummary(r), 260),
  }));
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${data.totals.sessions}</div><div class="l">sessões</div><div class="small muted">${data.totals.roots} raízes</div></div>
  <div class="card metric"><div class="n">${data.totals.files}</div><div class="l">arquivos distintos</div></div>
  <div class="card metric"><div class="n">${data.totals.reworkFiles}</div><div class="l">arquivos revisitados</div><div class="small muted">tocados por 2+ sessões raiz</div></div>
  <div class="card metric"><div class="n">${data.totals.failed}</div><div class="l">falhas / interrupções</div></div>
</div>
<div class="toolbar">
  <div class="field"><label for="gran">Granularidade</label><select id="gran"><option value="week">Semana</option><option value="month">Mês</option><option value="day">Dia</option></select></div>
  <div class="field"><label for="win">Janela</label><select id="win"><option value="all">Tudo</option><option value="180">6 meses</option><option value="90">3 meses</option><option value="28">4 semanas</option></select></div>
  <button class="btn sm" type="button" id="clearFilter">Limpar seleção</button>
  <span class="result-count" id="heatCount"></span>
</div>
<p class="small muted" style="margin:-4px 0 12px">Esforço por tema e período; quanto mais escuro o verde, mais sessões naquele tema no período. Clique numa <strong>célula</strong>, num <strong>tema</strong> ou num <strong>arquivo</strong> para ver as sessões relacionadas abaixo. Períodos sem atividade são omitidos.</p>
<div id="insights" class="grid cards"></div>
<h2>Onde o tempo foi por tema</h2>
<div class="table-wrap"><table id="heatTable" aria-label="Mapa de esforço por tema e período"></table></div>
<h2>Arquivos revisitados em sessões diferentes</h2>
<div class="table-wrap"><table id="reworkTable" aria-label="Arquivos revisitados em sessões diferentes"></table></div>
<div id="detailPanel" class="section-card" style="margin-top:16px"><h3>Detalhe da seleção</h3><p class="small muted">Clique numa célula, tema ou arquivo para listar as sessões.</p></div>
<div id="tip" class="tooltip" hidden></div>`;
  const script = `
(() => {
  const RECS = ${JSON.stringify(slim).replace(/</g, "\\u003c")};
  const maxT = Math.max(...RECS.map((r) => r.created || 0), 0);
  const state = { gran: 'week', win: 'all', filter: null };
  const granSel = document.getElementById('gran'), winSel = document.getElementById('win');
  const heatTable = document.getElementById('heatTable'), reworkTable = document.getElementById('reworkTable');
  const detail = document.getElementById('detailPanel'), insights = document.getElementById('insights'), heatCount = document.getElementById('heatCount');
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayKey(ms) { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function monthKey(ms) { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function weekKey(ms) {
    const d = new Date(ms); const day = (d.getDay() + 6) % 7; const th = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day + 3);
    const first = new Date(th.getFullYear(), 0, 4); const fday = (first.getDay() + 6) % 7; first.setDate(first.getDate() - fday + 3);
    const w = 1 + Math.round((th - first) / 604800000);
    return th.getFullYear() + '-W' + pad(w);
  }
  const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  function pkey(ms) { return state.gran === 'day' ? dayKey(ms) : state.gran === 'month' ? monthKey(ms) : weekKey(ms); }
  function plabel(key) {
    if (state.gran === 'week') return 'S' + key.slice(-2) + ' ' + key.slice(2, 4);
    if (state.gran === 'month') { const [y, m] = key.split('-'); return MONTHS[Number(m) - 1] + '/' + y.slice(2); }
    const [, m, d] = key.split('-'); return d + '/' + m;
  }
  function themesOf(r) { return (r.themes && r.themes.length) ? r.themes : (r.areas && r.areas.length ? r.areas : ['conversa']); }
  function windowRecords() {
    if (state.win === 'all') return RECS;
    return RECS.filter((r) => (r.created || 0) >= maxT - Number(state.win) * 86400000);
  }
  function render() {
    const recs = windowRecords();
    const periodsSet = new Set(), themeCount = new Map();
    for (const r of recs) {
      periodsSet.add(pkey(r.created));
      for (const t of themesOf(r)) themeCount.set(t, (themeCount.get(t) || 0) + 1);
    }
    const periods = [...periodsSet].sort();
    const themes = [...themeCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([t]) => t);
    const maxCell = Math.max(1, ...recs.flatMap((r) => themes.map((t) => themesOf(r).includes(t) ? 1 : 0)));
    const counts = new Map();
    for (const r of recs) {
      const p = pkey(r.created);
      for (const t of themesOf(r)) {
        if (!themes.includes(t)) continue;
        const k = t + '||' + p;
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
    let maxVal = 1;
    for (const v of counts.values()) if (v > maxVal) maxVal = v;
    const head = '<thead><tr><th class="sticky-col">Tema / área</th>' + periods.map((p) => '<th class="num" style="cursor:pointer" data-heat-period="' + esc(p) + '" title="Filtrar período ' + esc(p) + '">' + esc(plabel(p)) + '</th>').join('') + '<th class="num">Total</th></tr></thead>';
    const rows = themes.map((t) => {
      let total = 0;
      const cells = periods.map((p) => {
        const v = counts.get(t + '||' + p) || 0;
        total += v;
        const alpha = v ? 0.12 + (v / maxVal) * 0.62 : 0;
        return '<td class="heat-cell" data-heat-theme="' + esc(t) + '" data-heat-period="' + esc(p) + '" style="' + (v ? 'background:rgba(15,118,110,' + alpha.toFixed(2) + ')' : '') + '" title="' + esc(t + ' · ' + p + ': ' + v + ' sessão(ões)') + '">' + (v || '') + '</td>';
      }).join('');
      return '<tr><th class="sticky-col" style="text-transform:none;letter-spacing:0;font-size:13px;color:var(--ink)"><button type="button" class="btn ghost sm" style="padding:2px 4px" data-heat-theme="' + esc(t) + '">' + esc(t) + '</button></th>' + cells + '<td class="num mono">' + total + '</td></tr>';
    }).join('');
    heatTable.innerHTML = head + '<tbody>' + (rows || '<tr><td colspan="99" class="empty-state">Sem dados na janela selecionada.</td></tr>') + '</tbody>';
    // Rework files: count distinct root sessions touching each file
    const fileMap = new Map();
    for (const r of recs) {
      for (const f of r.files || []) {
        const e = fileMap.get(f) || { path: f, roots: new Set(), sessions: new Set() };
        e.sessions.add(r.id); if (r.isRoot) e.roots.add(r.id);
        fileMap.set(f, e);
      }
    }
    const rework = [...fileMap.values()].filter((e) => e.roots.size >= 2).sort((a, b) => b.roots.size - a.roots.size || b.sessions.size - a.sessions.size);
    reworkTable.innerHTML = '<thead><tr><th>Arquivo</th><th class="num">Sessões raiz</th><th class="num">Sessões</th></tr></thead><tbody>' +
      (rework.slice(0, 30).map((e) => '<tr><td><button type="button" class="btn ghost sm mono" style="padding:2px 4px;text-align:left" data-heat-file="' + esc(e.path) + '">' + esc(e.path) + '</button></td><td class="num">' + e.roots.size + '</td><td class="num">' + e.sessions.size + '</td></tr>').join('') || '<tr><td colspan="3" class="empty-state">Nenhum arquivo revisitado por 2+ sessões raiz nesta janela.</td></tr>') + '</tbody>';
    // Insight cards
    const topTheme = themes[0] || '—';
    const busiest = [...periods].sort((a, b) => {
      const ca = recs.filter((r) => pkey(r.created) === a).length, cb = recs.filter((r) => pkey(r.created) === b).length;
      return cb - ca;
    })[0] || '—';
    insights.innerHTML =
      '<div class="card metric compact"><div class="n" style="font-size:16px">' + esc(topTheme) + '</div><div class="l">tema dominante</div></div>' +
      '<div class="card metric compact"><div class="n" style="font-size:16px">' + esc(plabel(busiest)) + '</div><div class="l">período mais intenso</div><div class="small muted">' + recs.filter((r) => pkey(r.created) === busiest).length + ' sessão(ões)</div></div>' +
      '<div class="card metric compact"><div class="n" style="font-size:16px">' + (rework[0] ? esc(rework[0].path.split('/').slice(-2).join('/')) : '—') + '</div><div class="l">arquivo mais revisitado</div></div>' +
      '<div class="card metric compact"><div class="n" style="font-size:16px">' + rework.length + '</div><div class="l">arquivos revisitados</div></div>';
    heatCount.textContent = recs.length + ' sessão(ões) na janela · ' + periods.length + ' período(s) ativo(s)';
    heatTable.querySelectorAll('[data-heat-period]').forEach((el) => el.addEventListener('click', () => {
      const row = el.closest('tr'); const theme = el.dataset.heatTheme || (row ? row.querySelector('[data-heat-theme]')?.dataset.heatTheme : '');
      state.filter = { theme: theme || '', period: el.dataset.heatPeriod || '' }; renderDetail(); renderFilterHighlight();
    }));
    reworkTable.querySelectorAll('[data-heat-file]').forEach((el) => el.addEventListener('click', () => { state.filter = { file: el.dataset.heatFile }; renderDetail(); renderFilterHighlight(); }));
    renderDetail();
    renderFilterHighlight();
  }
  function renderFilterHighlight() {
    const f = state.filter;
    heatTable.querySelectorAll('td,th').forEach((el) => { el.style.outline = ''; el.style.outlineOffset = ''; });
    if (!f) return;
    if (f.period && f.theme) heatTable.querySelectorAll('td[data-heat-period][data-heat-theme]').forEach((el) => { if (el.dataset.heatPeriod === f.period && el.dataset.heatTheme === f.theme) { el.style.outline = '2px solid var(--accent)'; el.style.outlineOffset = '-2px'; } });
    else if (f.period) heatTable.querySelectorAll('[data-heat-period]').forEach((el) => { if (el.dataset.heatPeriod === f.period) { el.style.outline = '2px solid var(--accent)'; el.style.outlineOffset = '-2px'; } });
    else if (f.theme) heatTable.querySelectorAll('[data-heat-theme]').forEach((el) => { if (el.dataset.heatTheme === f.theme) { el.style.outline = '2px solid var(--accent)'; el.style.outlineOffset = '-2px'; } });
  }
  function renderDetail() {
    const f = state.filter;
    if (!f) { detail.innerHTML = '<h3>Detalhe da seleção</h3><p class="small muted">Clique numa célula, tema ou arquivo para listar as sessões.</p>'; return; }
    const recs = windowRecords().filter((r) => {
      if (f.file && !(r.files || []).includes(f.file)) return false;
      if (f.theme && !themesOf(r).includes(f.theme)) return false;
      if (f.period && pkey(r.created) !== f.period) return false;
      return true;
    }).sort((a, b) => b.created - a.created);
    const label = [f.theme && 'tema: ' + f.theme, f.period && 'período: ' + f.period, f.file && 'arquivo: ' + f.file].filter(Boolean).join(' · ');
    detail.innerHTML = '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap"><div><h3 style="margin:0">Detalhe da seleção</h3><p class="small muted" style="margin:2px 0 8px">' + esc(label) + ' · ' + recs.length + ' sessão(ões)</p></div><button type="button" class="btn sm" id="detailClear">Limpar seleção</button></div>' +
      (recs.length ? '<ul class="digest-list">' + recs.slice(0, 40).map((r) => '<li><div><a href="timeline.html?session=' + encodeURIComponent(r.id) + '">' + esc(r.title) + '</a> <span class="badge agent">' + esc(r.agent || '?') + '</span> <span class="badge status-done">' + esc(r.status) + '</span> <span class="mono muted small">' + esc(r.date) + '</span></div><div class="small muted">' + esc(r.summary) + '</div><div class="small"><a href="../' + esc(r.note) + '">Abrir nota</a></div></li>').join('') + '</ul>' + (recs.length > 40 ? '<p class="small muted">… +' + (recs.length - 40) + ' sessões</p>' : '') : '<p class="small muted">Nenhuma sessão nessa combinação nesta janela.</p>');
    const clear = document.getElementById('detailClear'); if (clear) clear.addEventListener('click', () => { state.filter = null; renderDetail(); renderFilterHighlight(); });
  }
  granSel.addEventListener('change', () => { state.gran = granSel.value; state.filter = null; render(); });
  winSel.addEventListener('change', () => { state.win = winSel.value; state.filter = null; render(); });
  document.getElementById('clearFilter').addEventListener('click', () => { state.filter = null; renderDetail(); renderFilterHighlight(); });
  render();
})();`;
  return htmlPage({
    title: "Onde o tempo foi — esforço e arquivos revisitados",
    subtitle: "Esforço por tema e período + arquivos revisitados em sessões diferentes",
    project: ctx.key,
    active: "heatmap.html",
    body,
    script,
  });
}
