// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Cores do grafo e legenda na paleta azul/violeta do tema workbench (v0.3.0) | Antes: teal #0f766e e azuis antigos | Depois: paleta do tema e texto ink atualizado
// Interactive light-theme constellation graph HTML for graph.mjs.

import { escapeHtml, oneLine } from "./common.mjs";
import { htmlPage } from "./html.mjs";

export function renderGraphHtml(graph, ctx) {
  const data = JSON.stringify(graph).replace(/</g, "\\u003c");
  const sessionCount = graph.nodes.filter((n) => n.type === "session").length;
  const rootCount = graph.nodes.filter((n) => n.type === "session" && n.kind === "root").length;
  const subCount = sessionCount - rootCount;
  const fileNodes = graph.nodes.filter((n) => n.type === "file").length;
  const skillCount = graph.nodes.filter((n) => n.type === "skill").length;
  const agents = [...new Set(graph.nodes.filter((n) => n.type === "session" && n.agent).map((n) => n.agent))].sort();

  const body = `
<div class="grid cards">
  <div class="card metric"><div class="n">${sessionCount}</div><div class="l">sessões</div><div class="small muted">${rootCount} raízes · ${subCount} subagentes</div></div>
  <div class="card metric"><div class="n">${fileNodes}${graph.truncatedFiles ? `<span class="small muted"> / ${graph.totalFiles}</span>` : ""}</div><div class="l">arquivos e specs</div><div class="small muted">${graph.truncatedFiles ? "top arquivos mais tocados" : "todos os arquivos tocados"}</div></div>
  <div class="card metric"><div class="n">${graph.edges.length}</div><div class="l">conexões totais</div><div class="small muted">${skillCount} skill(s) no grafo</div></div>
  <div class="card metric"><div class="n" id="statNodes">—</div><div class="l">nós visíveis agora</div><div class="small muted"><span id="statEdges">—</span> conexões visíveis</div></div>
</div>
<div class="tabs" id="graphModes" role="tablist" aria-label="Modos do grafo">
  <button type="button" class="tab active" data-mode="panorama" role="tab">Panorama</button>
  <button type="button" class="tab" data-mode="arquivo" role="tab">Explorar arquivo</button>
  <button type="button" class="tab" data-mode="raizes" role="tab">Só raízes</button>
  <button type="button" class="tab" data-mode="agente" role="tab">Agrupar por agente</button>
</div>
<div class="toolbar" role="search">
  <div class="field grow">
    <label for="q">Buscar nó</label>
    <input id="q" type="search" placeholder="Sessão, arquivo, tema, agente..." autocomplete="off">
  </div>
  <div class="field">
    <label for="agent">Agente</label>
    <select id="agent"><option value="">Todos os agentes</option>${agents.map((a) => `<option>${escapeHtml(a)}</option>`).join("")}</select>
  </div>
  <label class="check"><input type="checkbox" data-filter="root" checked> Sessões raiz</label>
  <label class="check"><input type="checkbox" data-filter="subagent"> Subagentes</label>
  <label class="check"><input type="checkbox" data-filter="file" checked> Arquivos</label>
  <label class="check"><input type="checkbox" data-filter="spec" checked> Specs/docs</label>
  <label class="check"><input type="checkbox" data-filter="skill"> Skills</label>
  <span class="result-count" id="count"></span>
</div>
<div class="split">
  <div>
    <div class="graph-shell">
      <div class="graph-controls">
        <div class="zoom-group" aria-label="Zoom">
          <button class="btn sm" id="zoomOut" type="button" title="Diminuir zoom">−</button>
          <button class="btn sm" id="zoomIn" type="button" title="Aumentar zoom">+</button>
        </div>
        <button class="btn sm" id="fit" type="button">Enquadrar</button>
        <button class="btn sm" id="clear" type="button">Limpar filtros</button>
        <span class="spacer"></span>
        <span class="small muted">Arraste · roda do mouse = zoom · clique num nó = detalhes</span>
      </div>
      <canvas id="cv" height="660" aria-label="Grafo interativo de sessões e arquivos"></canvas>
    </div>
    <div class="card flat" style="margin-top:12px">
      <div class="chips" style="margin:0">
        <span class="badge"><span class="legend-dot" style="background:#1f4fd8"></span>sessão raiz</span>
        <span class="badge"><span class="legend-dot" style="background:#0ea5e9"></span>subagente</span>
        <span class="badge"><span class="legend-dot" style="background:#6a3fc7"></span>arquivo</span>
        <span class="badge"><span class="legend-dot" style="background:#9a5b06"></span>spec/doc</span>
        <span class="badge"><span class="legend-dot" style="background:#147a4b"></span>skill</span>
        <span class="badge neutral">linha tracejada = continuação inferida</span>
      </div>
      ${graph.truncatedFiles ? `<p class="small muted" style="margin:8px 0 0">Mostrando os ${fileNodes} arquivos/specs mais tocados de ${graph.totalFiles}. Use <code>--all-files</code> no script para incluir todos.</p>` : ""}
    </div>
  </div>
  <aside class="card side-panel" id="side"></aside>
</div>
<div id="tip" class="tooltip" hidden></div>`;

  const script = `
(() => {
  const G = ${data};
  const canvas = document.getElementById('cv');
  const ctx = canvas.getContext('2d');
  const tip = document.getElementById('tip');
  const side = document.getElementById('side');
  const qInput = document.getElementById('q');
  const agentSelect = document.getElementById('agent');
  const countEl = document.getElementById('count');
  const statNodes = document.getElementById('statNodes');
  const statEdges = document.getElementById('statEdges');
  const COLORS = { root:'#1f4fd8', subagent:'#0ea5e9', file:'#6a3fc7', spec:'#9a5b06', skill:'#147a4b' };
  const DEFAULTS = { root:true, subagent:false, file:true, spec:true, skill:false };
  const H = 660;
  const W = () => Math.max(320, canvas.clientWidth || 960);
  const allNodes = G.nodes.map((n) => ({ ...n, kind: n.kind || (n.type === 'session' ? 'root' : n.type === 'skill' ? 'skill' : 'file') }));
  const allById = new Map(allNodes.map((n) => [n.id, n]));
  const allEdges = G.edges.filter((e) => allById.has(e.source) && allById.has(e.target));
  const filters = { ...DEFAULTS };
  const state = { agent:'', q:'', selected:null, hover:null, view:{ x:0, y:0, k:1 }, groupBy:'area', mode:'panorama' };
  let nodes = [], edges = [], byId = new Map(), adj = new Map(), hubs = new Set();
  let clusterMeta = [];
  let drag = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function oneLine(s, max) {
    s = String(s == null ? '' : s).replace(/\\s+/g, ' ').trim();
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  function shortLabel(n) { return n.type === 'file' ? n.label.split('/').slice(-2).join('/') : n.label; }
  function clusterKey(n) {
    if (state.groupBy === 'agent' && n.type === 'session') return 'agente: ' + (n.agent || 'sem agente');
    if (state.groupBy === 'agent' && n.type !== 'session') return n.group || n.kind;
    return n.group || (n.type === 'skill' ? 'skills' : 'outros');
  }
  function allowedNode(n) {
    if (!filters[n.kind]) return false;
    if (n.type === 'session' && state.agent && n.agent !== state.agent) return false;
    return true;
  }
  function dpr() {
    const d = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W() * d);
    canvas.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function rebuild() {
    const allowed = new Set(allNodes.filter(allowedNode).map((n) => n.id));
    let visibleEdges = allEdges.filter((e) => allowed.has(e.source) && allowed.has(e.target));
    const degree = new Map();
    for (const e of visibleEdges) {
      degree.set(e.source, (degree.get(e.source) || 0) + 1);
      degree.set(e.target, (degree.get(e.target) || 0) + 1);
    }
    const visibleNodes = allNodes.filter((n) => allowed.has(n.id) && (n.type === 'session' || (degree.get(n.id) || 0) > 0));
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    visibleEdges = visibleEdges.filter((e) => visibleIds.has(e.source) && visibleIds.has(e.target));
    nodes = visibleNodes.map((n) => ({ ...n, x: 0, y: 0, vx: 0, vy: 0, r: n.type === 'session' ? (n.kind === 'root' ? 7.5 : 5.5) : n.type === 'file' ? 4 + Math.min(6, Math.sqrt(n.sessions || 1) * 1.3) : 6 }));
    byId = new Map(nodes.map((n) => [n.id, n]));
    adj = new Map(nodes.map((n) => [n.id, []]));
    const idx = new Map(nodes.map((n, i) => [n.id, i]));
    edges = visibleEdges
      .map((e) => ({ ...e, si: idx.get(e.source), ti: idx.get(e.target) }))
      .filter((e) => e.si != null && e.ti != null);
    for (const e of edges) {
      adj.get(e.source).push({ id: e.target, type: e.type, weight: e.weight });
      adj.get(e.target).push({ id: e.source, type: e.type, weight: e.weight });
    }
    hubs = new Set(nodes.slice().sort((a, b) => (adj.get(b.id).length - adj.get(a.id).length) || String(a.label).localeCompare(String(b.label))).slice(0, 10).map((n) => n.id));
    for (const n of nodes) n.cluster = clusterKey(n);
    if (state.selected && !byId.has(state.selected)) state.selected = null;
    if (state.hover && !byId.has(state.hover)) state.hover = null;
    layout();
    fit();
    updateStats();
    renderSide();
    draw();
  }
  function layout() {
    const cx = W() / 2, cy = H / 2;
    const n = nodes.length;
    const clusters = [...new Set(nodes.map((node) => node.cluster))].sort();
    const centers = new Map();
    clusters.forEach((key, i) => {
      const a = (i / Math.max(1, clusters.length)) * Math.PI * 2 - Math.PI / 2;
      const rad = clusters.length > 1 ? Math.min(W(), H) * 0.27 : 0;
      centers.set(key, { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
    });
    nodes.forEach((node, i) => {
      const c = centers.get(node.cluster) || { x: cx, y: cy };
      const a = i * 2.399963;
      const rad = 16 + Math.sqrt(i + 1) * 5.5;
      node.x = c.x + Math.cos(a) * rad;
      node.y = c.y + Math.sin(a) * rad;
      node.vx = 0; node.vy = 0;
    });
    const iterations = n > 300 ? 60 : n > 180 ? 90 : 140;
    for (let it = 0; it < iterations; it++) {
      const cool = 0.035 * (1 - (it / iterations) * 0.55);
      for (let i = 0; i < n; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < n; j++) {
          const b = nodes[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 122500) continue;
          if (d2 < 0.01) { dx = ((i + 1) % 7) * 0.3 - 1; dy = ((j + 1) % 5) * 0.3 - 0.6; }
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const f = 620 / Math.max(70, d * d);
          const fx = (dx / d) * f, fy = (dy / d) * f;
          a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
        }
        const gc = centers.get(a.cluster) || { x: cx, y: cy };
        a.vx += (gc.x - a.x) * 0.012; a.vy += (gc.y - a.y) * 0.012;
        a.vx += (cx - a.x) * 0.0012; a.vy += (cy - a.y) * 0.0012;
      }
      for (const e of edges) {
        const a = nodes[e.si], b = nodes[e.ti];
        if (!a || !b) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const ideal = e.type === 'touched' ? 42 : e.type === 'used' ? 70 : 78;
        const f = (d - ideal) * cool * 0.085;
        const fx = (dx / d) * f, fy = (dy / d) * f;
        a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
      }
      for (const node of nodes) {
        node.vx *= 0.84; node.vy *= 0.84;
        node.x += node.vx; node.y += node.vy;
      }
    }
    clusterMeta = [];
    for (const key of clusters) {
      const list = nodes.filter((node) => node.cluster === key);
      if (!list.length) continue;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const node of list) { minX = Math.min(minX, node.x); minY = Math.min(minY, node.y); maxX = Math.max(maxX, node.x); maxY = Math.max(maxY, node.y); }
      const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
      const rx = Math.max(44, (maxX - minX) / 2 + 24), ry = Math.max(36, (maxY - minY) / 2 + 24);
      clusterMeta.push({ key, label: key.replace(/^agente:\\s*/, ''), count: list.length, x: mx, y: my, rx, ry });
    }
  }
  function fit() {
    if (!nodes.length) { state.view = { x: 0, y: 0, k: 1 }; return; }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) { minX = Math.min(minX, n.x - n.r); minY = Math.min(minY, n.y - n.r); maxX = Math.max(maxX, n.x + n.r); maxY = Math.max(maxY, n.y + n.r); }
    const pad = 42;
    const bw = Math.max(40, maxX - minX), bh = Math.max(40, maxY - minY);
    const k = Math.max(0.18, Math.min(2.2, Math.min((W() - pad * 2) / bw, (H - pad * 2) / bh)));
    state.view.k = k;
    state.view.x = W() / 2 - ((minX + maxX) / 2) * k;
    state.view.y = H / 2 - ((minY + maxY) / 2) * k;
  }
  function updateStats() {
    statNodes.textContent = nodes.length;
    statEdges.textContent = edges.length;
    countEl.textContent = nodes.length + ' nó(s) · ' + edges.length + ' conexão(ões)';
  }
  function edgeColor(e, hot) {
    if (hot) return e.type === 'maybe_continuation' ? '#9a5b06' : '#1f4fd8';
    if (e.type === 'maybe_continuation') return 'rgba(180,83,9,0.65)';
    if (e.type === 'fork') return 'rgba(109,40,217,0.42)';
    return 'rgba(104,116,125,0.22)';
  }
  function draw() {
    ctx.clearRect(0, 0, W(), H);
    // Soft dot grid for depth.
    ctx.save();
    ctx.fillStyle = 'rgba(104,116,125,0.12)';
    for (let gx = 24; gx < W(); gx += 32) for (let gy = 24; gy < H; gy += 32) ctx.fillRect(gx, gy, 1, 1);
    ctx.restore();
    ctx.save();
    ctx.translate(state.view.x, state.view.y);
    ctx.scale(state.view.k, state.view.k);
    for (const c of clusterMeta) {
      if (c.count < 2) continue;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15,118,110,0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,118,110,0.2)';
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.2 / Math.max(0.5, state.view.k);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '600 12px Inter, ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(55,70,79,0.72)';
      ctx.fillText(c.label + ' (' + c.count + ')', c.x - c.rx + 6, c.y - c.ry + 16);
    }
    const sel = state.selected;
    const q = state.q;
    const neighborIds = new Set();
    if (sel && adj.has(sel)) for (const nb of adj.get(sel)) neighborIds.add(nb.id);
    for (const e of edges) {
      const hot = sel && (e.source === sel || e.target === sel);
      const dim = sel && !hot;
      ctx.beginPath();
      ctx.moveTo(nodes[e.si].x, nodes[e.si].y);
      ctx.lineTo(nodes[e.ti].x, nodes[e.ti].y);
      ctx.strokeStyle = edgeColor(e, hot);
      ctx.globalAlpha = dim ? 0.16 : (hot ? 1 : 0.85);
      ctx.lineWidth = hot ? 2.2 : Math.min(2.6, 0.7 + Math.log2(1 + (e.weight || 1)) * 0.45);
      ctx.setLineDash(e.type === 'maybe_continuation' ? [5, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = 1;
    const showAllLabels = nodes.length <= 70;
    const placedLabels = [];
    for (const n of nodes) {
      const isSel = sel === n.id;
      const isHover = state.hover === n.id;
      const isNb = neighborIds.has(n.id);
      const match = !q || n.search.includes(q);
      const dim = (sel && !isSel && !isNb) || (q && !match);
      const base = n.type === 'session' ? (n.kind === 'root' ? 7.5 : 5.5) : n.type === 'file' ? 4 + Math.min(6, Math.sqrt(n.sessions || 1) * 1.3) : 6;
      const radius = base * (isSel ? 1.45 : isHover ? 1.25 : isNb ? 1.15 : 1);
      ctx.globalAlpha = dim ? 0.16 : 1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = COLORS[n.kind] || '#66757f';
      ctx.fill();
      if (isSel || isHover) {
        ctx.lineWidth = 2.2 / Math.max(0.4, state.view.k);
        ctx.strokeStyle = '#141b21';
        ctx.stroke();
      }
      const labeled = showAllLabels || isSel || isHover || (q && match) || hubs.has(n.id);
      if (labeled && !dim) {
        const text = String(shortLabel(n)).slice(0, 44);
        ctx.font = '600 11px Inter, ui-sans-serif, system-ui, sans-serif';
        const tw = ctx.measureText(text).width;
        const lx = n.x + radius + 4, ly = n.y + 3.5;
        const box = { x1: lx - 2, y1: ly - 12, x2: lx + tw + 2, y2: ly + 4 };
        const overlaps = placedLabels.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2));
        if (isSel || isHover || !overlaps) {
          placedLabels.push(box);
          ctx.lineWidth = 3.5 / Math.max(0.5, state.view.k);
          ctx.strokeStyle = 'rgba(255,254,251,0.95)';
          ctx.strokeText(text, lx, ly);
          ctx.fillStyle = '#141b21';
          ctx.fillText(text, lx, ly);
        }
      }
    }
    ctx.restore();
  }
  function toWorld(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left - state.view.x) / state.view.k, y: (ev.clientY - r.top - state.view.y) / state.view.k };
  }
  function hit(ev) {
    const p = toWorld(ev);
    let best = null, bestD = 16 * 16;
    for (const n of nodes) {
      const dx = n.x - p.x, dy = n.y - p.y;
      const d2 = dx * dx + dy * dy;
      const reach = Math.max(10, n.r + 6);
      if (d2 <= Math.max(bestD, reach * reach)) { if (d2 < Math.max(bestD, reach * reach)) { bestD = d2; best = n; } }
    }
    return best;
  }
  function showTip(ev, n) {
    if (!n) { tip.hidden = true; return; }
    const typeLabel = n.type === 'session' ? (n.kind === 'root' ? 'sessão raiz' : 'subagente') : n.type === 'skill' ? 'skill' : n.kind === 'spec' ? 'spec/doc' : 'arquivo';
    tip.innerHTML = '<strong>' + esc(oneLine(shortLabel(n), 70)) + '</strong><div class="tt-sub">' + esc(typeLabel + (n.agent ? ' · ' + n.agent : '') + ' · ' + (adj.get(n.id) || []).length + ' conexão(ões)') + '</div>';
    tip.hidden = false;
    const x = Math.min(window.innerWidth - 330, ev.clientX + 14);
    const y = Math.min(window.innerHeight - 80, ev.clientY + 14);
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function renderHelp() {
    side.innerHTML = '<h3>Detalhes</h3><p class="small muted">Clique em um nó do grafo ou busque acima para ver conexões e o link da nota.</p>' +
      '<p class="small muted">Por padrão aparecem <strong>sessões raiz + arquivos/specs</strong>. Ligue subagentes e skills nos filtros acima para expandir a constelação.</p>' +
      '<div class="chips"><span class="chip neutral">' + nodes.length + ' nós visíveis</span><span class="chip neutral">' + edges.length + ' conexões</span></div>' +
      '<p class="small muted" style="margin-top:12px">Legenda: linha tracejada indica continuação <em>inferida</em> por arquivos/termos em comum — confirme na sessão.</p>';
  }
  function renderSearchResults() {
    const q = state.q;
    if (!q) { if (state.selected && byId.has(state.selected)) renderSide(); else renderHelp(); return; }
    const matches = nodes.filter((n) => n.search.includes(q)).slice(0, 14);
    side.innerHTML = '<h3>Resultados da busca</h3><p class="small muted">' + matches.length + ' de ' + nodes.filter((n) => n.search.includes(q)).length + ' nó(s) visível(is) para <strong>' + esc(q) + '</strong></p>' +
      (matches.length ? '<ul>' + matches.map((n) => '<li><a href="#" data-pick="' + esc(n.id) + '">' + esc(oneLine(shortLabel(n), 60)) + '</a> <span class="muted small">' + esc(n.kind) + '</span></li>').join('') + '</ul>' : '<p class="small muted">Nada encontrado com os filtros atuais. Tente ligar mais tipos de nó ou limpar o agente.</p>');
    side.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault();
      const n = byId.get(a.getAttribute('data-pick'));
      if (n) { state.selected = n.id; focusNode(n); renderSide(); draw(); }
    }));
  }
  function focusNode(n) {
    state.view.k = Math.max(state.view.k, 1.1);
    state.view.x = W() / 2 - n.x * state.view.k;
    state.view.y = H / 2 - n.y * state.view.k;
    draw();
  }
  function renderSide() {
    const n = state.selected ? byId.get(state.selected) : null;
    if (!n) { renderSearchResults(); return; }
    const neighbors = adj.get(n.id) || [];
    const lines = [];
    lines.push('<h3>' + esc(oneLine(n.label, 80)) + '</h3>');
    const typeLabel = n.type === 'session' ? (n.kind === 'root' ? 'sessão raiz' : 'subagente') : n.type === 'skill' ? 'skill' : n.kind === 'spec' ? 'spec/doc' : 'arquivo';
    lines.push('<p class="small muted">' + esc(typeLabel + (n.agent ? ' · ' + n.agent : '') + (n.worktree ? ' · ' + n.worktree : '')) + '</p>');
    if (n.type === 'session') {
      lines.push('<p class="small"><span class="badge status">' + esc(n.status) + '</span> <span class="chip neutral">' + n.files + ' arquivo(s)</span> <span class="chip neutral">' + n.pending + ' pendência(s)</span></p>');
      lines.push('<p><a class="btn sm primary" href="../' + esc(n.note) + '">Abrir nota →</a> <a class="btn sm" href="timeline.html?session=' + esc(n.id) + '">Abrir na timeline</a> <button class="btn sm" type="button" id="focusSel">Centralizar (foco)</button></p>');
      if (n.themes && n.themes.length) lines.push('<div class="chips">' + n.themes.map((t) => '<span class="chip">' + esc(t) + '</span>').join('') + '</div>');
      if (n.summary) lines.push('<p class="small" style="margin-top:10px"><strong>Resumo</strong><br>' + esc(n.summary) + '</p>');
      if (n.decisions && n.decisions.length) lines.push('<p class="small" style="margin-top:8px"><strong>Decisões</strong></p><ul class="small">' + n.decisions.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>');
      if (n.pendingItems && n.pendingItems.length) lines.push('<p class="small" style="margin-top:8px"><strong>Pendências</strong></p><ul class="small">' + n.pendingItems.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>');
    } else {
      lines.push('<p class="small muted">' + (n.type === 'skill' ? 'Skill usada por' : 'Tocado por') + ' ' + (n.sessions || neighbors.length) + ' sessão(ões).</p>');
      lines.push('<p><a class="btn sm" href="timeline.html?session=' + esc((neighbors[0] && neighbors[0].id) || '') + '">Abrir primeira sessão na timeline</a></p>');
    }
    const sortedNeighbors = neighbors.slice().sort((a, b) => ((allById.get(b.id)?.created || 0) - (allById.get(a.id)?.created || 0)));
    lines.push('<p class="small" style="margin-top:10px"><strong>Conexões (' + neighbors.length + ')</strong></p>');
    if (sortedNeighbors.length) {
      lines.push('<ul class="small">' + sortedNeighbors.slice(0, 28).map((nb) => {
        const t = allById.get(nb.id);
        if (!t) return '';
        const noteLink = t.note ? ' <a class="muted" href="../' + esc(t.note) + '">nota</a>' : '';
        return '<li><a href="#" data-select="' + esc(t.id) + '">' + esc(oneLine(t.label, 46)) + '</a>' + noteLink + ' <span class="muted">' + esc(neighbors.length > 20 ? '' : nb.type) + '</span></li>';
      }).join('') + '</ul>');
      if (sortedNeighbors.length > 28) lines.push('<p class="small muted">… +' + (sortedNeighbors.length - 28) + ' conexões</p>');
    } else lines.push('<p class="small muted">Nó isolado com os filtros atuais.</p>');
    lines.push('<p class="small" style="margin-top:12px"><button class="btn sm" type="button" id="deselect">Limpar seleção</button></p>');
    side.innerHTML = lines.join('');
    side.querySelectorAll('[data-select]').forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault();
      const id = a.getAttribute('data-select');
      if (id && byId.has(id)) { state.selected = id; renderSide(); draw(); }
    }));
    const des = side.querySelector('#deselect');
    if (des) des.addEventListener('click', () => { state.selected = null; renderSide(); draw(); });
    const focusBtn = side.querySelector('#focusSel');
    if (focusBtn) focusBtn.addEventListener('click', () => {
      const cur = state.selected ? byId.get(state.selected) : null;
      if (cur) { state.view.k = Math.max(1.4, state.view.k); state.view.x = W() / 2 - cur.x * state.view.k; state.view.y = H / 2 - cur.y * state.view.k; draw(); }
    });
  }
  function selectById(id) {
    state.selected = id && byId.has(id) ? id : null;
    renderSide();
    draw();
  }

  // Resize / DPR
  dpr();
  window.addEventListener('resize', () => { dpr(); fit(); draw(); });
  if (window.ResizeObserver) new ResizeObserver(() => { dpr(); draw(); }).observe(canvas);

  // Controls
  qInput.addEventListener('input', () => { state.q = (qInput.value || '').trim().toLowerCase(); draw(); renderSide(); if (state.mode === 'arquivo' && state.q.length > 1) { const first = nodes.find((n) => n.type === 'file' && n.search.includes(state.q)); if (first && state.selected !== first.id) { state.selected = first.id; renderSide(); } } });
  qInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      const first = nodes.find((n) => n.search.includes(state.q));
      if (first) { state.selected = first.id; focusNode(first); renderSide(); }
    }
  });
  agentSelect.addEventListener('change', () => { state.agent = agentSelect.value; rebuild(); });
  document.querySelectorAll('[data-filter]').forEach((el) => el.addEventListener('change', () => { filters[el.getAttribute('data-filter')] = el.checked; rebuild(); }));
  document.getElementById('zoomIn').addEventListener('click', () => { zoomAt(W() / 2, H / 2, 1.25); });
  document.getElementById('zoomOut').addEventListener('click', () => { zoomAt(W() / 2, H / 2, 0.8); });
  document.getElementById('fit').addEventListener('click', () => { fit(); draw(); });
  function setFilterChecks(obj) {
    document.querySelectorAll('[data-filter]').forEach((el) => { el.checked = Boolean(obj[el.getAttribute('data-filter')]); });
    Object.assign(filters, obj);
  }
  function applyMode(mode) {
    state.mode = mode;
    document.querySelectorAll('#graphModes .tab').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    state.selected = null; state.q = ''; qInput.value = ''; state.agent = ''; agentSelect.value = '';
    if (mode === 'raizes') { state.groupBy = 'area'; setFilterChecks({ root: true, subagent: false, file: false, spec: false, skill: false }); }
    else if (mode === 'agente') { state.groupBy = 'agent'; setFilterChecks({ root: true, subagent: true, file: true, spec: true, skill: false }); }
    else { state.groupBy = 'area'; setFilterChecks({ root: true, subagent: false, file: true, spec: true, skill: false }); }
    rebuild();
    if (mode === 'arquivo') { qInput.focus(); qInput.placeholder = 'Digite o arquivo, ex.: app/Models/User.php'; }
    else qInput.placeholder = 'Sessão, arquivo, tema, agente...';
  }
  document.querySelectorAll('#graphModes .tab').forEach((btn) => btn.addEventListener('click', () => applyMode(btn.dataset.mode)));
  document.getElementById('clear').addEventListener('click', () => {
    setFilterChecks({ ...DEFAULTS });
    state.agent = ''; agentSelect.value = '';
    state.q = ''; qInput.value = '';
    state.selected = null; state.hover = null; tip.hidden = true;
    rebuild();
  });
  function zoomAt(mx, my, factor) {
    const old = state.view.k;
    const nk = Math.max(0.18, Math.min(4, old * factor));
    state.view.x = mx - (mx - state.view.x) * (nk / old);
    state.view.y = my - (my - state.view.y) * (nk / old);
    state.view.k = nk;
    draw();
  }

  // Pointer interactions
  canvas.addEventListener('click', (ev) => {
    if (drag && drag.moved) return;
    const n = hit(ev);
    selectById(n ? n.id : null);
  });
  canvas.addEventListener('dblclick', (ev) => {
    const n = hit(ev);
    if (!n) { fit(); draw(); return; }
    state.selected = n.id;
    state.view.k = Math.max(1.4, state.view.k);
    state.view.x = W() / 2 - n.x * state.view.k;
    state.view.y = H / 2 - n.y * state.view.k;
    renderSide(); draw();
  });
  document.addEventListener('keydown', (ev) => {
    const tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') { if (ev.key === 'Escape') { ev.target.blur(); } return; }
    if (ev.key === '/') { ev.preventDefault(); qInput.focus(); }
    else if (ev.key === 'Escape') { state.selected = null; state.q = ''; qInput.value = ''; renderSide(); draw(); }
    else if (ev.key === 'Enter' && state.q) { const first = nodes.find((n) => n.search.includes(state.q)); if (first) { state.selected = first.id; focusNode(first); renderSide(); draw(); } }
  });
  canvas.addEventListener('mousemove', (ev) => {
    if (drag) return;
    const n = hit(ev);
    state.hover = n ? n.id : null;
    canvas.style.cursor = n ? 'pointer' : 'grab';
    showTip(ev, n);
    draw();
  });
  canvas.addEventListener('mouseleave', () => { if (!drag) { state.hover = null; tip.hidden = true; draw(); } });
  canvas.addEventListener('mousedown', (ev) => {
    const n = hit(ev);
    if (n) drag = { node: n, sx: ev.clientX, sy: ev.clientY, nx: n.x, ny: n.y, moved: false };
    else drag = { pan: true, sx: ev.clientX, sy: ev.clientY, vx: state.view.x, vy: state.view.y, moved: false };
    tip.hidden = true;
    ev.preventDefault();
  });
  window.addEventListener('mousemove', (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.sx, dy = ev.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
    if (drag.node) { drag.node.x = drag.nx + dx / state.view.k; drag.node.y = drag.ny + dy / state.view.k; }
    else { state.view.x = drag.vx + dx; state.view.y = drag.vy + dy; }
    draw();
  });
  window.addEventListener('mouseup', () => {
    if (drag && drag.node && drag.moved) drag.node = null;
    setTimeout(() => { drag = null; }, 0);
  });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const r = canvas.getBoundingClientRect();
    zoomAt(ev.clientX - r.left, ev.clientY - r.top, ev.deltaY < 0 ? 1.12 : 0.89);
  }, { passive: false });

  rebuild();
})();`;

  return htmlPage({
    title: "Grafo — constelação do trabalho",
    subtitle: "Sessões, arquivos, specs, skills, linhagem e continuações inferidas",
    project: ctx.key,
    active: "graph.html",
    body,
    script,
  });
}
