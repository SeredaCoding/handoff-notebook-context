// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 28-12-2026 11:44 | Tipo: criacao | Motivo: Ajuda embutida e glossario para leigos (v1.2.0) | Antes: sem pagina de ajuda ou explicacao dos termos | Depois: help.html com guia em 5 passos, glossario, perguntas frequentes e privacidade em ingles simples
// @data 28-12-2026 13:31 | Tipo: melhoria | Motivo: Ajuda dos novos atalhos e recursos interativos (v1.3.0) | Antes: ajuda sem atalhos/Quick Peek/triagem | Depois: secao de atalhos, Quick Look, pin/rename e triagem explicados

// @data 28-12-2026 15:24 | Tipo: melhoria | Motivo: Explicar atividade read-only do OpenCode no glossario e FAQ (v1.4.0) | Antes: ajuda sem mencionar OpenCode activity | Depois: termo no glossario e pergunta frequente sobre privacidade e fallback
// @data 28-12-2026 16:46 | Tipo: melhoria | Motivo: Secao About this project and contributors no Help (v0.1.3) | Antes: ajuda sem founder/contribuidores | Depois: founder, ranking com avatares locais, fallback offline e FAQ
// @data 28-12-2026 17:23 | Tipo: melhoria | Motivo: Explicar que Simple view oculta detalhes tecnicos (v0.1.7) | Antes: ajuda dizia apenas que Simple escondia paginas | Depois: menciona ocultacao de detalhes tecnicos recolhidos

// Plain-English help page for the global handoff hub.

import { esc, helpTip, hubPage, nameFor, nowStamp } from "./base.mjs";
import { renderContributorsSection } from "./contributors-view.mjs";

