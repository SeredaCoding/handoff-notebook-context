// Light-theme heatmap/rework HTML for heatmap.mjs.

import { escapeHtml } from "./common.mjs";
import { htmlPage } from "./html.mjs";

export function renderHeatmapHtml(data, ctx, by) {
  const periods = data.periods.map((p) => p.period);
  const hasData = new Map(data.periods.map((p) => [p.period, p.sessions + p.children > 0]));
  const maxCell = Math.max(1, ...data.areas.flatMap((a) => periods.map((p) => a.byPeriod[p] || 0)));
  const cellStyle = (v) => {
    if (!v) return "";
    const alpha = 0.1 + (v / maxCell) * 0.62;
    return `background:rgba(15,118,110,${alpha.toFixed(2)})`;
  };
  const byLabel = by === "week" ? "semana" : by === "month" ? "mês" : "dia";
  const headCells = periods
    .map((p) => {
      const empty = !hasData.get(p);
      return `<th class="heat-cell${empty ? " empty-period" : ""}" title="${escapeHtml(p)}${empty ? " — sem atividade" : ""}">${empty ? "·" : escapeHtml(p.replace(/^\d{4}-/, ""))}</th>`;
    })
    .join("");
  const areaRows = data.areas
    .slice(0, 26)
    .map((a) => {
      const cells = periods
        .map((p) => {
          const v = a.byPeriod[p] || 0;
          const empty = !hasData.get(p);
          return `<td class="heat-cell${empty ? " empty-period" : ""}" style="${cellStyle(v)}" title="${escapeHtml(a.area)} · ${escapeHtml(p)}: ${v} sessão(ões)">${v || ""}</td>`;
        })
        .join("");
      return `<tr><th class="sticky-col" style="font-weight:600;text-transform:none;letter-spacing:0;color:var(--ink);font-size:13px">${escapeHtml(
        a.area
      )}</th>${cells}<td class="num mono">${a.total}</td></tr>`;
    })
    .join("");
  const periodRows = data.periods
    .slice()
    .reverse()
    .map(
      (p) =>
        `<tr><td class="mono">${escapeHtml(p.period)}</td><td class="num">${p.sessions}</td><td class="num">${p.children}</td><td class="num">${p.failed}</td><td class="num mono">${p.tokens.toLocaleString("pt-BR")}</td></tr>`
    )
    .join("");
  const reworkRows = data.rework
    .slice(0, 30)
    .map(
      (f) =>
        `<tr><td class="mono">${escapeHtml(f.path)}</td><td class="num">${f.rootSessionCount}</td><td class="num">${f.sessionCount}</td><td class="num">${f.total}</td><td>${escapeHtml(
          [...f.areas].join(", ")
        )}</td></tr>`
    )
    .join("");

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${data.totals.sessions}</div><div class="l">sessões</div><div class="small muted">${data.totals.roots} raízes</div></div>
  <div class="card metric"><div class="n">${data.totals.files}</div><div class="l">arquivos distintos</div></div>
  <div class="card metric"><div class="n">${data.totals.reworkFiles}</div><div class="l">arquivos com retrabalho</div><div class="small muted">tocados por 2+ sessões raiz</div></div>
  <div class="card metric"><div class="n">${data.totals.failed}</div><div class="l">falhas / interrupções</div></div>
</div>
<h2>Mapa de esforço por tema (${byLabel})</h2>
<p class="small muted" style="margin:-4px 0 10px">Quanto mais escuro o verde, mais sessões naquele tema naquele período. Passe o mouse numa célula para ver o valor; colunas “·” são períodos sem atividade.</p>
<div class="table-wrap"><table><thead><tr><th class="sticky-col">Tema / área</th>${headCells}<th class="num">Total</th></tr></thead><tbody>${
    areaRows || '<tr><td colspan="99" class="empty-state">Sem dados.</td></tr>'
  }</tbody></table></div>
<h2>Retrabalho — arquivos revisitados</h2>
<div class="table-wrap"><table><thead><tr><th>Arquivo</th><th class="num">Sessões raiz</th><th class="num">Sessões</th><th class="num">Operações</th><th>Áreas</th></tr></thead><tbody>${
    reworkRows || '<tr><td colspan="5" class="empty-state">Nenhum arquivo tocado por mais de uma sessão raiz.</td></tr>'
  }</tbody></table></div>
<h2>Atividade por período</h2>
<div class="table-wrap"><table><thead><tr><th>Período</th><th class="num">Raízes</th><th class="num">Subagentes</th><th class="num">Falhas / interrupções</th><th class="num">Tokens (in+out+reasoning)</th></tr></thead><tbody>${
    periodRows || '<tr><td colspan="5" class="empty-state">Sem dados.</td></tr>'
  }</tbody></table></div>`;
  return htmlPage({
    title: "Heatmap — esforço e retrabalho",
    subtitle: "Onde o tempo foi e quais artefatos foram revisitados",
    project: ctx.key,
    active: "heatmap.html",
    body,
  });
}
