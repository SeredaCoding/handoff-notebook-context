// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 17:35 | Tipo: melhoria | Motivo: Botao Brief me no hero do projeto apontando para brief.html (v0.3.4) | Antes: sem acesso ao dossier pre-edicao | Depois: Brief me com projeto e arquivo do checkpoint/sessao
// @hist 28-12-2026 13:31 criação — Motivo: Pagina de projeto em ingles dentro do hub (v1.3.0) (Antes: links abriam views antigas em portugues → Depois: project.html com resumo, trabalho recente, topicos, pendencias e detalhes) · 28-12-2026 13:50 correção — Motivo: Ativar Quick Peek no hero da pagina de projeto (Antes: data-peek ficava em div oculta → Depois: hero usa data-peek e div oculta removida) · 28-12-2026 14:30 correção — Motivo: Simplificar pagina de projeto apos screenshots (v1.3.1) (Antes: hero alto, 5 cartoes e decisoes longas → Depois: hero compacto, KPIs em faixa, menu More e decisoes recolhiveis) · 28-12-2026 15:24 melhoria — Motivo: Secao How the work happened com metricas reais do OpenCode (v1.4.0) (Antes: projeto so mostrava ledger e notas → Depois: sessoes rastreadas, tools, tokens, custo e checklists reais) · 28-12-2026 17:00 correção — Motivo: Sincronizar URL do seletor de projeto (v0.1.4) (Antes: trocar o select nao atualizava ?key= → Depois: change atualiza show + setParam) · 28-12-2026 17:23 melhoria — Motivo: Mover telemetria OpenCode para details recolhido apos o conteudo principal (v0.1.7) (Antes: How the work happened ocupava o topo antes de topics/items → Depois: detalhes recolhidos no fim, ocultos no Simple view) · 28-12-2026 17:51 melhoria — Motivo: Alinhar botoes do hero do projeto com card-actions (v0.2.1) (Antes: More era btn sm em linha com btn normal → Depois: todos btn na mesma altura via card-actions) · 28-12-2026 18:00 melhoria — Motivo: Grafo nativo de arquivos por projeto com co-ocorrencia e Quick Peek (v0.2.2) (Antes: projetos sem grafo proprio no hub → Depois: Files and graph com SVG client-side, hot files, hover e estado vazio explicito) · 28-12-2026 18:15 melhoria — Motivo: Botao Copy resume prompt no hero do projeto (v0.2.3) (Antes: menu More so tinha Copy summary curto → Depois: acao direta copia prompt completo com topicos e pendencias) · 28-12-2026 18:45 correção — Motivo: Evitar ids duplicados de topics entre paineis de projeto (v0.2.7) (Antes: todos os paineis usavam id=topics → Depois: id topics-<key> e scroll do hash para o painel ativo) · 29-12-2026 12:10 melhoria — Motivo: Restaurar Project lens com Work map (heatmap, threads, notes e digest) e links para o viewer (v0.2.8) (Antes: projeto sem visao de atividade e notas abriam .md bruto → Depois: secao Work map com heatmap de 12 semanas, contagem de threads, notas recentes e digest da semana) · 29-12-2026 13:30 melhoria — Motivo: Abas Overview/Work map/Files/Decisions/Runs no projeto com deep links (v0.2.9) (Antes: todas as secoes empilhadas na pagina → Depois: wb-tabs com contadores, paineis ocultos por aba e suporte a ?tab=/#files-/#topics) · 29-12-2026 14:30 melhoria — Motivo: Acessibilidade das abas com aria-controls/aria-labelledby e paleta azul no grafo (v0.3.0) (Antes: abas sem vinculo ARIA e cores teal hardcoded → Depois: ids/aria ligando aba e painel e paleta do tema) · 29-12-2026 16:45 melhoria — Motivo: Link Open session lens na lista de trabalho recente do projeto (v0.3.2) (Antes: sessoes so apontavam para a nota → Depois: acao direta para session.html ao lado de Open note)

// Hub-native plain-English project page (project.html?key=...).

import { scrubAbsolutePaths } from "../common.mjs";
import {
  badge,
  buildResumePrompt,
  categoryLabel,
  compactNumber,
  esc,
  formatCost,
  formatDurationShort,
  formatTokens,
  helpTip,
  hubPage,
  humanStatus,
  kindBadge,
  launcherMenu,
  checkpointSection,
  localDateKey,
  localIsoWeek,
  nameFor,
  openCodeForProject,
  peekData,
  projectPageHref,
  safeJson,
  statusBadge,
  taskStatusBadge,
  themeChips,
  timeTag,
} from "./base.mjs";

function safeCopyButton(gl, text, label = "Copy summary") {
  return `<button type="button" class="btn sm copy-btn" data-copy="${esc(text)}">${esc(label)}</button>`;
}

const FILE_PALETTE = ["#1f4fd8", "#2563eb", "#7c3aed", "#b45309", "#be185d", "#4d7c0f", "#64748b"];

