// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 29-12-2026 17:55 | Tipo: criacao | Motivo: Pagina Settings com aparencia, density, watcher, launchers, nudges, workspace note e agent bridge preview (v0.3.5) | Antes: sem pagina de configuracoes | Depois: settings.html com POST /api/settings e reset de nudges

// Hub-native Settings page: appearance, density, watcher, launchers, nudges, workspace note, agent bridge preview and shortcuts.

import { esc, hubPage, serverNote } from "./base.mjs";

const NUDGE_LABELS = [
  ["decision", "Decision follow-up"],
  ["stale", "Stale pending"],
  ["claim", "Claim expiry"],
  ["drift", "Branch drift"],
  ["unfinished", "Unfinished session"],
];

export function renderSettingsPage(gl, { now = gl.now || Date.now() } = {}) {
  const cfg = gl.config || {};
  const settings = cfg.settings || { density: "comfortable", watcher: "live", autoCloseProposals: true, workspaceNote: "" };
  const nudges = cfg.nudges || { prefs: {}, states: {} };
  const launchers = cfg.launchers || { defaultTarget: "vscode", targets: [] };
  const targets = Array.isArray(launchers.targets) ? launchers.targets : [];
  const openCodeTools = (gl.opencode && gl.opencode.available && Array.isArray(gl.opencode.tools) ? gl.opencode.tools : []).map((t) => t.name).filter(Boolean);
  const previewTools = openCodeTools.length ? openCodeTools.slice(0, 10) : ["hub status", "search", "brief", "session lens", "checkpoint"];

  const launcherRows = targets
    .map((t) => `<div class="cp-field" style="margin-bottom:8px">
      <div class="l">${esc(t.id)} · ${esc(t.kind)}</div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" name="launcher-enabled-${esc(t.id)}"${t.enabled ? " checked" : ""}> Enabled</label>
      <label style="display:grid;gap:3px;margin-top:6px;font-size:11px;color:var(--muted)">Label<input type="text" name="launcher-label-${esc(t.id)}" value="${esc(t.label || t.id)}"></label>
      <label style="display:grid;gap:3px;margin-top:6px;font-size:11px;color:var(--muted)">Template<input type="text" name="launcher-template-${esc(t.id)}" value="${esc(t.template || "")}"></label>
      <label style="display:flex;gap:8px;align-items:center;margin-top:6px;font-size:12px"><input type="radio" name="defaultTarget" value="${esc(t.id)}"${launchers.defaultTarget === t.id ? " checked" : ""}> Default</label>
    </div>`)
    .join("");

  const nudgeChecks = NUDGE_LABELS.map(([key, label]) => `<label style="display:flex;align-items:center;gap:8px;font-size:13px;margin:5px 0"><input type="checkbox" name="nudge-${key}"${nudges.prefs && nudges.prefs[key] !== false ? " checked" : ""}> ${esc(label)}</label>`).join("");

  const body = `
${serverNote()}
<form id="settingsForm" data-settings-form data-targets="${esc(targets.map((t) => t.id).join(","))}">
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Appearance and density</h2></div>
    <p class="small muted" style="margin:4px 0 8px">Theme is toggled from the top bar (light/dark, stored locally).</p>
    <div class="action-row"><button type="button" class="btn" data-settings-theme>Toggle light / dark theme</button></div>
    <div class="cp-form" style="margin-top:10px">
      <label style="display:grid;gap:3px;max-width:260px">Density<select name="density"><option value="comfortable"${settings.density === "comfortable" ? " selected" : ""}>Comfortable</option><option value="compact"${settings.density === "compact" ? " selected" : ""}>Compact</option></select></label>
    </div>
  </section>
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Watcher and proposals</h2></div>
    <div class="cp-form">
      <label style="display:grid;gap:3px;max-width:260px">Watcher<select name="watcher"><option value="live"${settings.watcher === "live" ? " selected" : ""}>Live</option><option value="paused"${settings.watcher === "paused" ? " selected" : ""}>Paused</option></select></label>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" name="autoCloseProposals"${settings.autoCloseProposals ? " checked" : ""}> Auto-close proposals when evidence is present</label>
    </div>
    <p class="small muted" style="margin:6px 0 0">Watcher and auto-close are saved preferences in this local hub; nothing runs in the background unless you start the CLI yourself.</p>
  </section>
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Open with (Resume launchers)</h2><span class="small muted">Preview and copy only — never launches external apps</span></div>
    ${launcherRows || '<p class="small muted">No launcher targets configured.</p>'}
    <p class="small muted" style="margin:6px 0 0">Templates support <span class="mono">{project}</span>, <span class="mono">{relPath}</span>, <span class="mono">{line}</span>, <span class="mono">{sessionId}</span>, <span class="mono">{prompt}</span>, <span class="mono">{projectRoot}</span> and <span class="mono">{absPath}</span>.</p>
  </section>
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Nudges</h2><span class="small muted">Choose which local reminders appear in Inbox</span></div>
    ${nudgeChecks}
    <div class="action-row" style="margin-top:8px"><button type="button" class="btn sm" data-settings-reset-nudges>Restore dismissed and snoozed nudges</button></div>
  </section>
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Agent bridge preview</h2><span class="small muted">Read-only</span></div>
    <p class="small muted" style="margin:4px 0">Preview of the local tools an agent bridge could call. No external agent bridge is connected here.</p>
    <div class="sl-file-grid">${previewTools.map((t) => `<span class="chip mono neutral">${esc(t)}</span>`).join("")}</div>
  </section>
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Local workspace note</h2></div>
    <div class="cp-form"><label style="display:grid;gap:3px">Note for this machine<textarea name="workspaceNote" rows="4" style="width:100%">${esc(settings.workspaceNote || "")}</textarea></label></div>
  </section>
  <section class="section-card">
    <div class="hub-section-head" style="margin-top:0"><h2>Shortcuts</h2></div>
    <ul class="plain-list"><li><span class="mono">Ctrl/Cmd + K</span> or <span class="mono">/</span> — quick jump</li><li><span class="mono">?</span> — shortcut help</li><li><span class="mono">Esc</span> — close the topmost panel</li><li><span class="mono">▶ Resume ▾</span> — launcher preview/copy on project and session lens</li></ul>
  </section>
  <div class="action-row" style="margin:14px 0"><button type="submit" class="btn primary" id="settingsSave">Save settings</button><span class="small muted">Saved to <span class="mono">hub-config.json</span> and rebuilds the hub (needs <span class="mono">node hub.mjs serve</span>).</span></div>
</form>`;

  const script = `
(function () {
  const form = document.getElementById("settingsForm");
  const themeBtn = document.querySelector("[data-settings-theme]");
  if (themeBtn) themeBtn.addEventListener("click", function () { const t = document.getElementById("wbThemeBtn"); if (t) t.click(); });
  const resetBtn = document.querySelector("[data-settings-reset-nudges]");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    if (!canUseServerActions()) { showToast("This action needs the local hub. Start it with: node hub.mjs serve", "", 5200); return; }
    hubPost("/api/settings", { resetNudges: true }).then(function () { showToast("Nudges restored.", "success", 1200); setTimeout(function () { location.reload(); }, 450); }).catch(function (e) { showToast("Could not restore nudges: " + (e && e.message ? e.message : e), "error", 5200); });
  });
  if (!form) return;
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!canUseServerActions()) { showToast("Saving settings needs the local hub. Start it with: node hub.mjs serve", "", 5200); return; }
    const val = function (name) { const el = form.querySelector('[name="' + name + '"]'); return el ? el.value : ""; };
    const checked = function (name) { const el = form.querySelector('[name="' + name + '"]'); return Boolean(el && el.checked); };
    const targetIds = String(form.dataset.targets || "").split(",").filter(Boolean);
    const targets = targetIds.map(function (id) { return { id: id, label: val("launcher-label-" + id), template: val("launcher-template-" + id), enabled: checked("launcher-enabled-" + id), kind: (cfgTargetKind(id)) }; });
    function cfgTargetKind(id) {
      const cfg = getHubConfigData();
      const list = (cfg.launchers && cfg.launchers.targets) || [];
      const t = list.find(function (x) { return x.id === id; });
      return t && t.kind === "command" ? "command" : "uri";
    }
    const defEl = form.querySelector('[name="defaultTarget"]:checked');
    const payload = {
      settings: { density: val("density"), watcher: val("watcher"), autoCloseProposals: checked("autoCloseProposals"), workspaceNote: val("workspaceNote") },
      nudgePrefs: { decision: checked("nudge-decision"), stale: checked("nudge-stale"), claim: checked("nudge-claim"), drift: checked("nudge-drift"), unfinished: checked("nudge-unfinished") },
      launchers: { defaultTarget: defEl ? defEl.value : "vscode", targets: targets },
    };
    const saveBtn = document.getElementById("settingsSave");
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "Saving..."; }
    hubPost("/api/settings", payload).then(function () { showToast("Settings saved.", "success", 1200); setTimeout(function () { location.reload(); }, 450); }).catch(function (e) { if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "Save settings"; } showToast("Could not save settings: " + (e && e.message ? e.message : e), "error", 5200); });
  });
})();`;

  return hubPage({
    page: "settings.html",
    title: "Settings",
    subtitle: "Appearance, launchers, nudges, workspace note and agent bridge preview",
    body,
    script,
    now,
    gl,
  });
}
