// Light-theme threads board HTML for threads.mjs.

import { escapeHtml, formatLocal, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";
import { noteLink, recordById } from "./ledger.mjs";
import { noteTitleFor } from "./extract.mjs";
import { normalizeText } from "./insights.mjs";

function ageDays(ms) {
  return Math.max(0, Math.floor((Date.now() - ms) / 86400000));
}

export function renderThreadsHtml(threads, ctx) {
  const ledger = ctx.ledger;
  const rows = [];
  const agentSet = new Set();
  const worktreeSet = new Set();
  for (const t of threads) {
    const record = recordById(ledger, t.sessionId);
    const title = record ? noteTitleFor(record) : t.sessionId;
    const note = record ? noteLink(record) : "";
    if (t.agent) agentSet.add(t.agent);
    if (t.worktree) worktreeSet.add(t.worktree);
    const related = t.related || [];
    const relatedHtml = related.length
      ? `<ul>${related
          .slice(0, 4)
          .map((r) => {
            const rec = recordById(ledger, r.sessionId);
            return `<li><a href="../${escapeHtml(rec ? noteLink(rec) : "")}">${escapeHtml(r.title)}</a> <span class="muted">· confiança ${r.confidence} · ${escapeHtml(r.evidence.join("; "))}</span></li>`;
          })
          .join("")}</ul>`
      : '<p class="small muted">Sem sessão posterior relacionada por inferência.</p>';
    const filesHtml = (t.files || []).length
      ? `<div class="chips">${t.files.slice(0, 5).map((f) => `<span class="chip mono" title="${escapeHtml(f)}">${escapeHtml(f.split("/").slice(-2).join("/"))}</span>`).join("")}</div>`
      : "";
    const search = normalizeText(
      [t.text, title, t.sessionId, t.agent || "", t.worktree || "", ...(t.themes || []), ...(t.files || []), ...related.map((r) => r.title)].join(" ")
    );
    rows.push(
      `<article class="thread-card" data-thread data-search="${escapeHtml(search)}" data-agent="${escapeHtml(t.agent || "")}" data-worktree="${escapeHtml(t.worktree || "")}" data-related="${related.length ? "1" : "0"}">` +
        `<div class="meta-row"><span class="badge mono">${escapeHtml(t.id)}</span>` +
        `<span class="badge agent">${escapeHtml(t.agent || "agent ?")}</span>` +
        (t.worktree && t.worktree !== "main" ? `<span class="badge">${escapeHtml(t.worktree)}</span>` : "") +
        `<span class="badge ${related.length ? "accent" : "neutral"}">${related.length ? "com possível continuidade" : "sem retomada detectada"}</span>` +
        `<span class="muted small">${escapeHtml(formatLocal(t.createdAt))} · ${ageDays(t.createdAt)} dia(s)</span></div>` +
        `<p class="thread-text">${escapeHtml(oneLine(t.text, 420))}</p>` +
        `<p class="small muted" style="margin:0 0 4px">Origem: <a href="../${escapeHtml(note)}">${escapeHtml(title)}</a> · <span class="mono">${escapeHtml(t.sessionId)}</span></p>` +
        filesHtml +
        `<details class="fold"><summary>Possível continuidade (${related.length}) e retomada</summary>` +
        relatedHtml +
        `<p class="small" style="margin-top:8px"><code>node threads.mjs --resume ${escapeHtml(t.id)}</code></p>` +
        `</details>` +
        `</article>`
    );
  }
  const options = (set, label) => `<option value="">${label}</option>` + [...set].sort().map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("");
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${threads.length}</div><div class="l">fios extraídos</div><div class="small muted">pendências nos handoffs</div></div>
  <div class="card metric"><div class="n">${threads.filter((t) => (t.related || []).length).length}</div><div class="l">com possível continuidade</div><div class="small muted">relações inferidas, não fatos</div></div>
  <div class="card metric"><div class="n">${threads.filter((t) => !(t.related || []).length).length}</div><div class="l">sem retomada detectada</div></div>
  <div class="card metric"><div class="n" id="shownCount">—</div><div class="l">fios exibidos</div><div class="small muted">de ${threads.length}</div></div>
</div>
<div class="toolbar" role="search">
  <div class="field grow"><label for="q">Buscar fio</label><input id="q" type="search" placeholder="Texto da pendência, sessão, arquivo, tema..." autocomplete="off"></div>
  <div class="field"><label for="rel">Continuidade</label><select id="rel"><option value="">Todos</option><option value="1">Com possível continuidade</option><option value="0">Sem retomada</option></select></div>
  <div class="field"><label for="agent">Agente</label><select id="agent">${options(agentSet, "Todos")}</select></div>
  <div class="field"><label for="worktree">Worktree</label><select id="worktree">${options(worktreeSet, "Todos")}</select></div>
  <label class="check"><input type="checkbox" id="openDetails"> Abrir detalhes</label>
  <span class="result-count" id="count"></span>
</div>
<p class="small muted" style="margin:-6px 0 14px">Fios mais antigos primeiro. “Possível continuidade” é inferência por arquivos/termos em comum; confirme a sessão antes de confiar.</p>
<div id="threadList">${rows.join("\n") || '<div class="card empty-state">Nenhuma pendência encontrada no ledger.</div>'}</div>
<div class="load-more"><button class="btn" id="loadMore" type="button">Carregar mais fios</button></div>`;
  const script = `
(() => {
  const q = document.getElementById('q'), rel = document.getElementById('rel'), agent = document.getElementById('agent'), worktree = document.getElementById('worktree'), openDetails = document.getElementById('openDetails');
  const cards = [...document.querySelectorAll('[data-thread]')];
  const count = document.getElementById('count'), shown = document.getElementById('shownCount'), loadMore = document.getElementById('loadMore');
  let limit = 24;
  function match(card) {
    const term = (q.value || '').trim().toLowerCase();
    if (term && !card.dataset.search.includes(term)) return false;
    if (rel.value && card.dataset.related !== rel.value) return false;
    if (agent.value && card.dataset.agent !== agent.value) return false;
    if (worktree.value && card.dataset.worktree !== worktree.value) return false;
    return true;
  }
  function apply(reset) {
    if (reset) limit = 24;
    let matched = 0, visible = 0;
    for (const card of cards) {
      const ok = match(card);
      if (ok) matched++;
      const show = ok && matched <= limit;
      card.hidden = !show;
      if (show) visible++;
      if (!ok || !show) { /* keep details untouched */ }
    }
    for (const card of cards) {
      const det = card.querySelector('details.fold');
      if (det) det.open = openDetails.checked;
    }
    count.textContent = matched + ' de ' + cards.length + ' fio(s) correspondem';
    shown.textContent = visible;
    loadMore.hidden = matched <= limit;
    loadMore.textContent = 'Carregar mais fios (' + Math.max(0, matched - limit) + ' restantes)';
  }
  let debounce = null;
  q.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(() => apply(true), 120); });
  for (const el of [rel, agent, worktree]) el.addEventListener('change', () => apply(true));
  openDetails.addEventListener('change', () => apply(false));
  loadMore.addEventListener('click', () => { limit += 24; apply(false); });
  apply(true);
})();`;
  return htmlPage({
    title: "Fios abertos — pendências e retomadas",
    subtitle: "Pendências extraídas dos handoffs e possíveis continuações",
    project: ctx.key,
    active: "threads.html",
    body,
    script,
  });
}
