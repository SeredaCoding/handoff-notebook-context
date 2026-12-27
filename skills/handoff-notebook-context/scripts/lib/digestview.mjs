// Light-theme digest HTML for digest.mjs.

import { escapeHtml, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";

export function renderDigestHtml(d, ctx, narrative = "") {
  const maxTheme = Math.max(1, ...d.themes.map((t) => t.count));
  const themes = d.themes
    .slice(0, 16)
    .map(
      (t) =>
        `<div class="theme-row"><span class="small">${escapeHtml(t.theme)}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.max(3, (t.count / maxTheme) * 100).toFixed(1)}%"></span></span><span class="mono small num">${t.count}</span></div>`
    )
    .join("");
  const list = (items, render) =>
    items.length ? `<ul class="digest-list">${items.map(render).join("")}</ul>` : '<p class="empty-state">Nada no período.</p>';
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${d.counts.sessions}</div><div class="l">sessões</div><div class="small muted">${d.counts.roots} raízes · ${d.counts.subagents} subagentes</div></div>
  <div class="card metric"><div class="n">${d.counts.activeDays}</div><div class="l">dias ativos</div><div class="small muted">${escapeHtml(d.label)}</div></div>
  <div class="card metric"><div class="n">${d.counts.done}</div><div class="l">entregas concluídas</div></div>
  <div class="card metric"><div class="n">${d.counts.pending}</div><div class="l">pendências abertas</div></div>
  <div class="card metric"><div class="n">${d.counts.reworkFiles}</div><div class="l">arquivos revisitados</div></div>
</div>
${
    narrative
      ? `<section class="card" style="margin-bottom:4px"><h2 style="margin:0 0 8px">Síntese</h2><p style="margin:0">${escapeHtml(narrative.trim())}</p></section>`
      : ""
  }
<h2>Temas</h2>
<div class="card">${themes || '<span class="muted">Sem temas no período.</span>'}</div>
<h2>Entregas concluídas</h2>
<div class="card">${list(d.done, (r) => `<li><div><a href="../${escapeHtml(r.note)}">${escapeHtml(r.title)}</a> <span class="badge agent">${escapeHtml(r.agent || "?")}</span> <span class="mono muted">${escapeHtml(r.id)}</span></div><div class="small muted">${escapeHtml(r.date)}${r.summary ? ` · ${escapeHtml(oneLine(r.summary, 240))}` : ""}</div></li>`)}</div>
<h2>Decisões registradas</h2>
<div class="card">${list(d.decisions.slice(0, 15), (x) => `<li>${escapeHtml(x.text)} <a class="mono small" href="../${escapeHtml(x.note)}">${escapeHtml(x.sessionId)}</a></li>`)}</div>
<h2>Fios ainda abertos</h2>
<div class="card">${list(d.pending.slice(0, 15), (x) => `<li>${escapeHtml(x.text)} <a class="mono small" href="../${escapeHtml(x.note)}">${escapeHtml(x.sessionId)}</a></li>`)}</div>
<h2>Retrabalho</h2>
<div class="card">${list(d.rework.slice(0, 12), (f) => `<li><span class="mono">${escapeHtml(f.path)}</span> <span class="muted small">— ${f.rootSessionCount} sessão(ões) raiz</span></li>`)}</div>
${
    d.failed.length
      ? `<h2>Falhas e interrupções</h2><div class="card">${list(d.failed, (f) => `<li>${escapeHtml(f.title)} <span class="muted small">${escapeHtml(f.date)} · ${escapeHtml(f.outcome)}</span></li>`)}</div>`
      : ""
  }`;
  return htmlPage({
    title: `Retrospectiva — ${d.label}`,
    subtitle: "Relatório de turno: entregas, decisões, fios e retrabalho",
    project: ctx.key,
    active: "digest.html",
    body,
    extraCss: `
.theme-row{display:grid;grid-template-columns:180px 1fr 36px;gap:10px;align-items:center;margin:6px 0}
.bar-track{height:10px;border-radius:999px;background:var(--bg-soft);overflow:hidden;display:block}
.bar-fill{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg, var(--accent), #3aa79d)}
.digest-list{margin:4px 0 0 18px;padding:0}
.digest-list li{margin:9px 0}
@media(max-width:640px){.theme-row{grid-template-columns:130px 1fr 30px}}`,
  });
}
