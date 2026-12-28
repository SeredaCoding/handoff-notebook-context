// Light-theme threads board HTML with canonical grouping, situation tabs and actionable cards.

import { escapeHtml, formatLocal, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";
import { noteLink, recordById } from "./ledger.mjs";
import { noteTitleFor } from "./extract.mjs";
import { normalizeText } from "./insights.mjs";

const CATEGORY_LABEL = { retomar: "Pronto para retomar", parado: "Parado há muito tempo", "sem-retomada": "Sem retomada" };
const CATEGORY_CLASS = { retomar: "accent", parado: "status-progress", "sem-retomada": "neutral" };

function ageDays(ms) {
  return Math.max(0, Math.floor((Date.now() - ms) / 86400000));
}

export function renderThreadsHtml(threads, ctx, ledger) {
  const rows = [];
  const agentSet = new Set();
  const worktreeSet = new Set();
  let groupedPending = 0;
  for (const t of threads) {
    groupedPending += t.memberIds.length;
    if (t.agent) agentSet.add(t.agent);
    if (t.worktree) worktreeSet.add(t.worktree);
    const related = t.related || [];
    const confidenceBadge = related.length
      ? `<span class="badge ${t.topConfidence >= 0.55 ? "accent" : "neutral"}" title="${escapeHtml(t.inferenceReason)}">possível retomada · confiança ${escapeHtml(t.confidenceLabel)}</span>`
      : '<span class="badge neutral">sem retomada detectada</span>';
    const relatedHtml = related.length
      ? `<ul>${related
          .slice(0, 4)
          .map((r) => {
            const rec = recordById(ledger, r.sessionId);
            return `<li><a href="../${escapeHtml(rec ? noteLink(rec) : "")}">${escapeHtml(r.title)}</a> <span class="muted">· confiança ${r.confidence} (${escapeHtml(r.evidence.join("; "))})</span></li>`;
          })
          .join("")}</ul>`
      : '<p class="small muted">Nenhuma sessão posterior relacionada por arquivos/termos em comum.</p>';
    const sources = t.sourceIds.map((id) => recordById(ledger, id)).filter(Boolean);
    const sourcesHtml = sources
      .slice(0, 6)
      .map((r) => `<li><a href="../${escapeHtml(noteLink(r))}">${escapeHtml(noteTitleFor(r))}</a> <span class="muted small">${escapeHtml(formatLocal(r.created))} · ${escapeHtml(r.agent || "?")} · <span class="mono">${escapeHtml(r.id)}</span></span></li>`)
      .join("");
    const filesHtml = (t.files || []).length
      ? `<div class="chips">${t.files.slice(0, 5).map((f) => `<span class="chip mono" title="${escapeHtml(f)}">${escapeHtml(f.split("/").slice(-2).join("/"))}</span>`).join("")}</div>`
      : "";
    const search = normalizeText([
      t.text, t.sourceTitle, t.id, t.agent || "", t.worktree || "", ...(t.themes || []), ...(t.files || []),
      ...sources.map((r) => noteTitleFor(r)), ...related.map((r) => r.title),
    ].join(" "));
    const copyText = `Retomar fio ${t.id}: ${t.text}\nOrigem: ${t.sourceTitle} (${t.sourceIds.join(", ")})\n${t.inferenceReason}`;
    rows.push(
      `<article class="thread-card" id="${escapeHtml(t.id)}" data-thread data-category="${escapeHtml(t.category)}" data-search="${escapeHtml(search)}" data-agent="${escapeHtml(t.agent || "")}" data-worktree="${escapeHtml(t.worktree || "")}" data-related="${related.length ? "1" : "0"}" data-copy="${escapeHtml(copyText)}">` +
        `<div class="meta-row"><span class="badge mono">${escapeHtml(t.id)}</span>` +
        `<span class="badge ${CATEGORY_CLASS[t.category] || "neutral"}">${escapeHtml(CATEGORY_LABEL[t.category] || t.category)}</span>` +
        confidenceBadge +
        (t.memberIds.length > 1 ? `<span class="badge accent" title="Pendências semelhantes agrupadas neste fio">aparece em ${t.memberIds.length} pendência(s)</span>` : "") +
        `<span class="badge agent">${escapeHtml(t.agent || "agent ?")}</span>` +
        (t.worktree && t.worktree !== "main" ? `<span class="badge">${escapeHtml(t.worktree)}</span>` : "") +
        `<span class="muted small">${escapeHtml(formatLocal(t.createdAt))} · ${ageDays(t.createdAt)} dia(s)${t.sourceCount > 1 ? ` · ${t.sourceCount} sessões` : ""}</span></div>` +
        `<p class="thread-text">${escapeHtml(oneLine(t.text, 520))}</p>` +
        `<p class="small muted" style="margin:0 0 4px">Origem: <a href="../${escapeHtml(t.sourceNote || "")}">${escapeHtml(t.sourceTitle)}</a> · <span class="mono">${escapeHtml(t.sourceIds[0] || t.id)}</span></p>` +
        `<p class="small muted" style="margin:0 0 4px"><strong>Por que este fio existe:</strong> ${escapeHtml(t.inferenceReason)}</p>` +
        filesHtml +
        `<details class="fold"><summary>Por que este fio existe, possível retomada e briefing</summary>` +
        `<div class="small"><strong>Pendências agrupadas:</strong> ${t.memberIds.length} (${t.sourceIds.length} sessão(ões) de origem)</div>` +
        `<div class="small" style="margin-top:6px"><strong>Possível continuidade (inferida):</strong></div>${relatedHtml}` +
        `<div class="small" style="margin-top:6px"><strong>Sessões de origem</strong><ul>${sourcesHtml}</ul></div>` +
        `<p class="small" style="margin-top:8px"><code>node threads.mjs --resume ${escapeHtml(t.id)}</code></p>` +
        `</details>` +
        `<div class="chips" style="margin-top:8px;align-items:center"><button class="btn sm" type="button" data-copy-brief>Copiar briefing</button><a class="btn sm" href="../${escapeHtml(t.sourceNote || "")}">Abrir sessão de origem</a>${related.length ? `<a class="btn sm" href="../${escapeHtml((() => { const r = recordById(ledger, related[0].sessionId); return r ? noteLink(r) : ""; })())}">Ver possível retomada</a>` : ""}</div>` +
        `</article>`
    );
  }
  const options = (set, label) => `<option value="">${label}</option>` + [...set].sort().map((x) => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join("");
  const countCategory = (c) => threads.filter((t) => t.category === c).length;
  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${threads.length}</div><div class="l">fios canônicos</div><div class="small muted">${groupedPending} pendência(s) agrupada(s)</div></div>
  <div class="card metric"><div class="n">${countCategory("retomar")}</div><div class="l">prontos para retomar</div><div class="small muted">com possível continuidade</div></div>
  <div class="card metric"><div class="n">${countCategory("parado")}</div><div class="l">parados</div><div class="small muted">sem retomada forte</div></div>
  <div class="card metric"><div class="n">${countCategory("sem-retomada")}</div><div class="l">sem retomada</div><div class="small muted">nenhuma sessão posterior relacionada</div></div>
</div>
<div class="tabs" role="tablist" aria-label="Situação do fio">
  <button type="button" class="tab active" data-cat="" role="tab">Todos (${threads.length})</button>
  <button type="button" class="tab" data-cat="retomar" role="tab">Prontos para retomar (${countCategory("retomar")})</button>
  <button type="button" class="tab" data-cat="parado" role="tab">Parados há muito tempo (${countCategory("parado")})</button>
  <button type="button" class="tab" data-cat="sem-retomada" role="tab">Sem retomada (${countCategory("sem-retomada")})</button>
</div>
<div class="toolbar" role="search">
  <div class="field grow"><label for="q">Buscar fio</label><input id="q" type="search" placeholder="Pendência, sessão, arquivo, tema..." autocomplete="off"></div>
  <div class="field"><label for="agent">Agente</label><select id="agent">${options(agentSet, "Todos")}</select></div>
  <div class="field"><label for="worktree">Worktree</label><select id="worktree">${options(worktreeSet, "Todos")}</select></div>
  <label class="check"><input type="checkbox" id="openDetails"> Abrir detalhes</label>
  <span class="result-count" id="count"></span>
</div>
<p class="small muted" style="margin:-6px 0 14px">Fios mais antigos primeiro. Grupos por situação: <strong>pronto para retomar</strong> = possível continuidade com confiança ≥ 0,55; <strong>parado</strong> = relação fraca/antiga; <strong>sem retomada</strong> = nada relacionado. Inferências são pistas, não fatos.</p>
<div id="threadList">${rows.join("\n") || '<div class="card empty-state">Nenhuma pendência encontrada no ledger.</div>'}</div>
<div class="load-more"><button class="btn" id="loadMore" type="button">Carregar mais fios</button></div>`;
  const script = `
(() => {
  const q = document.getElementById('q'), agent = document.getElementById('agent'), worktree = document.getElementById('worktree'), openDetails = document.getElementById('openDetails');
  const cards = [...document.querySelectorAll('[data-thread]')];
  const tabs = [...document.querySelectorAll('.tab')];
  const count = document.getElementById('count'), loadMore = document.getElementById('loadMore');
  let limit = 24, category = '';
  const params = new URLSearchParams(location.search);
  if (params.get('cat')) { category = params.get('cat'); tabs.forEach((t) => t.classList.toggle('active', t.dataset.cat === category)); }
  function match(card) {
    const term = (q.value || '').trim().toLowerCase();
    if (category && card.dataset.category !== category) return false;
    if (term && !card.dataset.search.includes(term)) return false;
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
      const det = card.querySelector('details.fold');
      if (det) det.open = openDetails.checked;
    }
    count.textContent = matched + ' de ' + cards.length + ' fio(s) correspondem';
    loadMore.hidden = matched <= limit;
    loadMore.textContent = 'Carregar mais fios (' + Math.max(0, matched - limit) + ' restantes)';
  }
  let debounce = null;
  q.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(() => apply(true), 120); });
  for (const el of [agent, worktree]) el.addEventListener('change', () => apply(true));
  openDetails.addEventListener('change', () => apply(false));
  loadMore.addEventListener('click', () => { limit += 24; apply(false); });
  tabs.forEach((tab) => tab.addEventListener('click', () => { category = tab.dataset.cat; tabs.forEach((t) => t.classList.toggle('active', t === tab)); apply(true); }));
  document.querySelectorAll('[data-copy-brief]').forEach((btn) => btn.addEventListener('click', async () => {
    const text = btn.closest('[data-thread]').dataset.copy || '';
    try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch {} ta.remove(); }
    const old = btn.textContent; btn.textContent = 'Copiado ✓'; setTimeout(() => { btn.textContent = old; }, 1600);
  }));
  // Deep-link: threads.html#cth_... or legacy #th_...
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (hash) {
    const target = cards.find((c) => c.id === hash);
    if (target) {
      category = ''; tabs.forEach((t) => t.classList.toggle('active', t.dataset.cat === ''));
      q.value = ''; agent.value = ''; worktree.value = '';
      const idx = cards.indexOf(target);
      limit = Math.max(24, idx + 1);
      apply(false);
      target.style.outline = '2px solid var(--accent)';
      target.style.outlineOffset = '3px';
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const det = target.querySelector('details.fold'); if (det) det.open = true;
    }
  } else apply(true);
})();`;
  return htmlPage({
    title: "Fios abertos — pendências e retomadas",
    subtitle: "Pendências dos handoffs agrupadas em fios canônicos, com situação e retomada",
    project: ctx.key,
    active: "threads.html",
    body,
    script,
  });
}
