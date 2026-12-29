// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:36 | Tipo: melhoria | Motivo: Parse de operadores, chips de operador, facets clicaveis e preview por card (v0.3.7) | Antes: apenas termos livres e filtros fixos | Depois: parseQuery/removeOp, renderFacets, openPeek no card e Load more
// @hist 28-12-2026 13:31 criação — Motivo: Search com destaque, teclado, recentes e foco em projeto (v1.3.0) (Antes: busca simples sem destaque nem teclado → Depois: mark, setas/Enter, buscas recentes, sugestoes e filtro so deste projeto) · 28-12-2026 17:00 correção — Motivo: Remover checkbox Only this project e desabilitar Clear sem filtro (v0.1.4) (Antes: checkbox ligava projeto sozinho e Clear no-op → Depois: filtro de projeto unico e Clear com estado disabled) · 28-12-2026 17:46 melhoria — Motivo: Search comeca limpo com prompt em vez de 50 resultados (v0.2.0) (Antes: pagina abria com parede de 50 cards e 4000px → Depois: prompt inicial; resultados so com busca ou filtro) · 29-12-2026 18:35 melhoria — Motivo: Search com operadores project:/type:/branch:/is:, facetas, preview e Load more (v0.3.7) (Antes: busca textual com filtros de tipo/projeto → Depois: operadores, facetas por tipo, preview em Quick Peek, Load more e indice com dead ends/arquivos/claims)

// Plain-English global Search with highlight, keyboard navigation and recent searches.

import { buildSearchIndex } from "../hubstore.mjs";
import { badge, esc, hubPage, nameFor, projectPageHref, safeJson, taskStatusBadge, timeTag } from "./base.mjs";

function searchItemServer(item, now) {
  const kindClass = item.kind === "Work session" ? "kind-retro" : item.kind === "Handoff note" ? "kind-manual" : item.kind === "Decision" ? "accent" : "neutral";
  return `<article class="result-item" data-index="0">
    <div class="meta">
      <span class="when small muted">${timeTag(item.date, now)}</span>
      ${badge(item.kind, kindClass)}
      <a class="badge" href="project.html?key=${encodeURIComponent(item.project)}">${esc(item.projectName || item.project)}</a>
      ${item.kind === "Work session" ? taskStatusBadge(item.status) : ""}
      <h3><a href="${esc(item.href)}">${esc(item.title)}</a></h3>
    </div>
    ${item.sub ? `<p>${esc(item.sub)}</p>` : ""}
  </article>`;
}

