// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:10 | Tipo: criacao | Motivo: Hub global entre projetos (v1.1.0) | Antes: inexistente | Depois: paginas de claims/conflitos, saude do notebook e arquivo/retencao
// @data 28-12-2026 11:44 | Tipo: melhoria | Motivo: Hub em ingles simples para leigos (v1.2.0) | Antes: textos tecnicos em portugues | Depois: Active Edits, Health acionavel e Archive com botoes reais em ingles simples
// @data 28-12-2026 12:07 | Tipo: correcao | Motivo: Evitar links quebrados para projetos sem paginas geradas | Antes: Health e Archive linkavam para views/index.html inexistente | Depois: nome fica sem link e recebe aviso de notebook nao pronto
// @data 28-12-2026 12:10 | Tipo: correcao | Motivo: Evitar link quebrado em Active Edits para projeto sem notebook | Antes: badge do projeto sempre apontava para views/index.html | Depois: badge vira texto quando hasNotebook e false
// @data 28-12-2026 12:14 | Tipo: correcao | Motivo: Evitar link quebrado no botao de notebook em Active Edits | Antes: botao sempre apontava para views/index.html | Depois: botao so aparece quando hasNotebook e true
// @data 28-12-2026 13:31 | Tipo: melhoria | Motivo: Hub interativo artesanal (v1.3.0) | Antes: Health sem grupos/update individual e Archive sem Undo/mobile | Depois: grupos e update por projeto, confirmacao com nome/Undo, tabela em cartoes no mobile
// @data 28-12-2026 14:30 | Tipo: correcao | Motivo: Compactar Health e Archive apos screenshots (v1.3.1) | Antes: cartoes de Health altos e Archive com 9 colunas/acoes apertadas | Depois: cartoes compactos e tabela com 7 colunas legiveis

// @data 28-12-2026 15:24 | Tipo: melhoria | Motivo: Health mostra atividade agregada do OpenCode DB (v1.4.0) | Antes: Health apenas validava notebooks | Depois: secao OpenCode activity com tools, erros, tokens, custo e checklists, com fallback visivel
// @data 28-12-2026 17:00 | Tipo: correcao | Motivo: Clear filters disabled em claims/health/archive (v0.1.4) | Antes: botoes ativos sem filtro | Depois: disabled ate existir filtro
// @data 28-12-2026 17:35 | Tipo: melhoria | Motivo: Compactar Health (projetos ok/backups recolhidos) e Archive (sem coluna Size) (v0.1.8) | Antes: 31 cards saudaveis e tabela com 7 colunas | Depois: detalhes recolhidos e tabela mais enxuta
// @data 28-12-2026 17:46 | Tipo: melhoria | Motivo: Archive paginado com 10 linhas + Show more (v0.2.0) | Antes: 31 linhas/10k px no mobile | Depois: 10 linhas iniciais e carregamento incremental
// @data 28-12-2026 17:51 | Tipo: melhoria | Motivo: Rodapes de acao alinhados em Health e Archive mobile (v0.2.1) | Antes: action-row e celula Action sem contrato de alinhamento | Depois: card-actions e archive-actions flexiveis
// @data 28-12-2026 18:25 | Tipo: melhoria | Motivo: Botao Mark done em claims ativos/expirados no Active Edits (v0.2.6) | Antes: claim so fechava por CLI | Depois: botao chama /api/claim com confirmacao

// Plain-English global hub pages: Active Edits, Health, Archive.

import {
  badge,
  compactNumber,
  DAY_MS,
  esc,
  formatBytes,
  formatCost,
  formatTokens,
  helpTip,
  hubPage,
  levelBadge,
  nameFor,
  nowStamp,
  projectPageHref,
  serverNote,
  statusBadge,
  timeTag,
} from "./base.mjs";

function parseIso(iso) {
  const ms = Date.parse(String(iso || ""));
  return Number.isFinite(ms) ? ms : 0;
}

