// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 29-12-2026 18:35 | Tipo: criacao | Motivo: Pagina Onboarding com primeiros passos e galeria de estados (v0.3.7) | Antes: so welcome panel na Home | Depois: onboarding.html com passos, estados vazios/offline/inbox-zero/sem resultado/loading e atalhos

// Hub-native first-run guide and empty/offline/state gallery.

import { esc, hubPage } from "./base.mjs";

export function renderOnboardingPage(gl, { now = gl.now || Date.now() } = {}) {
  const projects = (gl.projects || []).length;
  const body = `
<div class="hero-lead-card">
  <div class="lead-kicker">First run</div>
  <h2 class="lead-title" style="margin-top:6px">A local workbench for handoffs</h2>
  <p class="lead-meta">Everything stays on this computer. Open a project, pick up a checkpoint, or capture a quick note; nothing is uploaded.</p>
  <div class="action-row card-actions" style="margin-top:10px">
    <a class="btn primary" href="index.html#projects">Open projects (${projects})</a>
    <a class="btn" href="inbox.html">Open Inbox</a>
    <a class="btn" href="settings.html">Open Settings</a>
    <a class="btn" href="help.html">Read Help</a>
  </div>
</div>
<ol class="sl-list" style="margin:8px 0 14px 20px">
  <li><strong>1. Connect your project stores.</strong> Project notebooks live under <span class="mono">$HANDOFF_HOME</span>; the hub scans them only when you run <span class="mono">node hub.mjs build/update</span>.</li>
  <li><strong>2. Pick up where you left off.</strong> Home shows your next step, Project pages group Overview/Work map/Files/Decisions/Runs, and Session lens collects goal, decisions, files and runtime.</li>
  <li><strong>3. Capture and review loops.</strong> Press <span class="mono">C</span> or <span class="mono">+ Capture</span> to save a quick note, decision, pending item or handoff draft; use Inbox to snooze/dismiss nudges and Settings for launchers and density.</li>
  <li><strong>4. Resume with evidence.</strong> Split <span class="mono">Resume ▾</span> previews/copies launcher commands (never executes external apps); checkpoints and Brief keep the next step, decisions, dead ends and verification commands together.</li>
</ol>
<div class="hub-section-head"><h2>States preview</h2><span class="small muted">Empty, offline, inbox-zero, no results and loading examples</span></div>
<div class="hub-grid">
  <section class="section-card"><h3>Empty hub</h3><div class="empty-state"><p>No projects found yet.</p><p class="small muted">Save a handoff note or run the retro import to create your first project notebook.</p><a class="btn sm" href="help.html">Open Help</a></div></section>
  <section class="section-card"><h3>Offline / file://</h3><div class="empty-state"><p>One-click actions need the local hub.</p><p class="small muted">Start it with <span class="mono">node hub.mjs serve</span>. Static pages still work, with clear fallback messages.</p></div></section>
  <section class="section-card"><h3>Inbox zero</h3><div class="empty-state"><p>No nudges right now.</p><p class="small muted">Dismissed or snoozed nudges stay hidden until restored in Settings.</p><a class="btn sm" href="inbox.html">Open Inbox</a></div></section>
  <section class="section-card"><h3>No search results</h3><div class="empty-state"><p>Nothing matched those filters.</p><p class="small muted">Try a simpler word or clear the filters.</p><div class="suggestion-chips"><span class="filter-chip">Clear filters</span></div></div></section>
  <section class="section-card"><h3>Loading</h3><div class="empty-state"><p>Loading session…</p><p class="small muted">Local data renders immediately; this state covers slow disks or large stores.</p></div></section>
  <section class="section-card"><h3>Offline / no launcher targets</h3><div class="empty-state"><p>No launcher targets enabled.</p><p class="small muted">Set up targets in Settings → Open with; the hub previews and copies commands only.</p><a class="btn sm" href="settings.html">Open Settings</a></div></section>
</div>`;

  return hubPage({
    page: "onboarding.html",
    title: "First run",
    subtitle: "How to start using the local workbench and what every state looks like",
    body,
    now,
    gl,
  });
}
