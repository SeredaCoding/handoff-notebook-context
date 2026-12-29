// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Alinhar cores de fallback dos avatares a paleta do tema (v0.3.0) | Antes: sync so pelo CLI | Depois: botao de refresh com fallback em file://
// @hist 28-12-2026 16:46 criação — Motivo: Exibir founder, ranking e avatares locais dos contribuidores no hub (v0.1.3) (Antes: dados de contribuidores so no ledger → Depois: secao About this project and contributors no Help e faixa compacta na Home) · 28-12-2026 18:25 melhoria — Motivo: Botao Refresh/Load from GitHub no Help via /api/contributors (v0.2.6)

// Shared HTML helpers for cached GitHub contributors (offline, data-URI avatars).

import { escapeHtml } from "../common.mjs";
import { badge, esc, fmt } from "./base.mjs";

const AVATAR_COLORS = ["#1f4fd8", "#2563eb", "#7c3aed", "#b45309", "#be185d", "#4d7c0f", "#64748b"];

function initialsFor(person) {
  const source = String((person && (person.name || person.login)) || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}

function colorFor(person) {
  const key = String((person && (person.login || person.name)) || "?");
  let sum = 0;
  for (let i = 0; i < key.length; i++) sum = (sum + key.charCodeAt(i) * (i + 1)) % 9973;
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function avatarHtml(person, size = "sm") {
  const sizeClass = size === "lg" ? " lg" : size === "md" ? " md" : "";
  if (person && person.avatar) {
    return `<img class="contributor-avatar${sizeClass}" src="${escapeHtml(person.avatar)}" alt="" width="${size === "lg" ? 64 : size === "md" ? 44 : 36}" height="${size === "lg" ? 64 : size === "md" ? 44 : 36}" loading="lazy">`;
  }
  const label = initialsFor(person);
  return `<span class="contributor-avatar fallback${sizeClass}" style="background:${colorFor(person)}" aria-hidden="true">${escapeHtml(label)}</span>`;
}

function profileLink(person) {
  const login = String((person && person.login) || "");
  const name = String((person && (person.name || person.login)) || "");
  const url = String((person && person.htmlUrl) || (login ? `https://github.com/${login}` : ""));
  if (!login) return esc(name);
  const text = `${esc(name)} <span class="small muted">@${esc(login)}</span>`;
  return url
    ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`
    : text;
}

export function renderContributorsSection(gl) {
  const data = gl && gl.contributors;
  if (!data || !data.configured) return "";
  if (!data.synced) {
    const repo = data.repo ? ` for <span class="mono">${esc(data.repo)}</span>` : "";
    return `<section class="section-card contributors-card" id="contributors">
  <div class="hub-section-head" style="margin-top:0"><h2>About this project and contributors</h2><span class="small muted">Offline cache</span></div>
  <p class="small muted" style="margin-top:0">GitHub contributors are not synced yet${repo}.</p>
  <p class="small muted">Run <span class="mono">node hub.mjs contributors</span> or use the button below to load the founder and top contributors from GitHub. The hub stays offline until you run it.</p>
  <div class="action-row"><button type="button" class="btn sm" data-action="refresh-contributors">Load from GitHub</button></div>
</section>`;
  }
  const all = Array.isArray(data.contributors) ? data.contributors : [];
  const limit = Number(data.limit) > 0 ? Number(data.limit) : 12;
  const top = all.slice(0, limit);
  const max = Math.max(1, ...top.map((item) => Number(item.contributions) || 0));
  const founder = data.founder || all.find((item) => item.isFounder) || null;
  const repo = data.repoUrl
    ? `<a href="${esc(data.repoUrl)}" target="_blank" rel="noopener noreferrer">${esc(data.repo)}</a>`
    : esc(data.repo || "");
  const founderHtml = founder
    ? `<div class="contributor-founder">
  ${avatarHtml(founder, "lg")}
  <div class="contributor-founder-body">
    <div class="small muted">Founder / original creator</div>
    <h3 style="margin:2px 0">${profileLink(founder)}</h3>
    <div class="small muted">${Number(founder.contributions) > 0 ? `${Number(founder.contributions)} contribution(s)` : "Project owner"}</div>
  </div>
</div>`
    : '<p class="small muted">Founder information is not available in the cache yet.</p>';
  const rows = top
    .map((item, idx) => {
      const count = Number(item.contributions) || 0;
      const pct = Math.max(4, Math.round((count / max) * 100));
      const rank = Number(item.rank) || idx + 1;
      return `<li class="contributor-row">
  <span class="rank">#${rank}</span>
  ${avatarHtml(item)}
  <div class="who">
    <div>${profileLink(item)}${item.isFounder ? ` ${badge("Founder", "level-ok")}` : ""}</div>
    <div class="bar" title="${esc(`${count} contribution(s)`)}"><span style="width:${pct}%"></span></div>
  </div>
  <span class="count">${count} contribution${count === 1 ? "" : "s"}</span>
</li>`;
    })
    .join("");
  const listHtml = rows
    ? `<ol class="contributor-list">${rows}</ol>`
    : '<p class="small muted">No contributors returned by GitHub yet.</p>';
  const fetchedMs = Date.parse(String(data.fetchedAt || ""));
  const syncedText = Number.isFinite(fetchedMs) ? fmt(fetchedMs) : "unknown";
  return `<section class="section-card contributors-card" id="contributors">
  <div class="hub-section-head" style="margin-top:0"><h2>About this project and contributors</h2><span class="small muted">GitHub · local cache</span></div>
  <p class="small muted" style="margin-top:0">${repo}${data.description ? ` · ${esc(data.description)}` : ""}</p>
  <div class="contributors-grid">
    <div>${founderHtml}</div>
    <div>
      <div class="small muted" style="margin-bottom:6px">Top contributors</div>
      ${listHtml}
    </div>
  </div>
  <div class="action-row" style="margin-top:10px; justify-content:space-between; align-items:center">
    <p class="small muted" style="margin:0">${Number(data.totalContributors) || all.length} contributor(s) · Last synced from GitHub: ${esc(syncedText)}. Avatars are stored locally; run <span class="mono">node hub.mjs contributors</span> or refresh below.</p>
    <button type="button" class="btn sm" data-action="refresh-contributors">Refresh from GitHub</button>
  </div>
</section>`;
}

export function renderContributorsStrip(gl) {
  const data = gl && gl.contributors;
  if (!data || !data.configured || !data.synced) return "";
  const all = Array.isArray(data.contributors) ? data.contributors : [];
  if (!data.founder && !all.length) return "";
  const founder = data.founder || all.find((item) => item.isFounder) || all[0] || null;
  const mini = all.slice(0, 5).map((item) => avatarHtml(item)).join("");
  return `<section class="section-card contributor-strip" id="contributors-strip">
  <div class="contributor-strip-who">
    ${founder ? avatarHtml(founder, "md") : ""}
    <div>
      <div class="small muted">Created by</div>
      <strong>${founder ? profileLink(founder) : "Unknown"}</strong>
      <div class="small muted">${Number(data.totalContributors) || all.length} GitHub contributor(s)${data.repo ? ` · ${esc(data.repo)}` : ""}</div>
    </div>
  </div>
  <div class="contributor-strip-top">
    <div class="small muted">Top contributors</div>
    <div class="contributor-mini">${mini || '<span class="small muted">none yet</span>'}</div>
    <a class="small" href="help.html#contributors">See all contributors</a>
  </div>
</section>`;
}