function renderSearchPage(gl, { now = gl.now || Date.now() } = {}) {
  const index = buildSearchIndex(gl);
  const kinds = ["Work session", "Handoff note", "Decision", "Open topic", "Dead end", "File", "Active edit"];
  const projectOptions = (gl.projects || []).map((p) => ({ key: p.key, name: p.name || nameFor(gl, p.key) })).sort((a, b) => a.name.localeCompare(b.name));
  const initialPrompt = index.length
    ? '<div class="empty-state"><p>Start typing to search work sessions, handoff notes, decisions, and open topics.</p><p class="small muted">Try a project name, file, or topic — or choose a filter.</p></div>'
    : '<p class="empty-state">Nothing to search yet. Save a handoff note or work session first.</p>';
  const body = `
<form class="toolbar hub-toolbar" id="searchToolbar" action="search.html" method="get">
  <div class="field grow"><label for="searchQ">Search all projects</label><input type="search" id="searchQ" name="q" placeholder="Try: invoice, login error, phinx..." autocomplete="off"></div>
  <div class="field"><label for="searchKind">Type</label><select id="searchKind" name="kind"><option value="">All results</option>${kinds.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("")}</select></div>
  <div class="field"><label for="searchProject">Project</label><select id="searchProject" name="project"><option value="">All projects</option>${projectOptions.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join("")}</select></div>
  <button type="submit" class="btn primary">Search</button>
  <button type="button" class="btn" id="searchClear" disabled>Clear filters</button>
  <span class="result-count" id="searchCount">${index.length} item(s) available</span>
</form>
<div class="recent-searches" id="recentSearches" aria-label="Recent searches"></div>
<div class="filter-chips" id="searchChips" aria-label="Active filters"></div>
<div class="filter-chips" id="searchFacets" aria-label="Type facets"></div>
<p class="small muted">Search covers work sessions, handoff notes, decisions, open topics, dead ends, files and active edits. Operators: <span class="mono">project:</span>, <span class="mono">type:</span>, <span class="mono">branch:</span>, <span class="mono">is:dead-end</span>, <span class="mono">is:stale</span>. Use ↑ ↓ to move through results and Enter to open one; click a card to preview.</p>
<div id="searchResults">${initialPrompt}</div>
<div class="load-more"><button type="button" class="btn" id="searchMore" hidden>Load more</button></div>
<script id="search-index" type="application/json">${safeJson(index)}</script>`;

  const script = `
(function () {
  const items = JSON.parse(document.getElementById("search-index").textContent || "[]");
  const qInput = document.getElementById("searchQ");
  const kindSel = document.getElementById("searchKind");
  const projectSel = document.getElementById("searchProject");
  const clearBtn = document.getElementById("searchClear");
  const results = document.getElementById("searchResults");
  const count = document.getElementById("searchCount");
  const chips = document.getElementById("searchChips");
  const facetsEl = document.getElementById("searchFacets");
  const recentEl = document.getElementById("recentSearches");
  const more = document.getElementById("searchMore");
  const PAGE = 50;
  let matches = items;
  let visibleItems = [];
  let shown = PAGE;
  let activeIndex = -1;
  let activeTerms = [];
  function kindFromOperator(value) {
    const v = norm(value);
    if (!v) return "";
    if (v.startsWith("work") || v.startsWith("session")) return "Work session";
    if (v.startsWith("note") || v.startsWith("handoff")) return "Handoff note";
    if (v.startsWith("decision")) return "Decision";
    if (v.startsWith("topic") || v.startsWith("thread")) return "Open topic";
    if (v.includes("dead")) return "Dead end";
    if (v === "file" || v.startsWith("arquivo")) return "File";
    if (v.includes("claim") || v.includes("edit")) return "Active edit";
    const direct = ["Work session", "Handoff note", "Decision", "Open topic", "Dead end", "File", "Active edit"].find((k) => norm(k) === v);
    return direct || "";
  }
  function parseQuery(raw) {
    const ops = { project: "", type: "", branch: "", flags: [] };
    const terms = [];
    for (const token of String(raw || "").split(/\\s+/).filter(Boolean)) {
      const m = token.match(/^([a-zA-Z]+):(.+)$/);
      if (m) {
        const key = norm(m[1]);
        const value = m[2];
        if (key === "project") { ops.project = value; continue; }
        if (key === "type") { ops.type = value; continue; }
        if (key === "branch") { ops.branch = value; continue; }
        if (key === "is") {
          const flag = norm(value).replace(/^deadend$/, "dead-end").replace(/^dead_end$/, "dead-end");
          if (flag === "dead-end" || flag === "stale") ops.flags.push(flag);
          continue;
        }
      }
      terms.push(token);
    }
    return { ops, terms };
  }
  function renderFacets(baseMatches, selectedKind) {
    if (!facetsEl) return;
    const counts = new Map();
    for (const item of baseMatches) counts.set(item.kind, (counts.get(item.kind) || 0) + 1);
    const list = ["Work session", "Handoff note", "Decision", "Open topic", "Dead end", "File", "Active edit"].filter((k) => counts.get(k));
    facetsEl.innerHTML = list.map((k) => '<button type="button" class="filter-chip' + (selectedKind === k ? " active" : "") + '" data-facet-kind="' + escHtml(k) + '">' + escHtml(k) + ' · ' + counts.get(k) + '</button>').join("");
  }
  function escRegex(s) { return s.replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&"); }
  function highlight(text, tokens) {
    const safe = escHtml(text || "");
    const uniq = Array.from(new Set(tokens.map((t) => t.trim()).filter((t) => t.length > 1))).sort((a, b) => b.length - a.length);
    if (!uniq.length) return safe;
    try {
      const re = new RegExp("(" + uniq.map(escRegex).join("|") + ")", "gi");
      return safe.replace(re, "<mark>$1</mark>");
    } catch (e) { return safe; }
  }
  function recentSearches() { try { return JSON.parse(localStorage.getItem("hubRecentSearches") || "[]"); } catch (e) { return []; } }
  function rememberSearch(q) {
    const value = q.trim();
    if (!value) return;
    const list = [value].concat(recentSearches().filter((x) => x !== value)).slice(0, 6);
    try { localStorage.setItem("hubRecentSearches", JSON.stringify(list)); } catch (e) {}
    renderRecent();
  }
  function renderRecent() {
    if (!recentEl) return;
    recentEl.innerHTML = "";
    const list = recentSearches();
    if (!list.length) return;
    const label = document.createElement("span");
    label.className = "small muted";
    label.textContent = "Recent searches:";
    recentEl.appendChild(label);
    for (const r of list) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = r;
      b.addEventListener("click", () => { qInput.value = r; run(true); qInput.focus(); });
      recentEl.appendChild(b);
    }
  }
  function kindClass(kind) {
    if (kind === "Work session") return "kind-retro";
    if (kind === "Handoff note") return "kind-manual";
    if (kind === "Decision") return "accent";
    if (kind === "Dead end") return "cat-sem-retomada";
    if (kind === "File") return "type-file";
    if (kind === "Active edit") return "cat-aguardando";
    return "neutral";
  }
  function render() {
    const slice = matches.slice(0, shown);
    visibleItems = slice;
    if (!slice.length) {
      results.innerHTML = '<div class="empty-state"><p>Nothing matched those filters. Try a simpler word or clear the filters.</p><div class="suggestion-chips"><button type="button" data-suggest="clear">Clear filters</button><button type="button" data-suggest="all">Search all projects</button></div></div>';
      activeIndex = -1;
      count.textContent = "0 result(s) of " + items.length;
      more.hidden = true;
      return;
    }
    activeIndex = Math.min(activeIndex, slice.length - 1);
    results.innerHTML = slice.map((item, idx) => {
      const iso = new Date(item.date || 0).toISOString();
      return '<article class="result-item" data-index="' + idx + '" data-href="' + escHtml(item.href) + '">' +
        '<div class="meta">' +
        '<span class="when small muted"><time datetime="' + escHtml(iso) + '" title="' + escHtml(fmtDate(item.date)) + '">' + escHtml(timeAgo(item.date)) + '</time></span>' +
        '<span class="badge ' + kindClass(item.kind) + '">' + escHtml(item.kind) + '</span>' +
        '<a class="badge" href="project.html?key=' + encodeURIComponent(item.project) + '">' + escHtml(item.projectName || item.project) + '</a>' +
        '<h3><a href="' + escHtml(item.href) + '">' + highlight(item.title, activeTerms) + '</a></h3></div>' +
        (item.sub ? '<p>' + highlight(item.sub, activeTerms) + '</p>' : '') + '</article>';
    }).join("");
    if (activeIndex >= 0) {
      const active = results.querySelector('.result-item[data-index="' + activeIndex + '"]');
      if (active) active.classList.add("active");
    }
    count.textContent = matches.length + " result(s) of " + items.length + (matches.length > shown ? " (showing " + shown + ")" : "");
    more.hidden = matches.length <= shown;
  }
  function removeOp(prefix, value) {
    const tokens = qInput.value.trim().split(/\\s+/).filter(Boolean);
    qInput.value = tokens.filter((t) => t.toLowerCase() !== (prefix + ":" + value).toLowerCase()).join(" ");
    run(true);
  }
  function run(updateUrl) {
    const q = qInput.value.trim();
    const selectedKind = kindSel.value;
    const selectedProject = projectSel.value;
    if (updateUrl) { setParam("q", q); setParam("kind", selectedKind); setParam("project", selectedProject); }
    if (clearBtn) clearBtn.disabled = !(q || selectedKind || selectedProject);
    if (!q && !selectedKind && !selectedProject) {
      matches = [];
      visibleItems = [];
      shown = PAGE;
      activeIndex = -1;
      activeTerms = [];
      results.innerHTML = items.length
        ? '<div class="empty-state"><p>Start typing to search work sessions, handoff notes, decisions, and open topics.</p><p class="small muted">Try a project name, file, or topic — or choose a filter.</p></div>'
        : '<p class="empty-state">Nothing to search yet. Save a handoff note or work session first.</p>';
      count.textContent = items.length + " item(s) available";
      more.hidden = true;
      if (facetsEl) facetsEl.innerHTML = "";
      renderFilterChips(chips, []);
      return;
    }
    const parsed = parseQuery(q);
    const ops = parsed.ops;
    activeTerms = parsed.terms.map((t) => norm(t));
    const kind = selectedKind || kindFromOperator(ops.type);
    const project = selectedProject || ops.project;
    if (ops.project && projectSel.value !== project && !selectedProject) {
      const opt = Array.from(projectSel.options).find((o) => o.value === project || norm(o.text) === norm(project));
      if (opt) projectSel.value = opt.value;
    }
    const branch = norm(ops.branch || "");
    const flags = ops.flags || [];
    const base = items.filter((item) => {
      if (project && item.project !== project && norm(item.projectName || "") !== norm(project)) return false;
      if (branch && !norm(item.branch || "").includes(branch)) return false;
      for (const flag of flags) if (!(item.flags || []).includes(flag)) return false;
      for (const t of activeTerms) if (!(item.hay || "").includes(t) && !norm(item.title).includes(t)) return false;
      return true;
    });
    matches = kind ? base.filter((item) => item.kind === kind) : base.slice();
    if (activeTerms.length) {
      matches.sort((a, b) => {
        const at = norm(a.title).includes(activeTerms[0]) ? 1 : 0;
        const bt = norm(b.title).includes(activeTerms[0]) ? 1 : 0;
        return bt - at || b.date - a.date;
      });
    }
    shown = PAGE;
    activeIndex = -1;
    render();
    renderFacets(base, kind);
    const chipList = [];
    if (q) chipList.push({ label: "Search", value: q, text: q, clear: () => { qInput.value = ""; run(true); } });
    if (ops.project) chipList.push({ label: "Project", value: ops.project, text: ops.project, clear: () => removeOp("project", ops.project) });
    if (ops.type) chipList.push({ label: "Type", value: ops.type, text: ops.type, clear: () => removeOp("type", ops.type) });
    if (ops.branch) chipList.push({ label: "Branch", value: ops.branch, text: ops.branch, clear: () => removeOp("branch", ops.branch) });
    for (const flag of flags) chipList.push({ label: "Flag", value: flag, text: "is:" + flag, clear: () => removeOp("is", flag) });
    if (selectedKind) chipList.push({ label: "Type", value: selectedKind, text: selectedKind, clear: () => { kindSel.value = ""; run(true); } });
    if (selectedProject) chipList.push({ label: "Project", value: selectedProject, text: projectSel.options[projectSel.selectedIndex].text, clear: () => { projectSel.value = ""; run(true); } });
    renderFilterChips(chips, chipList);
  }
  qInput.value = qs("q");
  kindSel.value = qs("kind");
  projectSel.value = qs("project");
  renderRecent();
  qInput.addEventListener("input", debounce(() => run(true), 120));
  kindSel.addEventListener("change", () => run(true));
  projectSel.addEventListener("change", () => run(true));
  document.getElementById("searchClear").addEventListener("click", () => { qInput.value = ""; kindSel.value = ""; projectSel.value = ""; run(true); });
  more.addEventListener("click", () => { shown += PAGE; render(); });
  document.getElementById("searchToolbar").addEventListener("submit", (ev) => { ev.preventDefault(); rememberSearch(qInput.value); run(true); });
  qInput.addEventListener("keydown", (ev) => {
    const nodes = Array.from(results.querySelectorAll(".result-item"));
    if (!nodes.length) return;
    if (ev.key === "ArrowDown") { ev.preventDefault(); activeIndex = Math.min(nodes.length - 1, activeIndex + 1); markActive(nodes); }
    else if (ev.key === "ArrowUp") { ev.preventDefault(); activeIndex = Math.max(0, activeIndex - 1); markActive(nodes); }
    else if (ev.key === "Enter") {
      ev.preventDefault();
      rememberSearch(qInput.value);
      if (activeIndex >= 0 && nodes[activeIndex]) { const a = nodes[activeIndex].querySelector("h3 a"); if (a) location.href = a.getAttribute("href"); }
      else run(true);
    }
  });
  function markActive(nodes) {
    nodes.forEach((n, i) => n.classList.toggle("active", i === activeIndex));
    const active = nodes[activeIndex];
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  }
  if (facetsEl) facetsEl.addEventListener("click", (ev) => {
    const btn = ev.target.closest ? ev.target.closest("[data-facet-kind]") : null;
    if (!btn) return;
    const k = btn.dataset.facetKind || "";
    kindSel.value = kindSel.value === k ? "" : k;
    run(true);
  });
  results.addEventListener("click", (ev) => {
    const suggest = ev.target.closest ? ev.target.closest("[data-suggest]") : null;
    if (suggest) {
      if (suggest.dataset.suggest === "clear") { qInput.value = ""; kindSel.value = ""; projectSel.value = ""; run(true); }
      else { projectSel.value = ""; run(true); }
      return;
    }
    const link = ev.target.closest ? ev.target.closest("h3 a") : null;
    if (link) { rememberSearch(qInput.value); return; }
    const card = ev.target.closest ? ev.target.closest(".result-item") : null;
    if (card && !ev.target.closest("a,button")) {
      const item = visibleItems[Number(card.dataset.index)];
      if (item && typeof openPeek === "function") {
        openPeek({
          title: item.title,
          subtitle: item.kind + " · " + (item.projectName || item.project),
          meta: item.date ? fmtDate(item.date) : "",
          bodyHtml: '<div class="peek-section"><h4>Preview</h4><p>' + escHtml(item.sub || "") + '</p></div><div class="action-row" style="margin-top:12px"><a class="btn primary" href="' + escHtml(item.href) + '">Open</a><a class="btn" href="project.html?key=' + encodeURIComponent(item.project) + '">Open project</a></div>',
        });
      }
    }
  });
  run(false);
})();`;

  return hubPage({ page: "search.html", title: "Search", subtitle: "Find work sessions, handoff notes, decisions, and open topics across every project", body, script, now, gl });
}

export { renderSearchPage };
