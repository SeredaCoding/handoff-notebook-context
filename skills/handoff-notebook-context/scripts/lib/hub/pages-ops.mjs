// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: paginas de claims/conflitos, saude do notebook e arquivo/retencao

// Global hub pages: claims/conflicts, health, archive/retention.

import {
  ago,
  badge,
  DAY_MS,
  esc,
  fmt,
  formatBytes,
  hubPage,
  levelBadge,
  nowStamp,
  projectLink,
  statusBadge,
} from "./base.mjs";

function parseIso(iso) {
  const ms = Date.parse(String(iso || ""));
  return Number.isFinite(ms) ? ms : 0;
}

export function renderClaimsPage(gl, { now = gl.now || Date.now() } = {}) {
  const claims = gl.claims || [];
  const conflicts = gl.conflictGroups || [];
  const totals = gl.totals || {};
  const projectKeys = [...new Set(claims.map((c) => c.project))].sort();
  const stateLabel = { open: "Aberto", expired: "Expirado", done: "Concluído" };
  const stateCls = { open: "level-ok", expired: "level-warn", done: "neutral" };

  const claimCards = claims
    .map((c) => {
      const searchText = [c.project, c.task, c.branch, c.session_id, c.state, c.worktreeLabel].join(" ").toLowerCase();
      const conflicting = (c.conflicts || []).length;
      const conflictHtml = conflicting
        ? `<div class="conflict-note">Conflito: ${c.conflicts
            .map((x) => `${esc(x.project)} · ${esc(x.branch)} · sessão <span class="mono">${esc(x.session_id)}</span>`)
            .join("; ")}</div>`
        : "";
      return `<article class="claim-card ${esc(c.state)}" data-state="${esc(c.state)}" data-project="${esc(c.project)}" data-search="${esc(searchText)}"${c.state === "open" ? "" : " hidden"}>
        <div class="meta">
          ${badge(stateLabel[c.state] || c.state, stateCls[c.state] || "")}
          <a class="badge" href="index.html?project=${encodeURIComponent(c.project)}">${esc(c.project)}</a>
          ${c.branch ? `<span class="chip mono">${esc(c.branch)}</span>` : ""}
          ${c.conflicts && c.conflicts.length ? badge(`${c.conflicts.length} conflito(s)`, "level-error") : ""}
          <h3>${esc(c.task || "(sem tarefa)")}</h3>
        </div>
        <div class="small muted">Sessão <span class="mono">${esc(c.session_id || "—")}</span> · worktree <span class="mono">${esc(c.worktreeLabel || "—")}</span> · criado ${esc(fmt(parseIso(c.created_at)))} · atualizado ${esc(fmt(parseIso(c.updated_at)))} · expira ${esc(c.expires_at ? fmt(parseIso(c.expires_at)) : "—")}</div>
        ${conflictHtml}
        <div class="chips" style="margin-top:8px">
          <a class="btn sm" href="../${encodeURIComponent(c.project)}/views/index.html">Notebook</a>
          <a class="btn sm" href="../${encodeURIComponent(c.project)}/claims/${encodeURIComponent(c.file)}">Arquivo do claim</a>
          <button type="button" class="btn sm copy-btn" data-copy="${esc(c.session_id || c.task)}">Copiar sessão</button>
        </div>
      </article>`;
    })
    .join("\n");

  const conflictCards = conflicts
    .map((g) => {
      const typeText = g.type === "same_worktree" ? "Mesmo worktree, branches diferentes" : "Mesma branch/worktree com sessões diferentes";
      return `<article class="conflict-card">
        <div class="meta" style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
          ${badge(typeText, "level-error")}
          <span class="mono">${esc(g.worktreeLabel)}</span>
          ${g.branches.map((b) => `<span class="chip mono">${esc(b)}</span>`).join("")}
        </div>
        <ul class="digest-list">${g.claims
          .map(
            (c) =>
              `<li><a class="badge" href="index.html?project=${encodeURIComponent(c.project)}">${esc(c.project)}</a> branch <span class="mono">${esc(c.branch)}</span> · sessão <span class="mono">${esc(c.session_id)}</span> · ${esc(c.task)} · <a href="../${encodeURIComponent(c.project)}/claims/${encodeURIComponent(c.file)}">claim</a></li>`
          )
          .join("")}</ul>
        <p class="small muted">Resolva encerrando ou pausando a sessão que não está mais usando o worktree/branch com <span class="mono">node branchguard.mjs release --status done</span>.</p>
      </article>`;
    })
    .join("\n");

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.claimsOpen ?? claims.filter((c) => c.state === "open").length}</div><div class="l">claims abertos</div></div>
  <div class="card metric"><div class="n">${totals.claimsExpired ?? claims.filter((c) => c.state === "expired").length}</div><div class="l">expirados</div></div>
  <div class="card metric"><div class="n">${totals.claimsDone ?? claims.filter((c) => c.state === "done").length}</div><div class="l">concluídos</div></div>
  <div class="card metric"><div class="n">${conflicts.length}</div><div class="l">conflitos worktree/branch</div></div>
