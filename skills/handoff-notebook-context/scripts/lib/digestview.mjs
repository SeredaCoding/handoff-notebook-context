// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Grafico e barra do digest na paleta azul do tema workbench (v0.3.0) | Antes: serie teal #0f766e e gradiente teal | Depois: azul #1f4fd8 e gradiente azul
// Light-theme digest HTML: period navigation, 30-second summary, charts, top threads.

import { escapeHtml, formatLocal, localIsoWeek, localMonthKey, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";
import { stackedBars } from "./charts.mjs";

function themeRowsHtml(d) {
  const maxTheme = Math.max(1, ...d.themes.map((t) => t.count));
  const month = localMonthKey(d.since || d.until || Date.now());
  return d.themes
    .slice(0, 16)
    .map((t) => {
      const href = `timeline.html?theme=${encodeURIComponent(t.theme)}&month=${encodeURIComponent(month)}`;
      return `<div class="theme-row"><a class="small" href="${href}" title="Ver sessões do tema ${escapeHtml(t.theme)} na Timeline">${escapeHtml(t.theme)}</a><span class="bar-track"><span class="bar-fill" style="width:${Math.max(3, (t.count / maxTheme) * 100).toFixed(1)}%"></span></span><span class="mono small num">${t.count}</span></div>`;
    })
    .join("");
}

function renderPeriodBody(d, ctx, narrative = "") {
  const list = (items, render) => (items.length ? `<ul class="digest-list">${items.map(render).join("")}</ul>` : '<p class="empty-state">Nada no período.</p>');
  const dailyRows = (d.daily || []).map((row) => {
    const ms = new Date(row.key + "T12:00:00").getTime();
    const week = localIsoWeek(ms);
    return { key: row.key, label: row.label, values: row.values, href: `timeline.html?week=${encodeURIComponent(week)}`, title: `${row.key} · ${row.values.roots} raiz, ${row.values.subagents} subagente(s) — clique para ver a semana na Timeline` };
  });
  const dailyChart = dailyRows.length
    ? stackedBars({ rows: dailyRows, series: [{ key: "roots", label: "Sessões raiz", color: "#1f4fd8" }, { key: "subagents", label: "Subagentes", color: "#93b4f5" }], width: 720, height: 180, ariaLabel: "Sessões por dia", legend: true })
    : '<p class="small muted">Sem atividade diária.</p>';
  return `
<div class="grid cards">
  <div class="card metric"><div class="n">${d.counts.sessions}</div><div class="l">sessões</div><div class="small muted">${d.counts.roots} raízes · ${d.counts.subagents} subagentes</div></div>
  <div class="card metric"><div class="n">${d.counts.activeDays}</div><div class="l">dias ativos</div><div class="small muted">${escapeHtml(d.label)}</div></div>
  <div class="card metric"><div class="n">${d.counts.done}</div><div class="l">entregas concluídas</div><div class="small muted">status concluída (heurística)</div></div>
  <div class="card metric"><div class="n">${d.counts.pending}</div><div class="l">pendências extraídas</div></div>
  <div class="card metric"><div class="n">${d.counts.reworkFiles}</div><div class="l">arquivos revisitados</div></div>
</div>
<section class="hero-summary">
  <h2>Resumo em 30 segundos</h2>
  <ul class="digest-list" style="margin-left:18px">${d.summary30.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>
  ${narrative ? `<p style="margin-top:10px">${escapeHtml(narrative.trim())}</p>` : ""}
  <p style="margin-top:10px"><a class="btn sm" href="timeline.html?month=${encodeURIComponent(localMonthKey(d.since || d.until || Date.now()))}">Ver Timeline do período</a> <a class="btn sm" href="threads.html">Ver fios abertos</a></p>
</section>
<div class="chart-grid">
  <div class="chart-panel">
    <h2>Sessões por dia</h2>
    <p class="hint">Raízes × subagentes. Clique numa barra para abrir aquela semana na Timeline.</p>
    ${dailyChart}
  </div>
  <div class="chart-panel">
    <h2>Temas do período</h2>
    <p class="hint">Clique num tema para abrir a Timeline filtrada.</p>
    ${d.themes.length ? themeRowsHtml(d) : '<p class="small muted">Sem temas no período.</p>'}
  </div>
</div>
<h2>Para retomar agora</h2>
<div class="card">${
    d.topThreads && d.topThreads.length
      ? `<ul class="digest-list">${d.topThreads.map((t) => `<li><a href="threads.html#${encodeURIComponent(t.id)}">${escapeHtml(t.text)}</a> <span class="badge ${t.category === "retomar" ? "accent" : "neutral"}">${escapeHtml(t.category)}</span> <span class="muted small">confiança ${escapeHtml(t.confidenceLabel)} · ${t.ageDays} dia(s) · origem: ${escapeHtml(oneLine(t.sourceTitle, 60))}</span></li>`).join("")}</ul>`
      : '<p class="empty-state">Nenhum fio aberto no ledger.</p>'
  }</div>
<h2>Entregas concluídas</h2>
<div class="card">${list(d.done, (r) => `<li><div><a href="timeline.html?session=${encodeURIComponent(r.id)}">${escapeHtml(r.title)}</a> <span class="badge agent">${escapeHtml(r.agent || "?")}</span> <span class="mono muted">${escapeHtml(r.id)}</span></div><div class="small muted">${escapeHtml(r.date)}${r.summary ? ` · ${escapeHtml(oneLine(r.summary, 240))}` : ""}</div></li>`)}</div>
<h2>Decisões registradas</h2>
<div class="card">${list(d.decisions.slice(0, 15), (x) => `<li>${escapeHtml(x.text)} <a class="mono small" href="../${escapeHtml(x.note)}">${escapeHtml(x.sessionId)}</a></li>`)}</div>
<h2>Fios ainda abertos</h2>
<div class="card">${list(d.pending.slice(0, 15), (x) => `<li>${escapeHtml(x.text)} <a class="mono small" href="threads.html">ver fios</a></li>`)}</div>
<h2>Arquivos revisitados em sessões diferentes</h2>
<div class="card">${list(d.rework.slice(0, 12), (f) => `<li><a class="mono" href="heatmap.html">${escapeHtml(f.path)}</a> <span class="muted small">— ${f.rootSessionCount} sessão(ões) raiz</span></li>`)}</div>
${d.failed.length ? `<h2>Falhas e interrupções</h2><div class="card">${list(d.failed, (f) => `<li>${escapeHtml(f.title)} <span class="muted small">${escapeHtml(f.date)} · ${escapeHtml(f.outcome)}</span></li>`)}</div>` : ""}`;
}

export function renderDigestHtml(catalog, ctx, defaultKey, requestedKey) {
  const sections = catalog.map((entry, i) => {
    const isDefault = entry.key === defaultKey;
    return `<section class="period-view" data-period-view="${escapeHtml(entry.key)}" data-period-index="${i}"${isDefault ? "" : " hidden"}>${renderPeriodBody(entry.data, ctx, entry.narrative || "")}</section>`;
  }).join("\n");
  const weeks = catalog.filter((e) => e.granularity === "week");
  const months = catalog.filter((e) => e.granularity === "month");
  const options = (list) => list.map((e) => `<option value="${escapeHtml(e.key)}"${e.key === defaultKey ? " selected" : ""}>${escapeHtml(e.label)}</option>`).join("");
  const select = `<select id="periodSelect" style="min-width:210px" aria-label="Período da retrospectiva">${weeks.length ? `<optgroup label="Semanas">${options(weeks)}</optgroup>` : ""}${months.length ? `<optgroup label="Meses">${options(months)}</optgroup>` : ""}${!weeks.length && !months.length ? options(catalog) : ""}</select>`;
  const body = `
<div class="period-nav">
  <button class="btn sm" id="periodPrev" type="button" title="Período anterior">← Anterior</button>
  ${select}
  <button class="btn sm" id="periodNext" type="button" title="Próximo período">Próximo →</button>
  <span class="spacer"></span>
  <span class="small muted">Use ?period=CHAVE na URL para abrir direto num período</span>
</div>
${sections}`;
  const script = `
(() => {
  const sections = [...document.querySelectorAll('[data-period-view]')];
  const keys = sections.map((s) => s.dataset.periodView);
  const select = document.getElementById('periodSelect');
  const prev = document.getElementById('periodPrev'), next = document.getElementById('periodNext');
  const DEFAULT = ${JSON.stringify(defaultKey)};
  function show(key, updateUrl) {
    if (!keys.includes(key)) key = DEFAULT;
    sections.forEach((s) => { s.hidden = s.dataset.periodView !== key; });
    if (select) select.value = key;
    if (prev) prev.disabled = keys.indexOf(key) <= 0;
    if (next) next.disabled = keys.indexOf(key) >= keys.length - 1;
    if (updateUrl) {
      try {
        const u = new URL(location.href);
        u.searchParams.set('period', key);
        history.replaceState(null, '', u.toString());
      } catch {}
    }
  }
  const initial = new URLSearchParams(location.search).get('period') || DEFAULT;
  show(initial, false);
  if (select) select.addEventListener('change', () => show(select.value, true));
  if (prev) prev.addEventListener('click', () => { const i = keys.indexOf(select.value); if (i > 0) show(keys[i - 1], true); });
  if (next) next.addEventListener('click', () => { const i = keys.indexOf(select.value); if (i >= 0 && i < keys.length - 1) show(keys[i + 1], true); });
})();`;
  return htmlPage({
    title: `Retrospectiva — ${catalog.find((e) => e.key === defaultKey)?.label || defaultKey}`,
    subtitle: "Relatório de turno: resumo, gráficos, entregas, decisões, fios e retrabalho",
    project: ctx.key,
    active: "digest.html",
    body,
    script,
    extraCss: `
.theme-row{display:grid;grid-template-columns:180px 1fr 36px;gap:10px;align-items:center;margin:6px 0}
.bar-track{height:10px;border-radius:999px;background:var(--bg-soft);overflow:hidden;display:block}
.bar-fill{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg, var(--accent), #7c9cf0)}
.digest-list{margin:4px 0 0 18px;padding:0}
.digest-list li{margin:9px 0}
@media(max-width:640px){.theme-row{grid-template-columns:130px 1fr 30px}}`,
  });
}