function fileLabel(raw) {
  let value = String(raw || "").trim().replace(/\\/g, "/");
  if (!value) return "";
  value = scrubAbsolutePaths(value).replace(/^\.\//, "");
  return value;
}

function fileBaseName(filePath) {
  const parts = String(filePath || "").split("/").filter(Boolean);
  const base = parts.length ? parts[parts.length - 1] : String(filePath || "");
  return base.length > 22 ? `${base.slice(0, 21)}…` : base;
}

function fileThemeColor(theme) {
  const key = String(theme || "file");
  let sum = 0;
  for (let i = 0; i < key.length; i++) sum = (sum + key.charCodeAt(i) * (i + 1)) % 9973;
  return FILE_PALETTE[sum % FILE_PALETTE.length];
}

function buildFileGraph(gl, key, { maxNodes = 24, maxEdges = 48 } = {}) {
  const sessions = (gl.sessions || []).filter((s) => s.project === key);
  const manuals = (gl.manualNotes || []).filter((n) => n.project === key);
  const sources = [
    ...sessions.map((s) => ({ date: s.created, files: s.files || [], themes: s.themes || [] })),
    ...manuals.map((n) => ({ date: n.date, files: n.files || [], themes: [] })),
  ];
  const files = new Map();
  const pairs = new Map();
  let sessionsWithFiles = 0;
  for (const source of sources) {
    const unique = new Set();
    for (const raw of source.files) {
      const path = fileLabel(raw);
      if (path) unique.add(path);
    }
    const list = [...unique];
    if (list.length) sessionsWithFiles++;
    for (const path of list) {
      if (!files.has(path)) {
        files.set(path, { path, label: fileBaseName(path), touches: 0, sessions: 0, lastAt: 0, themeCounts: new Map() });
      }
      const node = files.get(path);
      node.touches++;
      node.sessions++;
      node.lastAt = Math.max(node.lastAt, Number(source.date) || 0);
      for (const theme of source.themes) {
        if (!theme) continue;
        node.themeCounts.set(theme, (node.themeCounts.get(theme) || 0) + 1);
      }
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [a, b] = [list[i], list[j]].sort();
        const id = `${a}\u0000${b}`;
        if (!pairs.has(id)) pairs.set(id, { a, b, weight: 0, lastAt: 0 });
        const edge = pairs.get(id);
        edge.weight++;
        edge.lastAt = Math.max(edge.lastAt, Number(source.date) || 0);
      }
    }
  }
  const allNodes = [...files.values()]
    .map((node) => {
      let theme = "";
      let best = 0;
      for (const [name, count] of node.themeCounts) {
        if (count > best) {
          best = count;
          theme = name;
        }
      }
      const themes = [...node.themeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name);
      return {
        id: node.path,
        path: node.path,
        label: node.label,
        touches: node.touches,
        sessions: node.sessions,
        lastAt: node.lastAt,
        theme,
        themes,
        color: fileThemeColor(theme),
      };
    })
    .sort((a, b) => b.touches - a.touches || b.lastAt - a.lastAt || a.path.localeCompare(b.path));
  const nodes = allNodes.slice(0, maxNodes);
  const selected = new Set(nodes.map((node) => node.path));
  const edges = [...pairs.values()]
    .filter((edge) => selected.has(edge.a) && selected.has(edge.b))
    .sort((a, b) => b.weight - a.weight || b.lastAt - a.lastAt || a.a.localeCompare(b.a))
    .slice(0, maxEdges);
  return {
    nodes,
    edges,
    totalFiles: allNodes.length,
    totalTouches: allNodes.reduce((sum, node) => sum + node.touches, 0),
    sessionsWithFiles,
    hot: nodes.slice(0, 6).map((node) => ({ path: node.path, label: node.label, touches: node.touches })),
  };
}

function renderFileGraphSection(key, graph) {
  if (!graph || !graph.nodes.length) {
    return `<section class="section-card file-graph-card" id="files-${esc(key)}" data-file-graph="${esc(key)}" style="margin-top:12px">
  <div class="hub-section-head" style="margin-top:0"><h2>Files and graph</h2></div>
  <p class="small muted" style="margin-top:0">No file paths recorded for this project yet. File graphs are built from files touched in work sessions and handoff notes.</p>
  <p class="small muted">Save a handoff note with a <span class="mono">Files:</span> line or rerun the retro import to populate this graph.</p>
</section>`;
  }
  const hot = graph.hot
    .map((node) => `<span class="chip mono" title="${esc(`${node.path} · ${node.touches} touch(es)`)}">${esc(node.label)} · ${node.touches}</span>`)
    .join("");
  return `<section class="section-card file-graph-card" id="files-${esc(key)}" data-file-graph="${esc(key)}" style="margin-top:12px">
  <div class="hub-section-head" style="margin-top:0"><h2>Files and graph</h2><span class="small muted">${graph.totalFiles} file(s) · ${graph.edges.length} co-change link(s)</span></div>
  <p class="small muted" style="margin-top:0">Files touched in this project's sessions and notes. Lines connect files worked on together; hover to highlight and click a node for context.</p>
  <div class="two-col file-graph-layout">
    <div class="file-graph-shell" data-graph-holder="${esc(key)}"><p class="small muted">Loading file graph…</p></div>
    <aside>
      <div class="small muted" style="margin-bottom:4px">Hot files</div>
      <div class="chips">${hot}</div>
      <div class="small muted" style="margin-top:8px">${graph.sessionsWithFiles} source(s) with files · ${graph.totalTouches} file touch(es)</div>
      <div class="action-row" style="margin-top:8px"><a class="btn sm" href="timeline.html?project=${encodeURIComponent(key)}">Open History</a></div>
    </aside>
  </div>
</section>`;
}