function renderClaimsPage(gl, { now = gl.now || Date.now() } = {}) {
  const claims = gl.claims || [];
  const conflicts = gl.conflictGroups || [];
  const totals = gl.totals || {};
  const projectKeys = [...new Set(claims.map((c) => c.project))].sort((a, b) => nameFor(gl, a).localeCompare(nameFor(gl, b)));
  const stateLabel = { open: "Active", expired: "Expired", done: "Finished" };
  const stateCls = { open: "level-ok", expired: "level-warn", done: "neutral" };
  const projectByKey = new Map((gl.projects || []).map((p) => [p.key, p]));
  const projectBadge = (key) => {
    const name = nameFor(gl, key);
    const info = projectByKey.get(key);
    return info && info.hasNotebook === false
      ? `<span class="badge" title="Notebook pages not generated yet">${esc(name)}</span>`
      : `<a class="badge" href="index.html?project=${encodeURIComponent(key)}">${esc(name)}</a>`;
  };

  const claimCards = claims
    .map((c) => {
      const searchText = [c.project, c.projectName || nameFor(gl, c.project), c.task, c.branch, c.session_id, c.state, c.worktreeLabel].join(" ").toLowerCase();
      const projectName = c.projectName || nameFor(gl, c.project);
      const info = projectByKey.get(c.project);
      const projBadge = info && info.hasNotebook === false
        ? `<span class="badge" title="Notebook pages not generated yet">${esc(projectName)}</span>`
        : `<a class="badge" href="index.html?project=${encodeURIComponent(c.project)}">${esc(projectName)}</a>`;
      const conflictHtml = c.conflicts && c.conflicts.length
        ? `<div class="conflict-note">Conflict: ${c.conflicts
            .map((x) => `${esc(nameFor(gl, x.project))} · ${esc(x.branch)} · session <span class="mono">${esc(x.session_id)}</span>`)
            .join("; ")}</div>`
        : "";
      return `<article class="claim-card ${esc(c.state)}" data-state="${esc(c.state)}" data-project="${esc(c.project)}" data-search="${esc(searchText)}"${c.state === "open" ? "" : " hidden"}>
        <div class="meta">
          ${badge(stateLabel[c.state] || c.state, stateCls[c.state] || "")}
          ${projBadge}
          ${c.branch ? `<span class="chip mono">${esc(c.branch)}</span>` : ""}
          ${c.conflicts && c.conflicts.length ? badge(`${c.conflicts.length} conflict(s)`, "level-error") : ""}
          <h3>${esc(c.task || "(no task title)")}</h3>
        </div>
        <div class="small muted">Started ${timeTag(parseIso(c.created_at), now)} · Updated ${timeTag(parseIso(c.updated_at), now)} · Expires ${c.expires_at ? timeTag(parseIso(c.expires_at), now) : "never"} · Folder <span class="mono">${esc(c.worktreeLabel || "—")}</span></div>
        ${conflictHtml}
        <div class="chips" style="margin-top:8px">
          ${info && info.hasNotebook === false ? "" : `<a class="btn sm" href="../${encodeURIComponent(c.project)}/views/index.html">Open project notebook</a>`}
          <a class="btn sm" href="../${encodeURIComponent(c.project)}/claims/${encodeURIComponent(c.file)}">Open edit record</a>
          ${c.state !== "done" ? `<button type="button" class="btn sm" data-action="claim-done" data-key="${esc(c.project)}" data-file="${esc(c.file)}" data-task="${esc((c.task || "").slice(0, 90))}">Mark done</button>` : ""}
          <button type="button" class="btn sm copy-btn" data-copy="${esc(c.session_id || c.task)}">Copy session ID</button>
        </div>
      </article>`;
    })
    .join("\n");

  const conflictCards = conflicts
    .map((g) => {
      const typeText = g.type === "same_worktree" ? "Same folder, different branches" : "Same branch and folder";
      return `<article class="conflict-card">
        <div class="meta" style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
          ${badge(typeText, "level-error")}
          <span class="mono">${esc(g.worktreeLabel)}</span>
          ${g.branches.map((b) => `<span class="chip mono">${esc(b)}</span>`).join("")}
        </div>
        <ul class="digest-list">${g.claims
          .map(
            (c) =>
              `<li>${projectBadge(c.project)} branch <span class="mono">${esc(c.branch)}</span> · session <span class="mono">${esc(c.session_id)}</span> · ${esc(c.task)} · <a href="../${encodeURIComponent(c.project)}/claims/${encodeURIComponent(c.file)}">edit record</a></li>`
          )
          .join("")}</ul>
        <p class="small muted">To resolve this, ask the other session to finish or pause its edit. Advanced users can close it with <span class="mono">node branchguard.mjs release --status done</span>.</p>
      </article>`;
    })
    .join("\n");

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.claimsOpen ?? claims.filter((c) => c.state === "open").length}</div><div class="l">active edits</div></div>
  <div class="card metric"><div class="n">${totals.claimsExpired ?? claims.filter((c) => c.state === "expired").length}</div><div class="l">expired</div></div>
  <div class="card metric"><div class="n">${totals.claimsDone ?? claims.filter((c) => c.state === "done").length}</div><div class="l">finished</div></div>
  <div class="card metric"><div class="n">${conflicts.length}</div><div class="l">folder or branch conflicts</div></div>