export function renderHelpPage(gl, { now = gl.now || Date.now() } = {}) {
  const projectCount = (gl.projects || []).length;
  const terms = [
    ["Project notebook", "All saved notes and history for one project."],
    ["Handoff note", "A short summary written at the end of meaningful work, so the next person can continue."],
    ["Work session", "One recorded piece of work by an assistant."],
    ["Open topic", "Something left unfinished in earlier work that may need follow-up."],
    ["Open items", "Tasks or questions that are still waiting for an answer."],
    ["Active edits", "A helper or person is working on a project folder or branch right now. Avoid editing the same place at the same time."],
    ["Conflict", "Two active edits are using the same folder or branch at the same time."],
    ["OpenCode activity", "Small read-only summaries from the local OpenCode database, such as tracked sessions, tool calls, tokens, cost and checklist progress. No conversation text or credentials are copied into the hub."],
    ["Contributors", "People who contributed to the project's GitHub repository, with a cached photo or initials avatar. The founder is highlighted separately."],
    ["Connections", "Projects linked because they share files, topics, skills, or folders."],
    ["Period Summary", "What got done, what was decided, and what is still open in a week or month."],
    ["Archive", "Hides a project from the main list. No files are deleted, and you can reactivate it later."],
    ["Update", "Refresh project pages and this overview after new notes are added."],
  ];

  const glossaryRows = terms
    .map(([term, meaning]) => `<tr><th scope="row">${esc(term)}</th><td>${esc(meaning)}</td></tr>`)
    .join("\n");

  const body = `
<section class="hero-summary">
  <div class="hub-section-head" style="margin-top:0"><h2>How to use this hub</h2>${nowStamp(now)}</div>
  <p>This hub is a simple overview of all your project notebooks (${projectCount} project(s) right now). It runs on this computer and works offline.</p>
  <ol class="plain-list">
    <li><strong>Start on Home.</strong> "Pick up where you left off" shows the next thing to continue.</li>
    <li><strong>Check "Needs your attention".</strong> These are unfinished topics from earlier work.</li>
    <li><strong>Open a project.</strong> Each project card opens its full notebook, history, and open topics.</li>
    <li><strong>Search everything.</strong> Use Search to find words across work sessions, handoff notes, decisions, and open topics.</li>
    <li><strong>Update when new notes arrive.</strong> Use "Update project pages" to refresh pages that changed. It never deletes anything.</li>
  </ol>
  <div class="action-row" style="margin-top:10px">
    <a class="btn primary" href="index.html">Go to Home</a>
    <a class="btn" href="index.html#projects">See projects</a>
    <a class="btn" href="search.html">Search everything</a>
  </div>
</section>

${renderContributorsSection(gl)}

<div class="two-col">
  <section>
    <h2>Simple view and Advanced view</h2>
    <div class="section-card">
      <p><strong>Simple view</strong> is the default. It keeps only the main pages in the menu: Home, Projects, History, Search, and Help, and hides collapsed technical details.</p>
      <p><strong>Advanced view</strong> adds extra tools for power users: Connections, Decisions, Period Summary, Active Edits, Health, and Archive. Use the <span class="mono">Advanced view</span> button in the top-right corner to switch. Your choice is remembered on this computer.</p>
      <p class="small muted">You can also open a mode directly from the address, for example <span class="mono">?mode=advanced</span>.</p>
      <h4 style="margin-top:14px">Keyboard & quick actions</h4>
      <ul class="plain-list">
        <li><span class="mono">Ctrl/Cmd + K</span> or <span class="mono">/</span> — quick jump to a project, page, or action.</li>
        <li><span class="mono">?</span> — show a short reminder of shortcuts; <span class="mono">Esc</span> closes panels.</li>
        <li>Click any project card or open topic for a <strong>Quick Look</strong> without leaving the page.</li>
        <li>Use the ★ button to pin a project, the pencil to rename it, and Snooze/Done to triage open topics.</li>
      </ul>
    </div>

    <h2>What do the words mean? ${helpTip("Plain-English glossary for every label used in this hub.")}</h2>
    <div class="table-wrap"><table>
      <thead><tr><th>Term</th><th>What it means</th></tr></thead>
      <tbody>${glossaryRows}</tbody>
    </table></div>
  </section>

  <aside>
    <h2>Common questions</h2>
    <div class="section-card">
      <details class="fold" open><summary>Is anything sent to the internet?</summary><p>No. Everything stays on this computer. The pages are local HTML files and work offline. Nothing is uploaded.</p></details>
      <details class="fold"><summary>Will archiving delete my files?</summary><p>No. Archiving only hides a project from the main list. All notes stay in place, and you can reactivate the project at any time.</p></details>
      <details class="fold"><summary>Why does a project say "Folder not found"?</summary><p>The project folder is not available on this computer right now. Its notes are still readable, but automatic page updates for that project are skipped until the folder is available again.</p></details>
      <details class="fold"><summary>How do one-click buttons work?</summary><p>Buttons such as "Update project pages", "Archive", and "Reactivate" work when you open the hub with the local server command <span class="mono">node hub.mjs serve</span>. The server only listens on this computer. If you opened the file directly, the hub will tell you how to start it.</p></details>
      <details class="fold"><summary>Where does "OpenCode activity" come from?</summary><p>When available, the hub reads the local OpenCode database in read-only mode to show small summaries such as tracked sessions, tool calls, tokens, cost and checklist progress. It never reads account credentials and never copies conversations into the hub. If the database or SQLite support is unavailable, the hub keeps working from saved notes alone.</p></details>
      <details class="fold"><summary>Where do the contributor photos come from?</summary><p>They are loaded only when you run <span class="mono">node hub.mjs contributors</span>, using the public GitHub API, and then stored locally so the hub stays offline. The founder and top contributors are shown here; GitHub profile links open only if you click them.</p></details>
      <details class="fold"><summary>How do I rename a project?</summary><p>Add a friendly name in <span class="mono">hub-config.json</span> under <span class="mono">displayNames</span>, for example <span class="mono">{"displayNames":{"my-project-key":"My Project"}}</span>. Run Update afterwards. Without a custom name, the hub builds a readable name from the folder name.</p></details>
      <details class="fold"><summary>What if I only want the simple pages?</summary><p>Keep using Simple view. You can still open Help and Search at any time. Advanced pages remain available when you need them.</p></details>
    </div>
    <div class="callout" style="margin-top:12px"><strong>Privacy:</strong> everything stays on this computer. Nothing is uploaded.</div>
  </aside>
</div>

<details class="tech-details"><summary>Technical details for advanced users</summary><div>
  <p class="small muted">Generated pages live in <span class="mono">$HANDOFF_HOME/views/</span>. Data is kept in <span class="mono">global-ledger.json</span> and settings in <span class="mono">hub-config.json</span>. No CDN or external assets are used.</p>
  <pre>node hub.mjs serve
node hub.mjs update
node hub.mjs build --force
node hub.mjs contributors
node hub.mjs contributors status
node hub.mjs archive &lt;project-key&gt;
node hub.mjs unarchive &lt;project-key&gt;</pre>
  <p class="small muted">The local server listens on 127.0.0.1 only and provides one-click actions for Update, Archive, and Reactivate.</p>
</div></details>`;

  return hubPage({
    page: "help.html",
    title: "Help",
    subtitle: "How to use this hub, what the words mean, and common questions",
    body,
    script: "",
    now,
    gl,
  });
}