function renderOpenCodeSection(oc) {
  if (!oc || !oc.sessions) return "";
  const kv = [];
  kv.push(`<div class="kv"><div class="n">${compactNumber(oc.sessions)}</div><div class="l">tracked sessions</div></div>`);
  if (oc.tools && oc.tools.total > 0) {
    const failed = oc.tools.errors ? ` · ${oc.tools.errors} failed` : "";
    kv.push(`<div class="kv"><div class="n">${compactNumber(oc.tools.total)}</div><div class="l">tool calls${esc(failed)}</div></div>`);
  }
  if (oc.tokens && oc.tokens.total > 0) {
    kv.push(`<div class="kv"><div class="n">${formatTokens(oc.tokens.total)}</div><div class="l">tokens used</div></div>`);
  }
  if (oc.cost > 0) {
    kv.push(`<div class="kv"><div class="n">${formatCost(oc.cost)}</div><div class="l">recorded cost</div></div>`);
  }
  if (oc.todos && oc.todos.total > 0) {
    kv.push(`<div class="kv"><div class="n">${oc.todos.done}/${oc.todos.total}</div><div class="l">checklist items done</div></div>`);
  }
  const toolChips = (oc.tools && oc.tools.top ? oc.tools.top : [])
    .slice(0, 6)
    .map((tool) => {
      const failed = tool.errors ? ` · ${tool.errors} failed` : "";
      return `<span class="chip" title="${esc(`${tool.count} call(s)${failed}`)}">${esc(tool.name)} · ${compactNumber(tool.count)}${tool.errors ? ` · ${tool.errors} failed` : ""}</span>`;
    })
    .join("");
  const openItems = (oc.todos && oc.todos.items ? oc.todos.items : []).filter((item) => item.status !== "completed");
  const checklistHtml = openItems.length
    ? `<ul class="checklist-items">${openItems
        .slice(0, 6)
        .map((item) => `<li>${badge(item.status === "in progress" ? "In progress" : "Open", item.priority === "high" ? "level-warn" : "neutral")} <span>${esc(item.text)}</span></li>`)
        .join("")}</ul>${openItems.length > 6 ? `<p class="small muted">… and ${openItems.length - 6} more open checklist item(s).</p>` : ""}`
    : "";
  const fileChips = (oc.files || [])
    .map((file) => `<span class="chip mono neutral">${esc(file.path)} · ${file.edits}</span>`)
    .join("");
  const agentNames = (oc.agents || []).map((agent) => `${agent.name} (${agent.count})`).join(", ");
  const modelNames = (oc.models || []).map((model) => `${model.name} (${model.count})`).join(", ");
  const detailParts = [];
  if (oc.medianDurationMs > 0) detailParts.push(`Median session length ${formatDurationShort(oc.medianDurationMs)}.`);
  if (oc.tokens && oc.tokens.cacheRead > 0) detailParts.push(`${formatTokens(oc.tokens.cacheRead)} cached tokens.`);
  if (oc.forks || oc.subagents || oc.archived) detailParts.push(`${oc.forks} fork(s), ${oc.subagents} subtask session(s), ${oc.archived} archived.`);
  if (oc.files && oc.files.length) detailParts.push(`<br>Files edited most: <span class="chips">${fileChips}</span>`);
  if (agentNames) detailParts.push(`<br>Agents: ${esc(agentNames)}.`);
  if (modelNames) detailParts.push(`<br>Models: ${esc(modelNames)}.`);

  return `<details class="tech-details section-card opencode-card" style="margin-top:12px" data-opencode-project="${esc(oc.key || "")}">
  <summary><strong>How the work happened</strong> <span class="small muted">· OpenCode activity (read-only, summaries only)</span></summary>
  <div style="margin-top:10px">
    <div class="kv-grid">${kv.join("")}</div>
    ${toolChips ? `<p class="small muted" style="margin:10px 0 2px">Most used tools</p><div class="chips">${toolChips}</div>` : ""}
    ${checklistHtml ? `<p class="small muted" style="margin:10px 0 2px">Real checklists from work sessions</p>${checklistHtml}` : ""}
    <details class="tech-details"><summary>Show models, files and checklist totals</summary><div>
      <p class="small muted">${detailParts.length ? detailParts.join(" ") : "No extra runtime details recorded for this project yet."}</p>
      ${oc.todos && oc.todos.total ? `<p class="small muted">Checklist totals: ${oc.todos.done} done · ${oc.todos.open} open${oc.todos.cancelled ? ` · ${oc.todos.cancelled} cancelled` : ""}.</p>` : ""}
    </div></details>
  </div>
</details>`;
}

function buildWorkMap(gl, key, now) {
  const DAY = 86400000;
  const sessions = (gl.sessions || []).filter((s) => s.project === key);
  const manuals = (gl.manualNotes || []).filter((n) => n.project === key);
  const threads = (gl.threads || []).filter((t) => t.project === key && !t.topicState?.done && !(t.topicState?.snoozedUntil > now));
  const counts = new Map();
  const bump = (ms, kind) => {
    if (!ms) return;
    const dayKey = localDateKey(ms);
    const cur = counts.get(dayKey) || { total: 0, sessions: 0, notes: 0 };
    cur.total++;
    if (kind === "note") cur.notes++;
    else cur.sessions++;
    counts.set(dayKey, cur);
  };
  for (const s of sessions) bump(s.created, "session");
  for (const n of manuals) bump(n.date, "note");
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const mondayOffset = (today.getDay() + 6) % 7;
  const start = new Date(today.getTime() - mondayOffset * DAY - 11 * 7 * DAY);
  const cells = [];
  let activeDays = 0;
  let max = 0;
  for (let i = 0; i < 84; i++) {
    const d = new Date(start.getTime() + i * DAY);
    const dayKey = localDateKey(d.getTime());
    const future = d.getTime() > today.getTime();
    const c = counts.get(dayKey) || { total: 0, sessions: 0, notes: 0 };
    if (!future && c.total > 0) {
      activeDays++;
      max = Math.max(max, c.total);
    }
    cells.push({ dayKey, date: d.getTime(), future, total: c.total, sessions: c.sessions, notes: c.notes });
  }
  const ready = threads.filter((t) => t.category === "retomar").length;
  const waiting = threads.filter((t) => t.category === "aguardando" || t.category === "parado").length;
  const follow = threads.length - ready - waiting;
  const notes = [
    ...manuals.map((n) => ({ kind: "manual", date: n.date, title: n.title, file: n.file })),
    ...sessions.filter((s) => s.noteFile).map((s) => ({ kind: "retro", date: s.created, title: s.title, file: s.noteFile })),
  ].sort((a, b) => b.date - a.date || String(a.file).localeCompare(String(b.file)));
  return {
    cells,
    activeDays,
    max,
    sessions: sessions.length,
    totalNotes: notes.length,
    threads: { ready, waiting, follow, total: threads.length },
    deliveries: notes.slice(0, 5),
  };
}