</div>
<div class="hub-section-head"><h2>Conflicts to resolve ${helpTip("A conflict means two active edits are using the same folder or branch at the same time.")}</h2><span class="small muted">Active edits sharing a folder or branch</span></div>
${conflictCards || '<p class="empty-state">No folder or branch conflicts right now.</p>'}

<div class="hub-section-head"><h2>Active Edits</h2>${nowStamp(now)}</div>
<form class="toolbar hub-toolbar" id="claimsToolbar" action="claims.html" method="get">
  <div class="field">
    <label for="claimsState">Show</label>
    <select id="claimsState">
      <option value="open">Active edits</option>
      <option value="expired">Expired</option>
      <option value="done">Finished</option>
      <option value="all">All edits</option>
    </select>
  </div>
  <div class="field">
    <label for="claimsProject">Project</label>
    <select id="claimsProject"><option value="">All projects</option>${projectKeys.map((k) => `<option value="${esc(k)}">${esc(nameFor(gl, k))}</option>`).join("")}</select>
  </div>
  <div class="field grow">
    <label for="claimsQ">Search</label>
    <input type="search" id="claimsQ" placeholder="Task, branch, or session...">
  </div>
  <button type="button" class="btn" id="claimsClear" disabled>Clear filters</button>
  <span class="result-count" id="claimsCount">${claims.length} edit(s)</span>
</form>
<div class="filter-chips" id="claimsChips" aria-label="Active filters"></div>
<div id="claimsList">
  ${claimCards || '<p class="empty-state">No edits recorded yet. Active edits appear here when a helper session starts working on a project.</p>'}
</div>`;

  const script = `
(function () {
  const cards = Array.from(document.querySelectorAll("#claimsList .claim-card"));
  const stateSel = document.getElementById("claimsState");
  const projectSel = document.getElementById("claimsProject");
  const qInput = document.getElementById("claimsQ");
  const count = document.getElementById("claimsCount");
  const clearBtn = document.getElementById("claimsClear");
  const chips = document.getElementById("claimsChips");
  function apply(updateUrl) {
    const state = stateSel.value;
    const project = projectSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("state", state === "open" ? "" : state); setParam("project", project); setParam("q", q); }
    if (clearBtn) clearBtn.disabled = !(state !== "open" || project || q);
    let visible = 0;
    for (const card of cards) {
      const ok = (state === "all" || card.dataset.state === state) &&
        (!project || card.dataset.project === project) &&
        (!q || (card.dataset.search || "").includes(q));
      card.hidden = !ok;
      if (ok) visible++;
    }
    count.textContent = visible + " of " + cards.length + " edit(s)";
    renderFilterChips(chips, [
      { label: "Show", value: state === "open" ? "" : state, text: stateSel.options[stateSel.selectedIndex].text, clear: () => { stateSel.value = "open"; apply(true); } },
      { label: "Project", value: project, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
    ]);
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
    title: "Active Edits",
    subtitle: "Who is working on which folder or branch right now",
    body,
    script,
    now,
    gl,
  });
}