</div>
<div class="hub-section-head"><h2>Conflitos ativos</h2><span class="small muted">Claims abertos compartilhando worktree ou branch</span></div>
${conflictCards || '<p class="empty-state">Nenhum conflito de worktree/branch detectado entre claims abertos.</p>'}

<div class="hub-section-head"><h2>Claims</h2>${nowStamp(now)}</div>
<form class="toolbar hub-toolbar" id="claimsToolbar" action="claims.html" method="get">
  <div class="field">
    <label for="claimsState">Estado</label>
    <select id="claimsState">
      <option value="open">Abertos</option>
      <option value="expired">Expirados</option>
      <option value="done">Concluídos</option>
      <option value="all">Todos</option>
    </select>
  </div>
  <div class="field">
    <label for="claimsProject">Projeto</label>
    <select id="claimsProject"><option value="">Todos os projetos</option>${projectKeys.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}</select>
  </div>
  <div class="field grow">
    <label for="claimsQ">Buscar</label>
    <input type="search" id="claimsQ" placeholder="tarefa, branch, sessão...">
  </div>
  <button type="button" class="btn" id="claimsClear">Limpar</button>
  <span class="result-count" id="claimsCount">${claims.length} claim(s)</span>
</form>
<div id="claimsList">
  ${claimCards || '<p class="empty-state">Nenhum claim registrado nos projetos.</p>'}
</div>`;

  const script = `