function renderWorkMapSection(key, wm, now) {
  const cellsHtml = wm.cells
    .map((cell) => {
      const level = cell.future || cell.total <= 0 ? 0 : Math.min(4, Math.ceil((cell.total / Math.max(1, wm.max)) * 4));
      const label = `${cell.dayKey} · ${cell.total} item${cell.total === 1 ? "" : "s"}`;
      return `<span class="wm-cell lvl-${level}${cell.future ? " future" : ""}" title="${esc(label)}" aria-label="${esc(label)}"></span>`;
    })
    .join("");
  const threadRows = wm.threads.total
    ? `<ul class="wm-thread-list">
        <li><span>${badge("Ready to pick up", "cat-retomar")}</span><strong>${wm.threads.ready}</strong></li>
        <li><span>${badge("Waiting", "cat-aguardando")}</span><strong>${wm.threads.waiting}</strong></li>
        <li><span>${badge("No follow-up yet", "cat-sem-retomada")}</span><strong>${wm.threads.follow}</strong></li>
      </ul>`
    : '<p class="small muted" style="margin:0">No open threads for this project right now.</p>';
  const deliveriesHtml = wm.deliveries.length
    ? `<ul class="plain-list">${wm.deliveries
        .map((n) => `<li>${timeTag(n.date, now)} · ${kindBadge(n.kind)} <a href="../${key}/${n.file}">${esc(n.title)}</a></li>`)
        .join("")}</ul>`
    : '<p class="small muted" style="margin:0">No handoff notes saved yet.</p>';
  return `<section class="section-card workmap-card" id="workmap-${esc(key)}" data-workmap="${esc(key)}">
  <div class="hub-section-head" style="margin-top:0"><h2>Work map</h2><span class="small muted">Activity, open threads and notes at a glance</span></div>
  <div class="workmap-grid">
    <div class="workmap-panel">
      <div class="wm-head"><span class="wm-title">Activity · last 12 weeks</span><span class="small muted">${wm.activeDays} active day${wm.activeDays === 1 ? "" : "s"}</span></div>
      <div class="wm-heatmap" role="img" aria-label="Daily activity for the last 12 weeks">${cellsHtml}</div>
      <div class="wm-legend"><span>Less</span><span class="wm-cell lvl-0"></span><span class="wm-cell lvl-1"></span><span class="wm-cell lvl-2"></span><span class="wm-cell lvl-3"></span><span class="wm-cell lvl-4"></span><span>More</span><span class="spacer"></span><span>${wm.sessions} work session(s) · ${wm.totalNotes} handoff note(s)</span></div>
    </div>
    <div class="workmap-panel">
      <div class="wm-head"><span class="wm-title">Open threads</span><a class="small" href="#topics-${esc(key)}">See open topics</a></div>
      ${threadRows}
      <div class="action-row" style="margin-top:10px">
        <a class="btn sm" href="timeline.html?project=${encodeURIComponent(key)}">Open History</a>
        <a class="btn sm" href="digest.html?period=${encodeURIComponent(localIsoWeek(now))}">This week's summary</a>
        <a class="btn sm" href="#files-${esc(key)}">Files and graph</a>
      </div>
    </div>
  </div>
  <div class="wm-deliveries">
    <div class="wm-head"><span class="wm-title">Recent handoff notes</span><span class="small muted">${wm.totalNotes} note(s) · click to read in the viewer</span></div>
    ${deliveriesHtml}
  </div>
</section>`;
}

