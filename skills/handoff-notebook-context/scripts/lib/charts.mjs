// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Paleta padrao e miniBar na cor azul do tema workbench (v0.3.0) | Antes: primeira cor teal #0f766e | Depois: azul #1f4fd8
// Zero-dependency inline SVG charts for the light-theme notebook views.

import { escapeHtml } from "./common.mjs";

const PALETTE = ["#1f4fd8", "#2563eb", "#7c3aed", "#b45309", "#be185d", "#4d7c0f", "#64748b"];

export function chartSeries(series) {
  return series.map((s, i) => ({
    key: s.key || `s${i}`,
    label: s.label || s.key || `s${i}`,
    color: s.color || PALETTE[i % PALETTE.length],
    ...s,
  }));
}

function grid(max, height, padTop, plotH) {
  const lines = [];
  for (let i = 0; i <= 4; i++) {
    const y = padTop + plotH - (i / 4) * plotH;
    const val = Math.round((max * i) / 4);
    lines.push(
      `<line x1="44" y1="${y.toFixed(1)}" x2="100%" y2="${y.toFixed(1)}" stroke="#e2ded4" stroke-width="1"/>` +
        `<text x="38" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#68747d">${val}</text>`
    );
  }
  return lines.join("");
}

// Stacked vertical bars. rows: [{key,label,values:{seriesKey:number},href,title}]
export function stackedBars({ rows, series, width = 960, height = 210, ariaLabel = "", legend = false }) {
  const s = chartSeries(series);
  const pad = { l: 44, r: 10, t: 14, b: 32 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const max = Math.max(1, ...rows.map((r) => s.reduce((sum, x) => sum + (Number(r.values?.[x.key]) || 0), 0)));
  const step = rows.length ? plotW / rows.length : plotW;
  const barW = Math.max(4, Math.min(34, step * 0.62));
  const parts = [];
  rows.forEach((r, i) => {
    const x = pad.l + i * step + (step - barW) / 2;
    let y = pad.t + plotH;
    const total = s.reduce((sum, x2) => sum + (Number(r.values?.[x2.key]) || 0), 0);
    const title = r.title || `${r.label}: ${total}`;
    const inner = [];
    for (const x2 of s) {
      const v = Number(r.values?.[x2.key]) || 0;
      if (!v) continue;
      const h = (v / max) * plotH;
      y -= h;
      inner.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${x2.color}"/>`);
    }
    const hit = `<rect x="${(pad.l + i * step).toFixed(1)}" y="${pad.t}" width="${step.toFixed(1)}" height="${plotH}" fill="transparent"><title>${escapeHtml(title)}</title></rect>`;
    const label = rows.length > 18 && i % 2 ? "" : `<text x="${(pad.l + i * step + step / 2).toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="10" fill="#68747d">${escapeHtml(r.label)}</text>`;
    if (r.href) inner.push(`<a href="${escapeHtml(r.href)}">${hit}</a>`);
    else if (r.key != null) inner.push(`<g class="chart-hit" data-chart-key="${escapeHtml(r.key)}" tabindex="0" role="button">${hit}</g>`);
    else inner.push(hit);
    parts.push(`<g>${inner.join("")}${label}</g>`);
  });
  const legendHtml = legend
    ? `<div class="chart-legend">${s.map((x) => `<span class="legend-item"><i style="background:${x.color}"></i>${escapeHtml(x.label)}</span>`).join("")}</div>`
    : "";
  return `<div class="chart">${legendHtml}<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(ariaLabel)}" preserveAspectRatio="xMidYMid meet">${grid(max, height, pad.t, plotH)}${parts.join("")}</svg></div>`;
}

// Stacked area (streamgraph-like) over periods. rows same shape as stackedBars.
export function stackedArea({ rows, series, width = 960, height = 210, ariaLabel = "", legend = false }) {
  const s = chartSeries(series);
  const pad = { l: 44, r: 12, t: 14, b: 32 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const totals = rows.map((r) => s.reduce((sum, x) => sum + (Number(r.values?.[x.key]) || 0), 0));
  const max = Math.max(1, ...totals);
  const xAt = (i) => pad.l + (rows.length <= 1 ? plotW / 2 : (i / (rows.length - 1)) * plotW);
  const yAt = (v) => pad.t + plotH - (v / max) * plotH;
  const cumulative = new Array(rows.length).fill(0);
  const layers = [];
  const bands = [];
  for (const x of s) {
    const top = rows.map((r, i) => cumulative[i] + (Number(r.values?.[x.key]) || 0));
    const bottom = cumulative.slice();
    const up = top.map((v, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(" ");
    const down = bottom.map((v, i) => `L${xAt(rows.length - 1 - i).toFixed(1)},${yAt(bottom[rows.length - 1 - i]).toFixed(1)}`).join(" ");
    layers.push(`<path d="${up} ${down} Z" fill="${x.color}" fill-opacity="0.72" stroke="${x.color}" stroke-width="1"/>`);
    bands.push({ x, top, bottom });
    top.forEach((v, i) => (cumulative[i] = v));
  }
  const hits = rows
    .map((r, i) => {
      const x = xAt(i), w = rows.length <= 1 ? plotW : plotW / (rows.length - 1);
      const title = r.title || `${r.label}: ${totals[i]}`;
      const label = rows.length > 14 && i % 2 ? "" : `<text x="${x.toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="10" fill="#68747d">${escapeHtml(r.label)}</text>`;
      const rect = `<rect x="${(x - w / 2).toFixed(1)}" y="${pad.t}" width="${w.toFixed(1)}" height="${plotH}" fill="transparent"><title>${escapeHtml(title)}</title></rect>`;
      const hit = r.href
        ? `<a href="${escapeHtml(r.href)}">${rect}</a>`
        : `<g class="chart-hit" data-chart-key="${escapeHtml(r.key || "")}" tabindex="0" role="button">${rect}</g>`;
      return `<g>${hit}${label}</g>`;
    })
    .join("");
  const legendHtml = legend
    ? `<div class="chart-legend">${s.map((x) => `<button type="button" class="legend-item legend-btn" data-legend-key="${escapeHtml(x.key)}"><i style="background:${x.color}"></i>${escapeHtml(x.label)}</button>`).join("")}</div>`
    : "";
  return `<div class="chart">${legendHtml}<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(ariaLabel)}" preserveAspectRatio="xMidYMid meet">${grid(max, height, pad.t, plotH)}${layers.join("")}${hits}</svg></div>`;
}

export function miniBar(value, max, color = "#1f4fd8", title = "") {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return `<span class="mini-bar" title="${escapeHtml(title)}"><span style="width:${pct}%;background:${color}"></span></span>`;
}

export function themeColors(themes) {
  return chartSeries(themes.map((t, i) => ({ key: t, label: t })));
}