(function () {
  const cards = Array.from(document.querySelectorAll("#claimsList .claim-card"));
  const stateSel = document.getElementById("claimsState");
  const projectSel = document.getElementById("claimsProject");
  const qInput = document.getElementById("claimsQ");
  const count = document.getElementById("claimsCount");
  function apply(updateUrl) {
    const state = stateSel.value;
    const project = projectSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("state", state === "open" ? "" : state); setParam("project", project); setParam("q", q); }
    let visible = 0;
    for (const card of cards) {
      const ok = (state === "all" || card.dataset.state === state) &&
        (!project || card.dataset.project === project) &&
        (!q || (card.dataset.search || "").includes(q));
      card.hidden = !ok;
      if (ok) visible++;
    }
    count.textContent = visible + " de " + cards.length + " claim(s)";
  }
  stateSel.value = qs("state") || "open";
  projectSel.value = qs("project");
  qInput.value = qs("q");
  stateSel.addEventListener("change", () => apply(true));
  projectSel.addEventListener("change", () => apply(true));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("claimsClear").addEventListener("click", () => { stateSel.value = "open"; projectSel.value = ""; qInput.value = ""; apply(true); });
  apply(false);
})();`;

  return hubPage({
    page: "claims.html",
    title: "Claims e conflitos",
    subtitle: "Claims de branch/worktree entre projetos, expiração e conflitos de edição paralela",
    body,
    script,
    now,
  });
}

export function renderHealthPage(gl, { now = gl.now || Date.now() } = {}) {
  const health = gl.health || { stores: [], summary: {}, backups: [] };
  const stores = health.stores || [];
  const summary = health.summary || {};
  const storeCards = stores
    .map((s) => {
      const searchText = [s.key, s.status, ...(s.issues || []).map((i) => i.text)].join(" ").toLowerCase();
      const viewsText =
        s.viewsMissing === "all"
          ? "views ausentes"
          : Array.isArray(s.viewsMissing) && s.viewsMissing.length
          ? `views incompletas (${s.viewsMissing.join(", ")})`
          : s.viewsStale
          ? "views desatualizadas"
          : "views ok";
      const issues = (s.issues || []).length
        ? `<ul class="health-issues">${s.issues.map((i) => `<li>${levelBadge(i.level)} <span>${esc(i.text)}</span></li>`).join("")}</ul>`
        : `<div class="small" style="margin-top:6px">${badge("sem problemas", "level-ok")}</div>`;
      return `<article class="health-store" data-status="${esc(s.status)}" data-search="${esc(searchText)}">
        <div class="meta">
          <h3><a href="../${encodeURIComponent(s.key)}/views/index.html">${esc(s.key)}</a></h3>
          ${levelBadge(s.status)}
          ${badge(formatBytes(s.sizeBytes))}
          ${badge(`${s.fileCount} arquivo(s)`, "neutral")}
          ${badge(viewsText, s.viewsStale || s.viewsMissing === "all" || (Array.isArray(s.viewsMissing) && s.viewsMissing.length) ? "level-warn" : "level-ok")}
          ${s.archiveExists ? badge("ARCHIVE.md", "neutral") : ""}
          ${s.ledgerExists ? "" : badge("ledger ausente", "level-warn")}
        </div>
        <div class="small muted">Claims: ${s.activeClaims} aberto(s) · ${s.expiredClaims} expirado(s) · ${s.doneClaims} concluído(s)</div>
        ${s.ledgerError ? `<div class="small" style="color:var(--red)">ledger.json inválido: ${esc(s.ledgerError)}</div>` : ""}
        ${issues}
      </article>`;
    })
    .join("\n");

  const backupRows = (health.backups || [])
    .map(
      (b) => `<tr>
      <td class="mono">${esc(b.name)}</td>
      <td class="num">${b.stores}</td><td class="num">${b.notes}</td><td class="num">${b.fileCount}</td><td class="num">${formatBytes(b.sizeBytes)}</td>
    </tr>`
    )
    .join("");

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${summary.stores ?? stores.length}</div><div class="l">stores</div><div class="small muted">${summary.ok ?? 0} ok · ${summary.warn ?? 0} alerta(s) · ${summary.error ?? 0} erro(s)</div></div>
  <div class="card metric"><div class="n">${summary.issues ?? 0}</div><div class="l">achados de saúde</div></div>
  <div class="card metric"><div class="n">${formatBytes(summary.totalBytes ?? 0)}</div><div class="l">tamanho dos stores</div></div>
  <div class="card metric"><div class="n">${(health.backups || []).length}</div><div class="l">backups encontrados</div><div class="small muted">${formatBytes(summary.backups ?? 0)}</div></div>
</div>
<div class="section-card">
  <h3>Ledger global</h3>
  <div class="small muted">Versão do hub <span class="mono">${esc(gl.version ?? "?")}</span> · app <span class="mono">${esc(gl.appVersion || "?")}</span> · gerado em <span class="mono">${esc(fmt(now))}</span> · hash <span class="mono">${esc(String(gl.inputsHash || "").slice(0, 12))}</span></div>
  <div class="small muted">Projetos: ${(gl.projects || []).length} · sessões: ${(gl.sessions || []).length} · notas manuais: ${(gl.manualNotes || []).length} · fios: ${(gl.threads || []).length}</div>
  ${nowStamp(now)}
</div>

<div class="hub-section-head"><h2>Saúde por store</h2><span class="small muted">Checagens de views, ledger, notas, resumos, claims e tamanho</span></div>
<form class="toolbar hub-toolbar" id="healthToolbar" action="health.html" method="get">
  <div class="field">
    <label for="healthStatus">Status</label>
    <select id="healthStatus">
      <option value="">Todos</option>
      <option value="ok">OK</option>
      <option value="warn">Alerta</option>
      <option value="error">Erro</option>
    </select>
  </div>
  <div class="field grow">
    <label for="healthQ">Buscar</label>
    <input type="search" id="healthQ" placeholder="store, problema...">
  </div>
  <button type="button" class="btn" id="healthClear">Limpar</button>
  <span class="result-count" id="healthCount">${stores.length} store(s)</span>
</form>
<div id="healthList">
  ${storeCards || '<p class="empty-state">Nenhum store encontrado.</p>'}
</div>

<h2>Backups vizinhos</h2>
${
    backupRows
      ? `<div class="table-wrap"><table><thead><tr><th>Backup</th><th class="num">Stores</th><th class="num">Notas</th><th class="num">Arquivos</th><th class="num">Tamanho</th></tr></thead><tbody>${backupRows}</tbody></table></div>`
      : '<p class="empty-state">Nenhum backup encontrado ao lado do store.</p>'
  }
<p class="small muted">Backups são apenas detectados; nada é apagado automaticamente. Para atualizar views e ledger use <span class="cmd">node hub.mjs update</span>.</p>`;

  const script = `
(function () {
  const cards = Array.from(document.querySelectorAll("#healthList .health-store"));
  const statusSel = document.getElementById("healthStatus");
  const qInput = document.getElementById("healthQ");
  const count = document.getElementById("healthCount");
  function apply(updateUrl) {
    const status = statusSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("status", status); setParam("q", q); }
    let visible = 0;
    for (const card of cards) {
      const ok = (!status || card.dataset.status === status) && (!q || (card.dataset.search || "").includes(q));
      card.hidden = !ok;
      if (ok) visible++;
    }
    count.textContent = visible + " de " + cards.length + " store(s)";
  }
  statusSel.value = qs("status");
  qInput.value = qs("q");
  statusSel.addEventListener("change", () => apply(true));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("healthClear").addEventListener("click", () => { statusSel.value = ""; qInput.value = ""; apply(true); });
  apply(false);
})();`;

  return hubPage({
    page: "health.html",
    title: "Saúde do notebook",
    subtitle: "Diagnóstico por store: views, ledger, notas, resumos, claims, tamanho e backups",
    body,
    script,
    now,
  });
}