function buildProjectSection(gl, p, now, fileGraph = null) {
  const key = p.key;
  const name = p.name || nameFor(gl, key);
  const sessions = (gl.sessions || []).filter((s) => s.project === key).sort((a, b) => b.created - a.created);
  const manuals = (gl.manualNotes || []).filter((n) => n.project === key).sort((a, b) => b.date - a.date);
  const threads = (gl.threads || []).filter((t) => t.project === key && !t.topicState?.done && !(t.topicState?.snoozedUntil > now));
  const pending = (gl.pending || []).filter((x) => x.project === key).slice(0, 12);
  const decisions = (gl.decisions || []).filter((x) => x.project === key).slice(0, 10);
  const claims = (gl.claims || []).filter((c) => c.project === key && c.state === "open");
  const recent = [
    ...sessions.map((s) => ({ kind: s.parentId ? "Subtask" : "Work session", date: s.created, title: s.title, status: s.status, summary: s.summary || s.goal, decisions: s.decisions || [], pending: s.pending || [], files: s.files || [], themes: s.themes || [], href: s.noteFile ? `../${key}/${s.noteFile}` : "", sessionHref: s.id ? `session.html?project=${encodeURIComponent(key)}&id=${encodeURIComponent(s.id)}` : "" })),
    ...manuals.map((n) => ({ kind: "Handoff note", date: n.date, title: n.title, status: n.status, summary: n.goal || n.summary, decisions: n.decisions || [], pending: n.pending || [], files: n.files || [], themes: [], href: `../${key}/${n.file}` })),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, 8);

  const last = p.lastHandoff;
  const resumePrompt = buildResumePrompt(gl, key, { now });
  const savedCheckpoint = gl.config && gl.config.checkpoints ? gl.config.checkpoints[key] : null;
  const launchFile = (savedCheckpoint && savedCheckpoint.file) || (sessions[0] && sessions[0].files && sessions[0].files[0]) || "";
  const checkpointHtml = checkpointSection(gl, key, { editable: false });
  const statusText = humanStatus(p, now);
  const shortSummary = `${name} is ${p.status === "archived" ? "archived" : p.status === "active" ? "active" : "quiet for a while"}. Last work: ${last ? last.title : "nothing recorded yet"}. Open items: ${p.counts.pending}; open topics: ${threads.length}.`;

  const pendingHtml = pending.length
    ? `<ul class="plain-list">${pending
        .map((item) => `<li>${esc(item.text)} <span class="small muted">· ${timeTag(item.date, now)} · ${esc(item.title)}</span></li>`)
        .join("")}</ul>`
    : '<p class="muted">No open items for this project.</p>';

  const topicsHtml = threads.length
    ? threads
        .slice(0, 8)
        .map((t) => {
          const briefing = `Project: ${name}\nTopic: ${t.text}\nStatus: ${categoryLabel(t.category)}\nFrom: ${t.sourceTitle}\nAge: ${t.ageDays} day(s)`;
          return `<div class="attention-item">
            <div class="body">
              <div class="row">${badge(categoryLabel(t.category), ["retomar", "aguardando", "pergunta", "parado"].includes(t.category) ? `cat-${t.category}` : "cat-sem-retomada")}${badge(`${t.ageDays} day${t.ageDays === 1 ? "" : "s"} old`)}</div>
              <div class="thread-text">${esc(t.text)}</div>
              <div class="small muted">From: ${esc(t.sourceTitle)} · ${timeTag(t.createdAt, now)}</div>
              <div class="briefing-actions">${safeCopyButton(gl, briefing)}</div>
            </div>
          </div>`;
        })
        .join("")
    : '<p class="muted">No open topics for this project.</p>';

  const decisionsHtml = decisions.length
    ? `${decisions.length > 4 ? `<ul class="plain-list">${decisions.slice(0, 4).map((d) => `<li>${timeTag(d.date, now)} · ${esc(d.text)} <span class="small muted">· ${esc(d.title)}</span></li>`).join("")}</ul><details class="tech-details"><summary>Show all ${decisions.length} decisions</summary><div><ul class="plain-list">${decisions.slice(4).map((d) => `<li>${timeTag(d.date, now)} · ${esc(d.text)} <span class="small muted">· ${esc(d.title)}</span></li>`).join("")}</ul></div></details>` : `<ul class="plain-list">${decisions.map((d) => `<li>${timeTag(d.date, now)} · ${esc(d.text)} <span class="small muted">· ${esc(d.title)}</span></li>`).join("")}</ul>`}`
    : '<p class="muted">No decisions recorded yet.</p>';

  const claimsHtml = claims.length
    ? `<ul class="plain-list">${claims
        .map((c) => `<li>${badge(c.state === "open" ? "Active" : c.state, c.state === "open" ? "level-ok" : "")} ${esc(c.task || "(no task title)")} ${c.branch ? `· branch <span class="mono">${esc(c.branch)}</span>` : ""}</li>`)
        .join("")}</ul>`
    : "";
  const oc = openCodeForProject(gl, key);
  const openCodeSection = renderOpenCodeSection(oc);
  const graph = fileGraph || buildFileGraph(gl, key);
  const fileGraphSection = renderFileGraphSection(key, graph);
  const workMapSection = renderWorkMapSection(key, buildWorkMap(gl, key, now), now);

  const recentHtml = recent.length
    ? recent
        .map((item) => {
          const details = [];
          if (item.summary) details.push(`<p><strong>Summary:</strong> ${esc(item.summary)}</p>`);
          if (item.decisions.length) details.push(`<p><strong>Decisions:</strong></p><ul class="plain-list">${item.decisions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
          if (item.pending.length) details.push(`<p><strong>Still open:</strong></p><ul class="plain-list">${item.pending.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
          if (item.files.length) details.push(`<div class="chips">${item.files.slice(0, 6).map((f) => `<span class="chip mono neutral">${esc(f)}</span>`).join("")}</div>`);
          return `<details class="fold"><summary>${timeTag(item.date, now)} · ${esc(item.kind)} · ${esc(item.title)} ${taskStatusBadge(item.status)}</summary><div>${details.join("")}${item.href || item.sessionHref ? `<p>${item.sessionHref ? `<a class="small" href="${esc(item.sessionHref)}">Open session lens</a>` : ""} ${item.href ? `<a class="small" href="${esc(item.href)}">Open note</a>` : ""}</p>` : ""}</div></details>`;
        })
        .join("")
    : '<p class="muted">No work recorded yet.</p>';

  const peekBody = `<div class="peek-section"><h4>At a glance</h4><p>${esc(shortSummary)}</p></div>
    <div class="peek-section"><h4>Latest</h4>${recent.slice(0, 3).map((r) => `<p class="small">${timeTag(r.date, now)} · ${esc(r.title)}</p>`).join("") || '<p class="muted small">No work yet.</p>'}</div>
    <div class="peek-section"><h4>Next step</h4><p class="small">${last ? esc(last.title) : "Save a handoff note or start a work session to see a next step."}</p></div>`;
  const peek = peekData({
    title: name,
    subtitle: `${statusText} · ${p.counts.sessions} work sessions · ${p.counts.notes} handoff notes`,
    meta: last ? `Last work ${last.title}` : "",
    bodyHtml: `<div class="peek-section"><h4>At a glance</h4><p>${esc(shortSummary)}</p></div><div class="peek-section"><h4>Open now</h4><p>${p.counts.pending} open item(s) · ${threads.length} open topic(s) · ${claims.length} active edit(s)</p></div><div class="peek-section"><h4>Next step</h4><p>${last ? `<a href="${esc(last.href)}">${esc(last.title)}</a>` : "No work recorded yet."}</p></div><div class="action-row" style="margin-top:12px"><a class="btn primary" href="timeline.html?project=${encodeURIComponent(key)}">Open History</a><button type="button" class="btn" data-print>Print</button></div>`,
  });

  return `<section class="project-view" data-project-view="${esc(key)}"${p.defaultView ? "" : " hidden"}>
  <div class="hero-lead-card" data-peek="${peek}">
    <div class="lead-kicker">${statusBadge(p.status, p, now)} ${p.pinned ? badge("Pinned", "accent") : ""}</div>
    <h2 class="lead-title" style="margin-top:8px">${esc(name)}</h2>
    <p class="lead-meta">${esc(shortSummary)}</p>
    <div class="action-row card-actions">
      <a class="btn primary" href="timeline.html?project=${encodeURIComponent(key)}">Open History</a>
      <a class="btn" href="index.html#projects">Back to projects</a>
      ${launcherMenu(gl, { project: key, projectName: name, relPath: launchFile, file: launchFile, line: (savedCheckpoint && savedCheckpoint.line) || 1, prompt: resumePrompt }, { label: "Resume" })}
      <a class="btn" href="brief.html?project=${encodeURIComponent(key)}&file=${encodeURIComponent(launchFile)}">Brief me</a>
      <button type="button" class="btn copy-btn" data-copy="${esc(resumePrompt)}">Copy resume prompt</button>
      <details class="card-menu"><summary class="btn">More</summary><div class="menu-list">
        <button type="button" data-action="rename" data-key="${esc(key)}" data-name="${esc(name)}">Rename</button>
        <button type="button" data-action="${p.pinned ? "unpin" : "pin"}" data-key="${esc(key)}">${p.pinned ? "Unpin" : "Pin"}</button>
        <button type="button" class="copy-btn" data-copy="${esc(shortSummary)}">Copy summary</button>
        <button type="button" data-print>Print</button>
      </div></details>
    </div>
    ${last ? `<div class="resume" style="margin-top:10px"><div class="r-label">Pick up where you left off</div><div class="r-text"><a href="${esc(last.href)}">${esc(last.title)}</a></div><div class="small muted">${timeTag(last.date, now)} · ${kindBadge(last.kind)}</div></div>` : ""}
  </div>

  <nav class="wb-tabs" role="tablist" aria-label="Project sections">
    <button type="button" class="wb-tab active" id="wb-tab-overview-${esc(key)}" data-wb-tab="overview" role="tab" aria-selected="true" aria-controls="wb-panel-overview-${esc(key)}">Overview</button>
    <button type="button" class="wb-tab" id="wb-tab-workmap-${esc(key)}" data-wb-tab="workmap" role="tab" aria-selected="false" aria-controls="wb-panel-workmap-${esc(key)}">Work map</button>
    <button type="button" class="wb-tab" id="wb-tab-files-${esc(key)}" data-wb-tab="files" role="tab" aria-selected="false" aria-controls="wb-panel-files-${esc(key)}">Files and graph <span class="wb-tab-count">${graph.nodes.length}</span></button>
    <button type="button" class="wb-tab" id="wb-tab-decisions-${esc(key)}" data-wb-tab="decisions" role="tab" aria-selected="false" aria-controls="wb-panel-decisions-${esc(key)}">Decisions <span class="wb-tab-count">${p.counts.decisions || decisions.length}</span></button>
    <button type="button" class="wb-tab" id="wb-tab-runs-${esc(key)}" data-wb-tab="runs" role="tab" aria-selected="false" aria-controls="wb-panel-runs-${esc(key)}">Runs${oc && oc.sessions ? ` <span class="wb-tab-count">${oc.sessions}</span>` : ""}</button>
  </nav>

  <div class="wb-panel" id="wb-panel-overview-${esc(key)}" data-wb-panel="overview" role="tabpanel" aria-labelledby="wb-tab-overview-${esc(key)}">
    ${checkpointHtml}
    <div class="kv-grid" style="margin-bottom:12px">
      <div class="kv"><div class="n">${p.counts.sessions}</div><div class="l">work sessions</div></div>
      <div class="kv"><div class="n">${p.counts.notes}</div><div class="l">handoff notes</div></div>
      <div class="kv"><div class="n">${p.counts.pending}</div><div class="l">open items</div></div>
      <div class="kv"><div class="n">${threads.length}</div><div class="l">open topics</div></div>
      <div class="kv"><div class="n">${claims.length}</div><div class="l">active edits</div></div>
    </div>
    ${claimsHtml ? `<section class="section-card"><h3>Active edits ${helpTip("Someone is working in this project right now. Avoid editing the same folder or branch.")}</h3>${claimsHtml}</section>` : ""}
    <div class="two-col" style="margin-top:12px">
      <section>
        <div class="hub-section-head"><h2 id="topics-${esc(key)}">Open topics</h2><span class="small muted">${threads.length} open topic(s)</span></div>
        <div class="section-card">${topicsHtml}</div>
        <div class="hub-section-head"><h2>Open items</h2><span class="small muted">${pending.length} shown</span></div>
        <div class="section-card">${pendingHtml}</div>
        <div class="hub-section-head"><h2>Recent work</h2><span class="small muted">Expand any row for details</span></div>
        ${recentHtml}
      </section>
      <aside>
        <div class="hub-section-head"><h2>Topics</h2></div>
        <div class="section-card">${themeChips((p.themesTop || []).map((t) => t.name)) || '<span class="muted small">No topics yet.</span>'}</div>
        <details class="tech-details"><summary>Technical details</summary><div>
          <p class="small muted">Project ID: <span class="mono">${esc(key)}</span></p>
          <p class="small muted">${p.rootsAvailable === false ? "The project folder was not found on this computer." : "Project folder is available."} ${p.workspaces && p.workspaces.length ? `Folder: ${esc(p.workspaces.join(", "))}` : ""}</p>
          ${(() => {
            const book = (gl.projects || []).find((x) => x.key === key);
            return book && book.hasNotebook !== false ? `<p class="small"><a href="../${encodeURIComponent(key)}/views/index.html">Open full project notebook (older pages)</a></p>` : "";
          })()}
        </div></details>
      </aside>
    </div>
  </div>

  <div class="wb-panel" id="wb-panel-workmap-${esc(key)}" data-wb-panel="workmap" role="tabpanel" aria-labelledby="wb-tab-workmap-${esc(key)}" hidden>${workMapSection}</div>
  <div class="wb-panel" id="wb-panel-files-${esc(key)}" data-wb-panel="files" role="tabpanel" aria-labelledby="wb-tab-files-${esc(key)}" hidden>${fileGraphSection}</div>
  <div class="wb-panel" id="wb-panel-decisions-${esc(key)}" data-wb-panel="decisions" role="tabpanel" aria-labelledby="wb-tab-decisions-${esc(key)}" hidden>
    <div class="section-card">${decisionsHtml}</div>
  </div>
  <div class="wb-panel" id="wb-panel-runs-${esc(key)}" data-wb-panel="runs" role="tabpanel" aria-labelledby="wb-tab-runs-${esc(key)}" hidden>
    ${openCodeSection || '<div class="section-card"><p class="muted" style="margin:0">No OpenCode activity recorded for this project yet.</p></div>'}
  </div>
</section>`;
}

export function renderProjectPage(gl, { now = gl.now || Date.now() } = {}) {
  const allProjects = gl.projects || [];
  const projects = allProjects.slice().sort((a, b) => (a.name || nameFor(gl, a.key)).localeCompare(b.name || nameFor(gl, b.key)));
  const defaultKey = (allProjects.slice().sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.lastActivityAt - a.lastActivityAt)[0] || {}).key || "";
  const graphs = Object.fromEntries(projects.map((p) => [p.key, buildFileGraph(gl, p.key)]));
  const sections = projects.map((p) => buildProjectSection(gl, { ...p, defaultView: p.key === defaultKey }, now, graphs[p.key])).join("\n");
  const options = projects.map((p) => `<option value="${esc(p.key)}"${p.key === defaultKey ? " selected" : ""}>${esc(p.name || nameFor(gl, p.key))}</option>`).join("");
  const body = `
<form class="toolbar hub-toolbar" id="projectPickerToolbar" action="project.html" method="get">
  <div class="field grow">
    <label for="projectPicker">Choose a project</label>
    <select id="projectPicker" name="key">${options}</select>
  </div>
  <button type="submit" class="btn">Open project</button>
  <a class="btn" href="index.html#projects">All projects</a>
  <span class="result-count">${projects.length} project(s)</span>
</form>
<div id="projectViews" data-default-project="${esc(defaultKey)}">
  ${sections || '<p class="empty-state">No projects found yet.</p>'}
</div>
<script id="project-file-graphs" type="application/json">${safeJson(graphs)}</script>`;

  const script = `
(function () {
  const wrap = document.getElementById("projectViews");
  const sections = Array.from(document.querySelectorAll("[data-project-view]"));
  const select = document.getElementById("projectPicker");
  const keys = sections.map((s) => s.dataset.projectView);
  const FALLBACK = wrap ? wrap.dataset.defaultProject : "";
  let graphData = {};
  try { graphData = JSON.parse((document.getElementById("project-file-graphs") || {}).textContent || "{}"); } catch (e) { graphData = {}; }
  const renderedGraphs = new Set();
  function renderFileGraph(key) {
    if (renderedGraphs.has(key)) return;
    const holder = Array.from(document.querySelectorAll("[data-graph-holder]")).find((el) => el.dataset.graphHolder === key);
    const data = graphData[key];
    if (!holder || !data || !Array.isArray(data.nodes) || !data.nodes.length) return;
    renderedGraphs.add(key);
    const nodes = data.nodes;
    const edges = data.edges || [];
    const W = 760, H = 340, cx = W / 2, cy = H / 2;
    const pos = {};
    const n = nodes.length;
    const rx = n <= 1 ? 0 : Math.min(300, 150 + n * 6);
    const ry = n <= 1 ? 0 : Math.min(130, 70 + n * 3);
    nodes.forEach((node, i) => {
      if (n <= 1) { pos[node.id] = { x: cx, y: cy }; return; }
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      pos[node.id] = { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) };
    });
    const maxTouches = Math.max(1, ...nodes.map((x) => Number(x.touches) || 0));
    const maxWeight = Math.max(1, ...edges.map((x) => Number(x.weight) || 0));
    const edgeSvg = edges.map((edge) => {
      const a = pos[edge.a], b = pos[edge.b];
      if (!a || !b) return "";
      const width = (1 + (Number(edge.weight) / maxWeight) * 3).toFixed(1);
      const opacity = (0.22 + 0.5 * (Number(edge.weight) / maxWeight)).toFixed(2);
      return '<line class="file-edge" data-a="' + escHtml(edge.a) + '" data-b="' + escHtml(edge.b) + '" x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" stroke="#1f4fd8" stroke-opacity="' + opacity + '" stroke-width="' + width + '"><title>' + escHtml(edge.a + " + " + edge.b + " · " + edge.weight + " shared session(s)") + '</title></line>';
    }).join("");
    const nodeSvg = nodes.map((node) => {
      const p = pos[node.id];
      const r = 5 + Math.round(((Number(node.touches) || 1) / maxTouches) * 8);
      const anchor = p.x >= cx ? "start" : "end";
      const lx = p.x + (p.x >= cx ? r + 6 : -r - 6);
      return '<g class="file-node" data-node="' + escHtml(node.id) + '" style="cursor:pointer"><circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + r + '" fill="' + escHtml(node.color || "#1f4fd8") + '" stroke="#fffefb" stroke-width="2"><title>' + escHtml(node.path + " · " + node.touches + " touch(es)") + '</title></circle><text class="file-label" x="' + lx.toFixed(1) + '" y="' + (p.y + 3.5).toFixed(1) + '" text-anchor="' + anchor + '">' + escHtml(node.label) + '</text></g>';
    }).join("");
    holder.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="File graph for this project"><g>' + edgeSvg + nodeSvg + '</g></svg>';
    const svg = holder.querySelector("svg");
    const nodeEls = Array.from(svg.querySelectorAll(".file-node"));
    const edgeEls = Array.from(svg.querySelectorAll(".file-edge"));
    for (const el of nodeEls) {
      const id = el.dataset.node;
      el.addEventListener("mouseenter", () => {
        const neighbors = new Set([id]);
        for (const edge of edgeEls) {
          if (edge.dataset.a === id || edge.dataset.b === id) { neighbors.add(edge.dataset.a); neighbors.add(edge.dataset.b); }
        }
        for (const nodeEl of nodeEls) nodeEl.classList.toggle("node-dim", !neighbors.has(nodeEl.dataset.node));
        for (const edge of edgeEls) edge.classList.toggle("edge-dim", edge.dataset.a !== id && edge.dataset.b !== id);
      });
      el.addEventListener("mouseleave", () => {
        for (const nodeEl of nodeEls) nodeEl.classList.remove("node-dim");
        for (const edge of edgeEls) edge.classList.remove("edge-dim");
      });
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const node = nodes.find((item) => item.id === id);
        if (!node || typeof openPeek !== "function") return;
        const related = [];
        for (const edge of edgeEls) {
          if (edge.dataset.a === id || edge.dataset.b === id) {
            const other = edge.dataset.a === id ? edge.dataset.b : edge.dataset.a;
            if (!related.includes(other)) related.push(other);
          }
        }
        const themes = Array.isArray(node.themes) && node.themes.length ? " · " + node.themes.join(", ") : "";
        openPeek({
          title: node.path,
          subtitle: node.touches + " touch(es) · last " + timeAgo(node.lastAt) + themes,
          meta: node.sessions + " source(s)",
          bodyHtml: '<div class="peek-section"><h4>File</h4><p class="mono small">' + escHtml(node.path) + '</p></div>' + (related.length ? '<div class="peek-section"><h4>Worked on together</h4><ul class="plain-list">' + related.slice(0, 10).map((item) => '<li class="mono small">' + escHtml(item) + '</li>').join("") + '</ul></div>' : '') + '<div class="action-row" style="margin-top:12px"><a class="btn primary" href="timeline.html?project=' + encodeURIComponent(key) + '&q=' + encodeURIComponent(node.label) + '">Search History</a></div>',
        });
      });
    }
  }
  function setTab(section, tab) {
    if (!section) return;
    const buttons = Array.from(section.querySelectorAll("[data-wb-tab]"));
    if (!buttons.some((b) => b.dataset.wbTab === tab)) tab = "overview";
    buttons.forEach((b) => {
      const on = b.dataset.wbTab === tab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    section.querySelectorAll("[data-wb-panel]").forEach((panel) => { panel.hidden = panel.dataset.wbPanel !== tab; });
    if (tab === "files") renderFileGraph(section.dataset.projectView);
  }
  if (wrap) {
    wrap.addEventListener("click", (ev) => {
      const btn = ev.target.closest ? ev.target.closest("[data-wb-tab]") : null;
      if (btn) {
        const section = btn.closest("[data-project-view]");
        setTab(section, btn.dataset.wbTab);
        setParam("tab", btn.dataset.wbTab === "overview" ? "" : btn.dataset.wbTab);
        return;
      }
      const anchor = ev.target.closest ? ev.target.closest('a[href^="#files-"], a[href^="#workmap-"]') : null;
      if (anchor) {
        ev.preventDefault();
        const section = anchor.closest("[data-project-view]");
        const targetId = (anchor.getAttribute("href") || "").slice(1);
        setTab(section, targetId.indexOf("files-") === 0 ? "files" : "workmap");
        const target = section ? Array.from(section.querySelectorAll("[id]")).find((el) => el.id === targetId) : null;
        if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
      }
    });
  }
  function show(key) {
    if (!keys.includes(key)) key = keys.includes(FALLBACK) ? FALLBACK : keys[0] || "";
    sections.forEach((s) => { s.hidden = s.dataset.projectView !== key; });
    if (select) select.value = key;
    renderFileGraph(key);
    const active = sections.find((s) => s.dataset.projectView === key);
    document.querySelectorAll("[data-project-key]").forEach((a) => a.classList.toggle("is-current", a.dataset.projectKey === key));
    const title = active ? active.querySelector(".lead-title") : null;
    if (title && title.textContent) document.title = title.textContent + " · Handoff Hub";
    const wantedTab = qs("tab");
    if (active && wantedTab) setTab(active, wantedTab);
    if (location.hash === "#topics" && active) {
      setTab(active, "overview");
      const topicsHead = active.querySelector("h2[id^='topics-']");
      if (topicsHead) requestAnimationFrame(() => topicsHead.scrollIntoView({ block: "start" }));
    }
    if (location.hash && location.hash.indexOf("#files-") === 0 && active) {
      setTab(active, "files");
      const target = Array.from(active.querySelectorAll("[id]")).find((el) => el.id === location.hash.slice(1));
      if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
    }
  }
  show(qs("key"));
  if (select) select.addEventListener("change", () => { show(select.value); setParam("key", select.value); });
  document.getElementById("projectPickerToolbar").addEventListener("submit", (ev) => {
    ev.preventDefault();
    show(select.value);
    setParam("key", select.value);
  });
})();`;

  return hubPage({
    page: "project.html",
    title: "Project",
    subtitle: "A plain-English view of one project notebook",
    body,
    script,
    now,
    gl,
  });
}