function renderHealthPage(gl, { now = gl.now || Date.now() } = {}) {
  const health = gl.health || { stores: [], summary: {}, backups: [] };
  const stores = health.stores || [];
  const summary = health.summary || {};
  const errorCount = summary.error || 0;
  const warnCount = summary.warn || 0;
  const headline = errorCount ? "Some notebooks need attention" : warnCount ? "A few things need attention" : "All notebooks look good";
  const headMessage = errorCount
    ? `${errorCount} project(s) have a problem and ${warnCount} have small issues. You can update the pages first, then read the details below.`
    : warnCount
    ? `${warnCount} project(s) have small issues. Updating project pages usually fixes missing or older pages.`
    : "Every project notebook is ready to read. You can update pages at any time after adding new notes.";
  const groups = [
    { key: "update", title: "Needs a page update", codes: ["views_missing", "views_partial", "views_stale", "notes_missing", "goal_missing", "project_mismatch", "threads_error", "claims_expired"] },
    { key: "folder", title: "Folder not found", codes: ["root_unavailable", "meta_missing"] },
    { key: "empty", title: "No history yet", codes: ["ledger_missing", "meta_invalid", "ledger_invalid"] },
    { key: "notes", title: "Small notes to tidy", codes: ["summary_missing"] },
  ];
  const groupCounts = groups.map((g) => ({
    ...g,
    projects: stores.filter((s) => (s.issues || []).some((i) => g.codes.includes(i.code))).length,
  }));

  const problemStores = stores.filter((s) => s.status !== "ok");
  const okStores = stores.filter((s) => s.status === "ok");
  const renderStoreCard = (s) => {
      const storeName = s.name || nameFor(gl, s.key);
      const searchText = [s.key, storeName, s.status, ...(s.issues || []).map((i) => i.text)].join(" ").toLowerCase();
      const noHistory = s.ledgerExists === false;
      const viewsText = noHistory
        ? "No history yet"
        : s.viewsMissing === "all"
        ? "Pages not generated yet"
        : Array.isArray(s.viewsMissing) && s.viewsMissing.length
        ? `Some pages missing (${s.viewsMissing.length})`
        : s.viewsStale
        ? "Pages are older than the latest history"
        : "Pages are up to date";
      const issues = (s.issues || []).length
        ? `<ul class="plain-list">${s.issues.map((i) => `<li class="issue-line">${levelBadge(i.level)} <span>${esc(i.text)}</span></li>`).join("")}</ul>`
        : "";
      const hasBook = s.hasNotebook !== false;
      return `<article class="health-store" data-status="${esc(s.status)}" data-search="${esc(searchText)}">
        <div class="meta">
          <h3>${hasBook ? `<a href="../${encodeURIComponent(s.key)}/views/index.html">${esc(storeName)}</a>` : esc(storeName)}</h3>
          ${levelBadge(s.status)}
          ${badge(viewsText, s.viewsStale || s.viewsMissing === "all" || (Array.isArray(s.viewsMissing) && s.viewsMissing.length) ? "level-warn" : "level-ok")}
        </div>
        <div class="small muted">${s.activeClaims} active edit(s) · ${s.expiredClaims} expired · ${s.doneClaims} finished</div>
        ${issues}
        <div class="action-row card-actions" style="margin-top:6px">
          <a class="btn sm" href="${projectPageHref(s.key)}">Open project page</a>
          ${s.status !== "ok" || s.viewsStale || s.viewsMissing === "all" || (Array.isArray(s.viewsMissing) && s.viewsMissing.length) ? `<button type="button" class="btn sm" data-action="update" data-key="${esc(s.key)}" title="Update this project">Update this project</button>` : ""}
        </div>
        <details class="tech-details"><summary>Show technical details</summary><div>
          <p class="small muted">Project ID: <span class="mono">${esc(s.key)}</span> · Size: ${esc(formatBytes(s.sizeBytes))} · Files: ${s.fileCount} · Archive file: ${s.archiveExists ? "yes" : "no"} · History file: ${s.ledgerExists ? "yes" : "no"}</p>
          ${s.ledgerError ? `<p class="small" style="color:var(--red)">History could not be read: ${esc(s.ledgerError)}</p>` : ""}
          ${hasBook ? `<p class="small"><a href="../${encodeURIComponent(s.key)}/views/index.html">Older notebook pages</a></p>` : ""}
          <pre>node hub.mjs update</pre>
        </div></details>
      </article>`;
  };
  const problemCards = problemStores.map(renderStoreCard).join("\n");
  const okCards = okStores.map(renderStoreCard).join("\n");

  const oc = gl.opencode || null;
  const ocAvailable = Boolean(oc && oc.available);
  const ocTotals = ocAvailable && oc.totals ? oc.totals : null;
  const ocToolRows = ocAvailable && Array.isArray(oc.tools)
    ? oc.tools
        .slice(0, 8)
        .map((tool) => `<tr><td class="mono">${esc(tool.name)}</td><td class="num">${tool.count}</td><td class="num">${tool.errors || 0}</td></tr>`)
        .join("")
    : "";
  const ocSummaryBits = ocTotals
    ? [
        `${compactNumber(ocTotals.sessions)} tracked session(s) across ${ocTotals.projects} project(s)`,
        `${compactNumber(ocTotals.tools.total)} tool call(s)${ocTotals.tools.errors ? ` (${ocTotals.tools.errors} failed)` : ""}`,
        `${formatTokens(ocTotals.tokens.total)} tokens`,
        ...(ocTotals.cost > 0 ? [`${formatCost(ocTotals.cost)} recorded cost`] : []),
        ...(ocTotals.todos.total > 0 ? [`${ocTotals.todos.done}/${ocTotals.todos.total} checklist item(s) done`] : []),
      ]
    : [];
  const ocSection = ocAvailable && ocTotals && ocTotals.sessions
    ? `<section class="section-card" style="margin-bottom:12px" data-opencode-summary>
  <div class="hub-section-head" style="margin-top:0"><h3>OpenCode activity</h3><span class="small muted">Read-only local summary · no conversation content</span></div>
  <p class="small muted" style="margin-top:0">${ocSummaryBits.join(" · ")}.</p>
  <div class="chips">${(oc.tools || []).slice(0, 6).map((tool) => `<span class="chip" title="${esc(`${tool.count} call(s)${tool.errors ? `, ${tool.errors} failed` : ""}`)}">${esc(tool.name)} · ${compactNumber(tool.count)}${tool.errors ? ` · ${tool.errors} failed` : ""}</span>`).join("")}</div>
  <details class="tech-details"><summary>Show tool and activity details</summary><div>
    ${ocToolRows ? `<div class="table-wrap"><table><thead><tr><th>Tool</th><th class="num">Calls</th><th class="num">Failed</th></tr></thead><tbody>${ocToolRows}</tbody></table></div>` : '<p class="small muted">No tool calls recorded yet.</p>'}
    <p class="small muted">Messages tracked: ${compactNumber(ocTotals.messages.total)} (${compactNumber(ocTotals.messages.user)} user, ${compactNumber(ocTotals.messages.assistant)} assistant, ${ocTotals.messages.compaction} compaction(s), ${ocTotals.messages.agentSwitched + ocTotals.messages.modelSwitched} agent/model switch(es)). Forks: ${ocTotals.forks} · subtask sessions: ${ocTotals.subagents} · archived: ${ocTotals.archived}. Code churn summary: +${compactNumber(ocTotals.churn.additions)}/-${compactNumber(ocTotals.churn.deletions)} across ${ocTotals.churn.files} file(s).</p>
  </div></details>
</section>`
    : "";

  const backupRows = (health.backups || [])
    .map(
      (b) => `<tr>
      <td class="mono">${esc(b.name)}</td>
      <td class="num">${b.stores}</td><td class="num">${b.notes}</td><td class="num">${b.fileCount}</td><td class="num">${formatBytes(b.sizeBytes)}</td>
    </tr>`
    )
    .join("");

  const body = `
<section class="section-card recommend-card">
  <div class="hub-section-head" style="margin-top:0"><h2>${esc(headline)}</h2>${nowStamp(now)}</div>
  <p>${esc(headMessage)}</p>
  <div class="action-row">
    <button type="button" class="btn primary" data-action="update">Update projects that need attention</button>
    <a class="btn sm" href="help.html">How to use this hub</a>
  </div>
  ${serverNote()}
  <div class="issue-groups">${groupCounts.filter((g) => g.projects > 0).map((g) => `<span class="issue-group"><strong>${esc(g.title)}</strong>: ${g.projects} project(s)</span>`).join("") || '<span class="small muted">No grouped issues right now.</span>'}</div>
</section>

<div class="grid cards">
  <div class="card metric"><div class="n">${summary.stores ?? stores.length}</div><div class="l">projects checked</div><div class="small muted">${summary.ok ?? 0} look good · ${warnCount} need attention · ${errorCount} error(s)</div></div>
  <div class="card metric"><div class="n">${formatBytes(summary.totalBytes ?? 0)}</div><div class="l">total notebook size</div></div>
  <div class="card metric"><div class="n">${(health.backups || []).length}</div><div class="l">backup copies found</div><div class="small muted">${formatBytes(summary.backups ?? 0)}</div></div>
</div>

${ocSection}

<div class="hub-section-head"><h2>Health</h2><span class="small muted">Check each project notebook below</span></div>
<form class="toolbar hub-toolbar" id="healthToolbar" action="health.html" method="get">
  <div class="field">
    <label for="healthStatus">Show</label>
    <select id="healthStatus">
      <option value="">All projects</option>
      <option value="ok">Look good</option>
      <option value="warn">Need attention</option>
      <option value="error">Error</option>
    </select>
  </div>
  <div class="field grow">
    <label for="healthQ">Search</label>
    <input type="search" id="healthQ" placeholder="Project or problem...">
  </div>
  <button type="button" class="btn" id="healthClear" disabled>Clear filters</button>
  <span class="result-count" id="healthCount">${stores.length} project(s)</span>
</form>
<div class="filter-chips" id="healthChips" aria-label="Active filters"></div>
<div id="healthList">
  ${problemCards || '<p class="empty-state">No projects need attention right now.</p>'}
</div>
${okStores.length ? `<details class="tech-details" id="healthyProjects"><summary>Show ${okStores.length} project(s) that look good</summary><div id="healthyList" style="margin-top:8px">${okCards}</div></details>` : ""}

<details class="tech-details"><summary>Backup copies (${(health.backups || []).length})</summary><div>
<p class="small muted">Backups are shown for reference only. Nothing is deleted automatically.</p>
${
    backupRows
      ? `<div class="table-wrap"><table><thead><tr><th>Backup</th><th class="num">Projects</th><th class="num">Notes</th><th class="num">Files</th><th class="num">Size</th></tr></thead><tbody>${backupRows}</tbody></table></div>`
      : '<p class="empty-state">No backup copies found next to this hub.</p>'
  }
</div></details>
<details class="tech-details"><summary>Technical details</summary><div>
  <p class="small muted">Hub data version <span class="mono">${esc(gl.version ?? "?")}</span> · app <span class="mono">${esc(gl.appVersion || "?")}</span> · generated <span class="mono">${esc(nowStamp(now))}</span></p>
  <p class="small muted">Projects: ${(gl.projects || []).length} · work sessions: ${(gl.sessions || []).length} · handoff notes: ${(gl.manualNotes || []).length} · open topics: ${(gl.threads || []).length}</p>
  <p class="small muted">OpenCode database: ${ocAvailable ? `available (${esc(oc.source || "opencode.db")})` : `not used (${esc((oc && oc.reason) || "unavailable")})`}.</p>
  <pre>node hub.mjs update\nnode hub.mjs health</pre>
</div></details>`;

  const script = `
(function () {
  const cards = Array.from(document.querySelectorAll("#healthList .health-store, #healthyList .health-store"));
  const healthy = document.getElementById("healthyProjects");
  const statusSel = document.getElementById("healthStatus");
  const qInput = document.getElementById("healthQ");
  const count = document.getElementById("healthCount");
  const clearBtn = document.getElementById("healthClear");
  const chips = document.getElementById("healthChips");
  function apply(updateUrl) {
    const status = statusSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("status", status); setParam("q", q); }
    if (clearBtn) clearBtn.disabled = !(status || q);
    if (healthy) healthy.open = Boolean(status || q);
    let visible = 0;
    for (const card of cards) {
      const ok = (!status || card.dataset.status === status) && (!q || (card.dataset.search || "").includes(q));
      card.hidden = !ok;
      if (ok) visible++;
    }
    count.textContent = visible + " of " + cards.length + " project(s)";
    renderFilterChips(chips, [
      { label: "Show", value: status, text: statusSel.options[statusSel.selectedIndex].text, clear: () => { statusSel.value = ""; apply(true); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true); } },
    ]);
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
    title: "Health",
    subtitle: "Make sure every project notebook is ready to read",
    body,
    script,
    now,
    gl,
  });
}

function renderArchivePage(gl, { now = gl.now || Date.now() } = {}) {
  const archive = gl.archive || { projects: [], totals: {}, suggestDays: 30 };
  const config = gl.config || {};
  const entries = archive.projects || [];
  const totals = archive.totals || {};
  const ARCHIVE_PAGE = 10;
  const bodyRows = entries
    .map((p, idx) => {
      const projectName = p.name || nameFor(gl, p.key);
      const searchText = [p.key, projectName, p.status, p.suggestion, p.archiveExists ? "archive" : ""].join(" ").toLowerCase();
      const buckets = p.buckets || { recent: 0, mid: 0, old: 0 };
      const project = (gl.projects || []).find((x) => x.key === p.key);
      const cmd = p.status === "archived" ? `node hub.mjs unarchive ${p.key}` : `node hub.mjs archive ${p.key}`;
      const action = p.status === "archived" ? "reactivate" : "archive";
      const actionLabel = p.status === "archived" ? "Reactivate" : "Archive";
      return `<tr class="archive-row" data-status="${esc(p.status)}" data-search="${esc(searchText)}"${idx >= ARCHIVE_PAGE ? " hidden" : ""}>
        <td data-label="Project"><a href="${projectPageHref(p.key)}">${esc(projectName)}</a>${p.suggestion ? `<div class="table-sub" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(p.suggestion)}</div>` : ""}</td>
        <td data-label="Status">${statusBadge(p.status, project, now)}${p.archiveExists ? ` <span class="table-sub">ARCHIVE.md</span>` : ""}</td>
        <td data-label="Notes" class="num">${p.manualNotes + p.retroNotes}<div class="table-sub">${p.manualNotes} handoff · ${p.retroNotes} session</div></td>
        <td data-label="Note ages"><span class="small">${buckets.recent} recent · ${buckets.mid} medium · ${buckets.old} old</span><div class="table-sub">recent ≤ ${archive.suggestDays}d · medium ≤ 90d · old &gt; 90d</div></td>
        <td data-label="Old notes" class="num">${p.candidates}</td>
        <td data-label="Action" class="archive-actions"><button type="button" class="btn sm" data-action="${action}" data-key="${esc(p.key)}" data-name="${esc(projectName)}">${actionLabel}</button>${p.suggested ? ` ${badge("review", "level-warn")}` : ""}</td>
      </tr>`;
    })
    .join("\n");

  const knownProjects = new Set(entries.map((p) => p.key));
  const archivedList = (config.archived || []).map((k) => (knownProjects.has(k) ? `<a class="badge" href="?q=${encodeURIComponent(nameFor(gl, k).toLowerCase())}">${esc(nameFor(gl, k))}</a>` : badge(`${k} (not found)`, "level-warn")));

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${totals.archivedProjects ?? 0}</div><div class="l">archived projects</div></div>
  <div class="card metric"><div class="n">${entries.filter((p) => p.status === "paused").length}</div><div class="l">no recent activity</div><div class="small muted">more than ${config.pausedAfterDays} days</div></div>
  <div class="card metric"><div class="n">${totals.candidates ?? 0}</div><div class="l">old notes to review</div><div class="small muted">older than ${archive.suggestDays} days</div></div>
  <div class="card metric"><div class="n">${(totals.manualNotes ?? 0) + (totals.retroNotes ?? 0)}</div><div class="l">handoff notes in total</div><div class="small muted">${totals.manualNotes ?? 0} manual · ${totals.retroNotes ?? 0} session</div></div>
</div>

<section class="section-card">
  <h3>How archiving works ${helpTip("Archiving only hides a project from the main list. No files are deleted.")}</h3>
  <p class="small muted">Archiving a project hides it from the main list, but all notes stay in place. You can reactivate a project at any time. To review old notes, summarize them in <span class="mono">ARCHIVE.md</span>; nothing is deleted automatically.</p>
  <div class="chips">Archived: ${archivedList.length ? archivedList.join(" ") : '<span class="muted small">none yet</span>'}</div>
  <div class="action-row" style="margin-top:8px"><a class="btn sm" href="help.html">How to use this hub</a></div>
  <details class="tech-details"><summary>Technical details</summary><div>
    <p class="small muted">Settings in <span class="mono">hub-config.json</span>: <span class="mono">pausedAfterDays=${esc(config.pausedAfterDays)}</span>, <span class="mono">archiveSuggestDays=${esc(config.archiveSuggestDays)}</span>.</p>
    <p class="small muted">Advanced commands:</p>
    <pre>node hub.mjs archive &lt;project-key&gt;\nnode hub.mjs unarchive &lt;project-key&gt;\nnode hub.mjs update</pre>
  </div></details>
</section>

<form class="toolbar hub-toolbar" id="archiveToolbar" action="archive.html" method="get">
  <div class="field">
    <label for="archiveStatus">Show</label>
    <select id="archiveStatus">
      <option value="">All projects</option>
      <option value="active">Active</option>
      <option value="paused">No recent activity</option>
      <option value="archived">Archived</option>
    </select>
  </div>
  <div class="field grow">
    <label for="archiveQ">Search</label>
    <input type="search" id="archiveQ" placeholder="Project or suggestion...">
  </div>
  <button type="button" class="btn" id="archiveClear" disabled>Clear filters</button>
  <span class="result-count" id="archiveCount">${entries.length} project(s)</span>
</form>
<div class="filter-chips" id="archiveChips" aria-label="Active filters"></div>
<div class="table-wrap"><table class="archive-table">
  <thead><tr><th>Project</th><th>Status</th><th class="num">Notes</th><th>Note ages</th><th class="num">Old notes</th><th>Action</th></tr></thead>
  <tbody id="archiveBody">
    ${bodyRows || '<tr><td colspan="6" class="empty-state">No projects found yet.</td></tr>'}
  </tbody>
</table></div>
<div class="load-more"><button type="button" class="btn" id="archiveMore"${entries.length > ARCHIVE_PAGE ? "" : " hidden"}>Show more projects</button></div>
${serverNote()}
<p class="small muted">${nowStamp(now)} · Note ages: recent (≤ ${archive.suggestDays} days) · medium (≤ 90 days) · old (&gt; 90 days).</p>`;

  const script = `
(function () {
  const rows = Array.from(document.querySelectorAll("#archiveBody .archive-row"));
  const statusSel = document.getElementById("archiveStatus");
  const qInput = document.getElementById("archiveQ");
  const count = document.getElementById("archiveCount");
  const clearBtn = document.getElementById("archiveClear");
  const chips = document.getElementById("archiveChips");
  const more = document.getElementById("archiveMore");
  const PAGE = ${ARCHIVE_PAGE};
  let shown = PAGE;
  function apply(updateUrl, keepPage) {
    const status = statusSel.value;
    const q = qInput.value.trim().toLowerCase();
    if (updateUrl) { setParam("status", status); setParam("q", q); }
    if (clearBtn) clearBtn.disabled = !(status || q);
    if (!keepPage) shown = PAGE;
    let matched = 0;
    for (const row of rows) {
      const ok = (!status || row.dataset.status === status) && (!q || (row.dataset.search || "").includes(q));
      if (ok) matched++;
      row.hidden = !(ok && matched <= shown);
    }
    if (more) more.hidden = matched <= shown;
    count.textContent = matched + " of " + rows.length + " project(s)" + (matched > shown ? " (showing " + shown + ")" : "");
    renderFilterChips(chips, [
      { label: "Show", value: status, text: statusSel.options[statusSel.selectedIndex].text, clear: () => { statusSel.value = ""; apply(true, false); } },
      { label: "Search", value: q, text: q, clear: () => { qInput.value = ""; apply(true, false); } },
    ]);
  }
  statusSel.value = qs("status");
  qInput.value = qs("q");
  statusSel.addEventListener("change", () => apply(true, false));
  qInput.addEventListener("input", debounce(() => apply(true, false), 150));
  if (more) more.addEventListener("click", () => { shown += PAGE; apply(false, true); });
  document.getElementById("archiveClear").addEventListener("click", () => { statusSel.value = ""; qInput.value = ""; apply(true, false); });
  apply(false, false);
})();`;

  return hubPage({
    page: "archive.html",
    title: "Archive",
    subtitle: "Keep old projects out of the main list without deleting anything",
    body,
    script,
    now,
    gl,
  });
}

export { renderArchivePage, renderClaimsPage, renderHealthPage };