export function renderArchivePage(gl, { now = gl.now || Date.now() } = {}) {
  const archive = gl.archive || { projects: [], totals: {}, suggestDays: 30 };
  const config = gl.config || {};
  const entries = archive.projects || [];
  const totals = archive.totals || {};
  const bodyRows = entries
    .map((p) => {
      const searchText = [p.key, p.status, p.suggestion, p.archiveExists ? "archive" : ""].join(" ").toLowerCase();
      const buckets = p.buckets || { recent: 0, mid: 0, old: 0 };
      const cmd = p.status === "archived" ? `node hub.mjs unarchive ${p.key}` : `node hub.mjs archive ${p.key}`;
      return `<tr class="archive-row" data-status="${esc(p.status)}" data-search="${esc(searchText)}">
        <td><a href="../${encodeURIComponent(p.key)}/views/index.html">${esc(p.key)}</a></td>
        <td>${statusBadge(p.status)}</td>
        <td class="num">${p.manualNotes}</td>
        <td class="num">${p.retroNotes}</td>
        <td><span class="small">${buckets.recent} / ${buckets.mid} / ${buckets.old}</span><div class="table-sub">≤${archive.suggestDays}d / ≤90d / &gt;90d</div></td>
        <td class="num">${p.candidates}</td>
        <td class="num" style="white-space:nowrap">${formatBytes(p.sizeBytes)}</td>
        <td>${p.archiveExists ? badge("ARCHIVE.md", "neutral") : '<span class="muted small">—</span>'}</td>
        <td class="small">${esc(p.suggestion || "—")}${p.suggested ? ` ${badge("revisar", "level-warn")}` : ""}<div><button type="button" class="btn sm copy-btn" data-copy="${esc(cmd)}">Copiar comando</button></div></td>
      </tr>`;
    })
    .join("\n");

  const knownProjects = new Set(entries.map((p) => p.key));
  const archivedList = (config.archived || []).map((k) => (knownProjects.has(k) ? `<a class="badge" href="?q=${encodeURIComponent(k)}">${esc(k)}</a>` : badge(`${k} (ausente)`, "level-warn")));

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.archivedProjects ?? 0}</div><div class="l">projetos arquivados</div></div>
  <div class="card metric"><div class="n">${entries.filter((p) => p.status === "paused").length}</div><div class="l">projetos parados</div><div class="small muted">mais de ${config.pausedAfterDays} dias sem atividade</div></div>
  <div class="card metric"><div class="n">${totals.candidates ?? 0}</div><div class="l">notas candidatas</div><div class="small muted">mais de ${archive.suggestDays} dias</div></div>
  <div class="card metric"><div class="n">${(totals.manualNotes ?? 0) + (totals.retroNotes ?? 0)}</div><div class="l">notas no total</div><div class="small muted">${totals.manualNotes ?? 0} manual(is) · ${totals.retroNotes ?? 0} retroativa(s)</div></div>
</div>

<div class="section-card">
  <h3>Política de retenção</h3>
  <p class="small muted">Config em <span class="mono">hub-config.json</span>: <span class="mono">pausedAfterDays=${esc(config.pausedAfterDays)}</span>, <span class="mono">archiveSuggestDays=${esc(config.archiveSuggestDays)}</span>. Arquivar no hub só muda a classificação do projeto — nenhum arquivo é apagado. Para compactar notas antigas, consolide em <span class="mono">ARCHIVE.md</span> do projeto e mantenha as notas originais conforme sua política de retenção.</p>
  <div class="chips">Arquivados: ${archivedList.length ? archivedList.join(" ") : '<span class="muted small">nenhum</span>'}</div>
  <div class="chips" style="margin-top:8px">
    <span class="chip mono">node hub.mjs archive &lt;projeto&gt;</span>
    <span class="chip mono">node hub.mjs unarchive &lt;projeto&gt;</span>
    <span class="chip mono">node hub.mjs update</span>
  </div>
</div>

<form class="toolbar hub-toolbar" id="archiveToolbar" action="archive.html" method="get">
  <div class="field">
    <label for="archiveStatus">Status</label>
    <select id="archiveStatus">
      <option value="">Todos</option>
      <option value="active">Ativos</option>
      <option value="paused">Parados</option>
      <option value="archived">Arquivados</option>
    </select>
  </div>
  <div class="field grow">
    <label for="archiveQ">Buscar</label>
    <input type="search" id="archiveQ" placeholder="projeto, sugestão...">
  </div>
  <button type="button" class="btn" id="archiveClear">Limpar</button>
  <span class="result-count" id="archiveCount">${entries.length} projeto(s)</span>
</form>
<div class="table-wrap"><table>
  <thead><tr><th>Projeto</th><th>Status</th><th class="num">Manual</th><th class="num">Retro</th><th>Faixas de idade</th><th class="num">Candidatas</th><th class="num">Tamanho</th><th>Archive</th><th>Sugestão</th></tr></thead>
  <tbody id="archiveBody">
    ${bodyRows || '<tr><td colspan="9" class="empty-state">Nenhum projeto encontrado.</td></tr>'}
  </tbody>
</table></div>
<p class="small muted">${nowStamp(now)} · Faixas: recentes (≤ ${archive.suggestDays} dias) / intermediárias (≤ 90 dias) / antigas (&gt; 90 dias).</p>`;

  const script = `
(function () {
  const rows = Array.from(document.querySelectorAll("#archiveBody .archive-row"));
  const statusSel = document.getElementById("archiveStatus");
  const qInput = document.getElementById("archiveQ");
  const count = document.getElementById("archiveCount");
  function apply(updateUrl) {
    const status = statusSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("status", status); setParam("q", q); }
    let visible = 0;
    for (const row of rows) {
      const ok = (!status || row.dataset.status === status) && (!q || (row.dataset.search || "").includes(q));
      row.hidden = !ok;
      if (ok) visible++;
    }
    count.textContent = visible + " de " + rows.length + " projeto(s)";
  }
  statusSel.value = qs("status");
  qInput.value = qs("q");
  statusSel.addEventListener("change", () => apply(true));
  qInput.addEventListener("input", debounce(() => apply(true), 150));
  document.getElementById("archiveClear").addEventListener("click", () => { statusSel.value = ""; qInput.value = ""; apply(true); });
  apply(false);
})();`;

  return hubPage({
    page: "archive.html",
    title: "Arquivo e retenção",
    subtitle: "Projetos ativos, parados e arquivados, faixas de idade das notas, tamanho e sugestões de compactação",
    body,
    script,
    now,
  });
}
