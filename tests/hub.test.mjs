// @author Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 18:35 | Tipo: melhoria | Motivo: Cobrir Search avancado, Map impact e Onboarding/states na versao 0.3.7 | Antes: asserts em 0.3.6 e 15 paginas | Depois: asserts em 0.3.7, 17 paginas incl. map/onboarding, operadores/facetas/preview/Load more e novos kinds do indice
// @hist 28-12-2026 11:10 criação — Motivo: Cobertura automatizada do hub global (v1.1.0) (Antes: sem testes do hub → Depois: 24 checagens de build, paginas, incremental, update, archive e HTML) · 28-12-2026 11:44 melhoria — Motivo: Cobertura do hub em ingles simples e acoes locais (v1.2.0) (Antes: asserts em portugues e 9 paginas → Depois: 10 paginas em ingles simples, displayNames, ajuda, chips, acoes e API do servidor local) · 28-12-2026 13:44 melhoria — Motivo: Cobertura do hub interativo artesanal (v1.3.0) (Antes: 10 paginas e APIs update/archive → Depois: 11 paginas com project.html, triagem, pin/rename, History compacto, Search com teclado e servidor com /api/topic e /api/project) · 28-12-2026 14:30 correção — Motivo: Atualizar versao esperada para v1.3.1 (Antes: asserts em 1.3.0 → Depois: asserts em 1.3.1) · 28-12-2026 15:24 melhoria — Motivo: Cobrir timeline clara e enriquecimento OpenCode DB (v1.4.0) (Antes: asserts em 1.3.1 e labels W22 → Depois: asserts em 1.4.0, meses/semanas legiveis e fixture SQLite read-only com fallback) · 28-12-2026 16:00 correção — Motivo: Atualizar asserts para versao 0.1.1 e cobrir motivos do CLI em ingles (Antes: asserts em 1.4.0 → Depois: asserts em 0.1.1 e checagem de mensagens sem portugues) · 28-12-2026 16:30 melhoria — Motivo: Cobrir sync de contribuidores GitHub, cache, avatares e CLI (v0.1.2) (Antes: 28 checagens sem contribuidores → Depois: 29 checagens com servidor mock GitHub e fallback offline) · 28-12-2026 16:46 melhoria — Motivo: Cobrir UI de contribuidores no Help/Home e versao 0.1.3 (Antes: asserts em 0.1.2 → Depois: asserts em 0.1.3, founder/ranking/avatares data URI e fallback de iniciais) · 28-12-2026 17:00 correção — Motivo: Cobrir correcoes de atrito do audit de UX (v0.1.4) (Antes: asserts em 0.1.3 com Only this project e Clear ativo → Depois: asserts em 0.1.4, sem checkbox redundante, empty state de decisions e sync de URL do projeto) · 28-12-2026 17:17 melhoria — Motivo: Cobrir Decisions com JSON compacto, Show more e versao 0.1.5 (Antes: asserts em 0.1.4 → Depois: asserts em 0.1.5 e marcadores de paginacao) · 28-12-2026 17:23 melhoria — Motivo: Cobrir Connections paginada e versao 0.1.6 (Antes: asserts em 0.1.5 → Depois: asserts em 0.1.6, Show more de conexoes e itens compartilhados) · 28-12-2026 17:23 melhoria — Motivo: Cobrir foco de Home/Project e Simple view na versao 0.1.7 (Antes: asserts em 0.1.6 → Depois: asserts em 0.1.7, telemetria recolhida e acoes compactas) · 28-12-2026 17:35 melhoria — Motivo: Cobrir Health/Archive compactos e OpenCode runs na versao 0.1.8 (Antes: asserts em 0.1.7 → Depois: asserts em 0.1.8, healthyProjects, sem coluna Size, digest OpenCode runs) · 28-12-2026 17:35 melhoria — Motivo: Cobrir filtros recolhidos e foco visivel na versao 0.1.9 (Antes: asserts em 0.1.8 → Depois: asserts em 0.1.9, tlMoreFilters e CSS focus-visible/reduced-motion) · 28-12-2026 17:46 melhoria — Motivo: Cobrir consolidacao da versao 0.2.0 (Antes: asserts em 0.1.9 → Depois: asserts em 0.2.0, Search com prompt inicial, Archive paginado e CSS do filter-more) · 28-12-2026 17:51 melhoria — Motivo: Cobrir card-actions e alinhamento de botoes na versao 0.2.1 (Antes: asserts em 0.2.0 → Depois: asserts em 0.2.1, card-actions em Home/Project/Health e archive-actions) · 28-12-2026 18:00 melhoria — Motivo: Cobrir grafo nativo de arquivos por projeto na versao 0.2.2 (Antes: asserts em 0.2.1 → Depois: asserts em 0.2.2, project-file-graphs, Files and graph e fallback vazio) · 28-12-2026 18:15 melhoria — Motivo: Cobrir Copy resume prompt e prioridade da Home na versao 0.2.3 (Antes: asserts em 0.2.2 → Depois: asserts em 0.2.3, botoes de prompt em Home/Project) · 28-12-2026 18:15 melhoria — Motivo: Cobrir arquivos compartilhados em Connections na versao 0.2.4 (Antes: asserts em 0.2.3 → Depois: asserts em 0.2.4 e secao Shared files across projects) · 28-12-2026 18:25 melhoria — Motivo: Cobrir polimento visual workbench na versao 0.2.5 (Antes: asserts em 0.2.4 → Depois: asserts em 0.2.5 e CSS v0.2.5) · 28-12-2026 18:35 melhoria — Motivo: Cobrir acoes de manutencao /api/claim e /api/contributors na versao 0.2.6 (Antes: asserts em 0.2.5 → Depois: asserts em 0.2.6, Mark done e Refresh from GitHub) · 28-12-2026 18:45 melhoria — Motivo: Cobrir QA de acessibilidade (skip link, main, ids unicos) na versao 0.2.7 (Antes: asserts em 0.2.6 → Depois: asserts em 0.2.7, skip link e ids unicos em todas as paginas) · 29-12-2026 12:10 melhoria — Motivo: Cobrir notes-data.js sanitizado, viewer de notas e Work map na versao 0.2.8 (Antes: asserts em 0.2.7 → Depois: asserts em 0.2.8, HTML Markdown seguro, modal global e heatmap/threads/notes do projeto) · 29-12-2026 13:30 melhoria — Motivo: Cobrir shell workbench, tema e abas do projeto na versao 0.2.9 (Antes: asserts em 0.2.8 → Depois: asserts em 0.2.9, rail/topbar/bottom nav, tema e wb-tabs) · 29-12-2026 14:30 melhoria — Motivo: Cobrir tema unico workbench nas views por projeto e h1/footer na versao 0.3.0 (Antes: asserts em 0.2.9 → Depois: asserts em 0.3.0, theme.mjs, h1 unico e view por projeto no shell workbench) · 29-12-2026 16:15 melhoria — Motivo: Cobrir marca C3, favicon data URI e theme-color na versao 0.3.1 (Antes: asserts em 0.3.0 → Depois: asserts em 0.3.1, link rel=icon e marca monocromatica) · 29-12-2026 16:45 melhoria — Motivo: Cobrir Timeline em modos e Session lens na versao 0.3.2 (Antes: asserts em 0.3.1 e 11 paginas → Depois: asserts em 0.3.2, 12 paginas incl. session.html, modos Episodes/Lanes/Threads/Events) · 29-12-2026 17:10 melhoria — Motivo: Cobrir launchers, checkpoints e /api/checkpoint na versao 0.3.3 (Antes: asserts em 0.3.2 → Depois: asserts em 0.3.3, config launchers/checkpoints, launch-menu e POST /api/checkpoint) · 29-12-2026 17:35 melhoria — Motivo: Cobrir Brief, dead ends, supersessao de decisao e bookmarks na versao 0.3.4 (Antes: asserts em 0.3.3 e 12 paginas → Depois: asserts em 0.3.4, 13 paginas incl. brief.html, /api/deadend /api/decision /api/bookmark) · 29-12-2026 17:55 melhoria — Motivo: Cobrir Inbox, Settings, nudges e /api/nudge /api/settings na versao 0.3.5 (Antes: asserts em 0.3.4 e 13 paginas → Depois: asserts em 0.3.5, 15 paginas incl. inbox/settings, APIs de nudge/settings) · 29-12-2026 18:15 melhoria — Motivo: Cobrir Capture composer, auto-draft, Home Focus e /api/capture na versao 0.3.6 (Antes: asserts em 0.3.5 → Depois: asserts em 0.3.6, capture modal/botoes, sinceStrip/Live activity, Draft handoff e POST /api/capture)

// Global hub tests: plain-English pages, data aggregation, incremental build/update, archive,
// local server API and conflicts. Uses temporary stores only.

import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { resolveProject } from "../skills/handoff-notebook-context/scripts/projkey.mjs";
import { createHubServer } from "../skills/handoff-notebook-context/scripts/lib/hubserver.mjs";
import { archiveProject, setBookmark, setCapture, setCheckpoint, setClaimDone, setDeadEnd, setDecisionState, setNudgeState, setProjectSettings, setSettings, setTopicState, statusHub, updateHub } from "../skills/handoff-notebook-context/scripts/hub.mjs";

// Keep the main fixture hermetic: never read the machine's real OpenCode DB here.
process.env.HANDOFF_OPENCODE_DB = "off";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(HERE, "../skills/handoff-notebook-context/scripts");
const HUB = path.join(SCRIPTS, "hub.mjs");
const DAY = 86400000;
const NOW = Date.parse("2026-12-28T15:00:00.000Z");
const PAGES = ["index.html", "project.html", "session.html", "brief.html", "inbox.html", "settings.html", "map.html", "onboarding.html", "timeline.html", "search.html", "relations.html", "decisions.html", "digest.html", "claims.html", "health.html", "archive.html", "help.html"];
const NAV_HREFS = ["index.html", "index.html#projects", "timeline.html", "search.html", "help.html", "relations.html", "decisions.html", "digest.html", "claims.html", "health.html", "archive.html"];

let passed = 0;
function ok(name) {
  passed++;
  console.log(`ok - ${name}`);
}

function runHub(args, opts = {}) {
  const res = spawnSync(process.execPath, [HUB, ...args], {
    encoding: "utf8",
    env: { ...process.env, ...(opts.env || {}) },
    timeout: 180000,
  });
  if (opts.allowFail) return { code: res.status, stdout: res.stdout, stderr: res.stderr };
  if (res.status !== 0) {
    throw new Error(`hub ${args.join(" ")} failed (${res.status})\nstdout: ${res.stdout}\nstderr: ${res.stderr}`);
  }
  return JSON.parse(res.stdout);
}

function runHubAsync(args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [HUB, ...args], {
      env: { ...process.env, ...(opts.env || {}) },
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`hub ${args.join(" ")} timed out\nstdout: ${stdout}\nstderr: ${stderr}`));
    }, 180000);
    child.stdout.on("data", (chunk) => { stdout += chunk.toString(); });
    child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
    child.on("error", (error) => { clearTimeout(timer); reject(error); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0 && !opts.allowFail) {
        reject(new Error(`hub ${args.join(" ")} failed (${code})\nstdout: ${stdout}\nstderr: ${stderr}`));
        return;
      }
      if (opts.allowFail) {
        resolve({ code, stdout, stderr });
        return;
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (error) {
        reject(new Error(`hub ${args.join(" ")} returned invalid JSON: ${error.message}\n${stdout}\n${stderr}`));
      }
    });
  });
}

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function makeProject(base, store, name, opts) {
  const root = path.join(base, "roots", name);
  fs.mkdirSync(root, { recursive: true });
  const project = resolveProject(root);
  const hash = createHash("sha1").update(project.identity).digest("hex").slice(0, 8);
  const key = `${project.repoName}-${hash}`;
  const dir = path.join(store, key);
  fs.mkdirSync(path.join(dir, "retro"), { recursive: true });
  fs.mkdirSync(path.join(dir, "claims"), { recursive: true });
  fs.writeFileSync(path.join(dir, "project.txt"), JSON.stringify({ key, identity: project.identity, roots: [root] }, null, 2));
  const sid = `ses_${name}`;
  const noteFile = `2026-11-01-1000-${name}.md`;
  fs.writeFileSync(path.join(dir, "retro", noteFile), `# Retro ${name}\n`);
  const sessions = {
    [sid]: {
      id: sid,
      parentId: null,
      title: `Fix ${name} feature`,
      created: opts.created,
      updated: opts.created,
      archived: false,
      outcome: opts.sessionStatus === "done" ? "done" : "unknown",
      status: opts.sessionStatus,
      agent: "coder",
      goal: `Goal for ${name}`,
      summary: `Summary for ${name} with shared file src/shared.js${name === "alpha" ? " at C:\\Users\\Test\\secret\\file.js" : ""}`,
      decisions: opts.decisions || [],
      pending: opts.pending || [],
      filesTouched: (opts.files || []).map((p) => ({ path: p })),
      areas: opts.themes || ["code"],
      skills: ["handoff-notebook-context"],
      noteFile,
    },
  };
  if (opts.child) {
    const cid = `ses_${name}_child`;
    sessions[cid] = {
      ...sessions[sid],
      id: cid,
      parentId: sid,
      title: `Subtask for ${name}`,
      status: "blocked",
      created: opts.created + 1000,
      updated: opts.created + 1000,
      noteFile: null,
      decisions: [],
      pending: [`Subtask pending for ${name}`],
    };
  }
  fs.writeFileSync(path.join(dir, "ledger.json"), JSON.stringify({ version: 1, project: { key, identity: project.identity }, generatedAt: opts.created, updatedAt: opts.created, sessions }, null, 2));
  if (opts.manual) {
    fs.writeFileSync(
      path.join(dir, opts.manual.file),
      [
        `# Handoff — ${opts.manual.title}`,
        "",
        `- Date: ${opts.manual.date || "2026-12-27 10:00 (GMT-3)"}`,
        `- Project: ${key} | ${name}`,
        "- Status: done",
        `- Source session: ${sid}`,
        "",
        "## Goal",
        opts.manual.goal || `Ship ${name}`,
        "",
        "## Summary",
        `Manual summary for ${name}`,
        "",
        "## Decisions",
        `- Manual decision for ${name}`,
        "",
        "## Pending",
        `- Manual pending for ${name}`,
        "",
        "## Touched Artifacts",
        "- Files: `docs/guide.md`, `src/shared.js`",
        "",
        "## Notes",
        "Raw <script>alert('x')</script> must stay text at C:\\Users\\Test\\secret\\file.js.",
        "Bad [link](javascript:alert(1)) and good [guide](docs/guide.md).",
        "",
      ].join("\n")
    );
  }
  for (const claim of opts.claims || []) {
    fs.writeFileSync(path.join(dir, "claims", `${claim.session_id}-abc.json`), JSON.stringify(claim, null, 2));
  }
  return { root, key, dir };
}

function createFixture() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "hub-test-"));
  const store = path.join(base, "handoffs");
  fs.mkdirSync(path.join(store, "views"), { recursive: true });
  const shared = path.join(base, "shared-worktree");
  fs.mkdirSync(shared, { recursive: true });
  const recent = NOW - 2 * DAY;
  const old = NOW - 60 * DAY;
  const alpha = makeProject(base, store, "alpha", {
    created: recent,
    sessionStatus: "in progress",
    decisions: ["Use Phinx for schema"],
    pending: ["Add tests"],
    files: ["src/shared.js", "src/alpha.js"],
    manual: { file: "2026-12-27-1000-alpha-handoff.md", title: "Alpha handoff", goal: "Ship alpha" },
    claims: [
      { session_id: "ses_alpha_claim", task: "Alpha task", branch: "feat/alpha", worktree: shared, status: "active", created_at: "2026-12-27T10:00:00.000Z", updated_at: "2026-12-27T10:00:00.000Z", expires_at: "2026-12-30T10:00:00.000Z" },
    ],
  });
  const beta = makeProject(base, store, "beta", {
    created: old,
    sessionStatus: "blocked",
    decisions: ["Use legacy MySQL 8.0"],
    pending: ["Migrate later"],
    files: ["src/shared.js", "src/beta.js"],
    claims: [
      { session_id: "ses_beta_claim", task: "Beta task", branch: "feat/beta", worktree: shared, status: "active", created_at: "2026-11-01T10:00:00.000Z", updated_at: "2026-11-01T10:00:00.000Z", expires_at: "2026-12-30T10:00:00.000Z" },
    ],
  });
  const gamma = makeProject(base, store, "gamma", {
    created: NOW - 100 * DAY,
    sessionStatus: "done",
    files: ["docs/guide.md"],
    claims: [
      { session_id: "ses_gamma_claim", task: "Gamma done", branch: "main", worktree: shared, status: "done", created_at: "2026-09-01T10:00:00.000Z", updated_at: "2026-09-02T10:00:00.000Z", expires_at: "2026-09-03T10:00:00.000Z" },
    ],
  });
  const delta = makeProject(base, store, "delta", {
    created: NOW - 1 * DAY,
    sessionStatus: "done",
    decisions: ["Use shared util"],
    pending: [],
    files: ["src/shared.js"],
    child: true,
    claims: [
      { session_id: "ses_delta_claim", task: "Delta expired", branch: "feat/delta", worktree: shared, status: "active", created_at: "2026-11-20T10:00:00.000Z", updated_at: "2026-11-20T10:00:00.000Z", expires_at: "2026-12-01T10:00:00.000Z" },
    ],
  });
  fs.writeFileSync(
    path.join(store, "hub-config.json"),
    JSON.stringify({ archived: [gamma.key], pausedAfterDays: 14, archiveSuggestDays: 30, displayNames: { [alpha.key]: "Alpha Project" } }, null, 2)
  );
  return { base, store, shared, alpha, beta, gamma, delta };
}

// --- Main fixture ---
const fx = createFixture();
const { store } = fx;

const first = runHub(["build", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(first.changed, true);
assert.equal(first.skipped, false);
assert.deepEqual(PAGES.concat("notes-data.js", "global-ledger.json").sort(), [...first.written].sort());
assert.deepEqual(first.rescanned.slice().sort(), [fx.alpha.key, fx.beta.key, fx.gamma.key, fx.delta.key].sort());
assert.equal(first.reused.length, 0);
assert.equal(first.totals.projects, 4);
assert.equal(first.totals.active, 2);
assert.equal(first.totals.paused, 1);
assert.equal(first.totals.archived, 1);
assert.equal(first.totals.sessions, 5);
assert.equal(first.totals.roots, 4);
assert.equal(first.totals.subagents, 1);
assert.equal(first.totals.manualNotes, 1);
assert.equal(first.totals.decisions, 4);
assert.equal(first.totals.claimsOpen, 2);
assert.equal(first.totals.claimsExpired, 1);
assert.equal(first.totals.claimsDone, 1);
assert.equal(first.totals.conflicts, 1);
assert.equal(first.config.displayNames[fx.alpha.key], "Alpha Project");
assert.deepEqual(first.config.pinned, []);
assert.deepEqual(first.config.topicStates, {});
ok("build writes all 17 pages + notes-data.js + global-ledger.json and classifies projects");

for (const page of PAGES) {
  const file = path.join(store, "views", page);
  assert.ok(fs.existsSync(file), `missing ${page}`);
  assert.ok(fs.statSync(file).size > 2000, `${page} too small`);
  const html = read(file);
  assert.ok(html.startsWith("<!doctype html>"), `${page} doctype`);
  assert.ok(html.includes('lang="en"'), `${page} lang`);
  assert.ok(html.includes("data-hub-mode"), `${page} mode bootstrap`);
  assert.ok(html.includes("hubModeToggle"), `${page} mode toggle`);
  assert.ok(html.includes("nav-advanced"), `${page} advanced nav class`);
  assert.ok(html.includes("hubPalette"), `${page} command palette`);
  assert.ok(html.includes("peekPanel"), `${page} quick look panel`);
  assert.ok(html.includes('id="noteModal"'), `${page} note viewer modal`);
  assert.ok(html.includes('id="noteBody"'), `${page} note viewer body`);
  assert.ok(html.includes('id="noteClose"'), `${page} note viewer close`);
  assert.ok(html.includes("notes-data.js"), `${page} lazy notes loader`);
  assert.ok(html.includes("openHubNoteFromHref"), `${page} note link interceptor`);
  assert.ok(html.includes('class="wb-rail"'), `${page} workbench rail`);
  assert.ok(html.includes('class="wb-topbar"'), `${page} workbench topbar`);
  assert.ok(html.includes('class="wb-bottom-nav"'), `${page} mobile bottom nav`);
  assert.ok(html.includes('id="wbCmdBtn"'), `${page} topbar search button`);
  assert.ok(html.includes('id="wbThemeBtn"'), `${page} theme toggle`);
  assert.ok(html.includes('id="wbMenuBtn"'), `${page} mobile menu button`);
  assert.ok(html.includes('id="wbCaptureBtn"'), `${page} capture button`);
  assert.ok(html.includes('id="wbBottomCapture"'), `${page} mobile capture button`);
  assert.ok(html.includes('id="captureModal"'), `${page} capture modal`);
  assert.ok(html.includes('id="captureText"'), `${page} capture text`);
  assert.ok(html.includes("hubTheme"), `${page} theme bootstrap`);
  assert.ok(html.includes('class="skip-link" href="#main-content"'), `${page} skip link`);
  assert.ok(html.includes('<main id="main-content" tabindex="-1">'), `${page} main landmark`);
  assert.ok(html.includes('class="wb-page-head"'), `${page} page head`);
  assert.ok(html.includes('class="wb-page-title"'), `${page} page title`);
  assert.ok(html.includes("min-height: 100vh; display: flex; flex-direction: column;"), `${page} footer flex layout`);
  assert.ok(html.includes("--accent: #1f4fd8"), `${page} shared theme token`);
  assert.ok(!html.includes("--accent: #0f766e"), `${page} no legacy teal token`);
  assert.ok(html.includes('rel="icon" type="image/svg+xml" href="data:image/svg+xml,'), `${page} inline svg favicon`);
  assert.ok(html.includes('name="theme-color" content="#12191f"'), `${page} theme-color`);
  assert.ok(html.includes('class="wb-brand-mark"') && html.includes("M4 7h10"), `${page} C3 brand mark`);
  assert.ok(!html.includes("wb-brand-sub"), `${page} no workbench subtitle`);
  const markup = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  const h1s = [...markup.matchAll(/<h1[\s>]/g)];
  assert.equal(h1s.length, 1, `${page} should have exactly one h1`);
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, `${page} duplicate ids: ${ids.filter((x, i) => ids.indexOf(x) !== i).slice(0, 4).join(",")}`);
  assert.ok(html.includes("Everything stays on this computer. Nothing is uploaded."), `${page} privacy footer`);
  assert.ok(html.includes("Plain-English local pages"), `${page} simple footer`);
  assert.ok(!/<script[^>]+src=/i.test(html), `${page} has external script`);
  assert.ok(!/<link[^>]+href=["']https?:/i.test(html), `${page} has external link`);
  assert.ok(!html.includes(fx.base), `${page} leaks absolute temp path`);
  assert.ok(html.includes("hub.mjs"), `${page} footer mentions hub`);
  for (const href of NAV_HREFS) {
    assert.ok(html.includes(`href="${href}"`), `${page} nav ${href}`);
  }
}
ok("all 17 hub pages are plain-English, self-contained and free of absolute temp paths");

const notesFile = path.join(store, "views", "notes-data.js");
assert.ok(fs.existsSync(notesFile), "missing notes-data.js");
const notesSource = read(notesFile);
assert.ok(notesSource.includes("window.HUB_NOTES = "), "notes-data defines window.HUB_NOTES");
const notesWindow = {};
new Function("window", notesSource)(notesWindow);
const hubNotes = notesWindow.HUB_NOTES || {};
const manualNoteKey = `${fx.alpha.key}/2026-12-27-1000-alpha-handoff.md`;
const retroNoteKey = `${fx.alpha.key}/retro/2026-11-01-1000-alpha.md`;
assert.ok(hubNotes[manualNoteKey], "manual note payload");
assert.ok(hubNotes[retroNoteKey], "retro note payload");
assert.equal(hubNotes[manualNoteKey].kind, "manual");
assert.equal(hubNotes[retroNoteKey].kind, "retro");
assert.ok(hubNotes[manualNoteKey].html.includes("<h2>Goal</h2>"));
assert.ok(hubNotes[manualNoteKey].html.includes("&lt;script&gt;alert("), "raw HTML is escaped");
assert.ok(!hubNotes[manualNoteKey].html.includes("<script>"), "no raw script tag in note HTML");
assert.ok(!/href="javascript:/i.test(hubNotes[manualNoteKey].html), "javascript: links are dropped");
assert.ok(hubNotes[manualNoteKey].html.includes('data-note-link="1"'), "relative md links marked for viewer");
assert.ok(hubNotes[manualNoteKey].html.includes("…/file.js"), "absolute paths scrubbed from note HTML");
assert.ok(!notesSource.includes("C:\\Users\\Test"), "notes-data has no absolute local paths");
assert.ok(!notesSource.includes(fx.base), "notes-data has no temp store path");
ok("notes-data.js embeds sanitized Markdown HTML for manual and retro notes without leaking paths");

const ledger = JSON.parse(read(path.join(store, "global-ledger.json")));
assert.equal(ledger.version, 6);
assert.equal(ledger.appVersion, "0.3.7");
assert.equal(ledger.opencode.available, false);
assert.ok(ledger.opencode.reason);
assert.equal(ledger.config.archived.length, 1);
assert.equal(ledger.config.displayNames[fx.alpha.key], "Alpha Project");
assert.equal(ledger.projectNames[fx.alpha.key], "Alpha Project");
assert.equal(ledger.projectNames[fx.beta.key], "Beta");
assert.equal(ledger.projects.find((p) => p.key === fx.alpha.key).status, "active");
assert.equal(ledger.projects.find((p) => p.key === fx.beta.key).status, "paused");
assert.equal(ledger.projects.find((p) => p.key === fx.gamma.key).status, "archived");
assert.ok(ledger.threads.length >= 1);
assert.equal(ledger.claims.filter((c) => c.state === "open").length, 2);
assert.equal(ledger.claims.filter((c) => c.state === "expired").length, 1);
assert.equal(ledger.claims.filter((c) => c.state === "done").length, 1);
assert.equal(ledger.conflictGroups.length, 1);
assert.equal(ledger.conflictGroups[0].type, "same_worktree");
assert.ok(ledger.relations.edges.length >= 1);
const sharedFile = ledger.relations.sharedItems.find((i) => i.type === "file" && i.name === "src/shared.js");
assert.ok(sharedFile, "shared file relation");
assert.deepEqual(sharedFile.projects.slice().sort(), [fx.alpha.key, fx.beta.key, fx.delta.key].sort());
assert.ok(ledger.health.stores.every((s) => s.viewsMissing === "all"));
assert.ok(ledger.health.stores.every((s) => s.name));
assert.ok(ledger.health.stores.some((s) => s.issues.some((i) => i.text === "Project pages have not been generated yet.")));
assert.equal(ledger.archive.totals.candidates > 0, true);
ok("global-ledger has readable project names, plain-English health and search-ready data");

const indexHtml = read(path.join(store, "views", "index.html"));
assert.ok(indexHtml.includes("What should I pick up next?"));
assert.ok(indexHtml.includes("Pick up where you left off"));
assert.ok(indexHtml.includes("Needs your attention"));
assert.ok(indexHtml.includes("Ready to pick up"));
assert.ok(indexHtml.includes("Waiting"));
assert.ok(indexHtml.includes("No follow-up yet"));
assert.ok(indexHtml.includes("Changed in the last 7 days"));
assert.ok(indexHtml.includes("Projects with open items"));
assert.ok(indexHtml.includes("At a glance"));
assert.ok(indexHtml.includes("Start here"));
assert.ok(indexHtml.includes("Alpha Project"));
assert.ok(indexHtml.includes("Active"));
assert.ok(indexHtml.includes("No activity for"));
assert.ok(indexHtml.includes("Archived"));
assert.ok(indexHtml.includes("Last work"));
assert.ok(indexHtml.includes("Ship alpha"));
assert.ok(indexHtml.includes("Copy summary"));
assert.ok(indexHtml.includes("Copy resume prompt"));
assert.ok(indexHtml.includes("Continue work on"));
assert.ok(indexHtml.includes("Print overview"));
assert.ok(indexHtml.includes("Update project pages"));
assert.ok(indexHtml.includes('data-action="update"'));
assert.ok(indexHtml.includes("details.tech-details"));
assert.ok(indexHtml.includes('class="btn sm primary" data-action="update"'));
assert.ok(indexHtml.includes('class="actions card-actions"'));
assert.ok(indexHtml.includes(".card-actions"));
assert.ok(indexHtml.includes("v0.2.5 workbench polish"));
assert.ok(indexHtml.includes('data-action="topic-snooze"'));
assert.ok(indexHtml.includes('data-action="topic-done"'));
assert.ok(indexHtml.includes('data-action="rename"'));
assert.ok(indexHtml.includes('data-action="pin"') || indexHtml.includes('data-action="unpin"'));
assert.ok(indexHtml.includes("data-peek="));
assert.ok(indexHtml.includes("sparkline"));
assert.ok(indexHtml.includes("project.html?key="));
assert.ok(indexHtml.includes('class="project-group"'));
assert.ok(indexHtml.includes("2 days ago"));
assert.ok(indexHtml.includes("<time datetime="));
assert.ok(indexHtml.includes("statusFilter"));
assert.ok(indexHtml.includes("projectFilter"));
assert.ok(indexHtml.includes('id="tagFilter"'));
assert.ok(indexHtml.includes("projectFilterChips"));
assert.ok(indexHtml.includes("welcomePanel"));
assert.ok(indexHtml.includes("welcomeDismiss"));
assert.ok(indexHtml.includes('id="sinceStrip"'));
assert.ok(indexHtml.includes('id="home-activity"'));
assert.ok(indexHtml.includes("Live activity"));
assert.ok(indexHtml.includes("Inbox ·"));
assert.ok(indexHtml.includes("Since your last visit") || indexHtml.includes("Last 7 days"));
assert.ok(indexHtml.includes('href="onboarding.html"'));
assert.ok(indexHtml.includes("Ctrl/Cmd + K"));
assert.ok(!indexHtml.includes("Visão do dia"));
assert.ok(!indexHtml.includes("Precisa da sua atenção"));
assert.ok(!indexHtml.includes("Copiar briefing"));
ok("Home is editorial, supports triage/peek/pin/rename and groups readable project cards");

const projectHtml = read(path.join(store, "views", "project.html"));
assert.ok(projectHtml.includes("data-project-view="));
assert.ok(projectHtml.includes("Alpha Project"));
assert.ok(projectHtml.includes("Open History"));
assert.ok(projectHtml.includes("Open topics"));
assert.ok(projectHtml.includes("Recent work"));
assert.ok(projectHtml.includes("Technical details"));
assert.ok(projectHtml.includes("Files and graph"));
assert.ok(projectHtml.includes('id="project-file-graphs"'));
assert.ok(projectHtml.includes('data-file-graph="'));
assert.ok(projectHtml.includes('id="files-'));
assert.ok(projectHtml.includes('"src/shared.js"'));
assert.ok(projectHtml.includes("Hot files"));
assert.ok(projectHtml.includes("Work map"));
assert.ok(projectHtml.includes('data-workmap="'));
assert.ok(projectHtml.includes('id="workmap-'));
assert.ok(projectHtml.includes("wm-heatmap"));
assert.ok(projectHtml.includes("wm-cell"));
assert.ok(projectHtml.includes("Activity · last 12 weeks"));
assert.ok(projectHtml.includes("Ready to pick up"));
assert.ok(projectHtml.includes("No follow-up yet"));
assert.ok(projectHtml.includes("Recent handoff notes"));
assert.ok(projectHtml.includes("digest.html?period="));
assert.ok(projectHtml.includes("Open note"));
assert.ok(!projectHtml.includes("Open raw note"));
assert.ok(projectHtml.includes("wb-tabs"));
assert.ok(projectHtml.includes('data-wb-tab="overview"'));
assert.ok(projectHtml.includes('data-wb-tab="workmap"'));
assert.ok(projectHtml.includes('data-wb-tab="files"'));
assert.ok(projectHtml.includes('data-wb-tab="decisions"'));
assert.ok(projectHtml.includes('data-wb-tab="runs"'));
assert.ok(projectHtml.includes('data-wb-panel="overview"'));
assert.ok(projectHtml.includes('data-wb-panel="workmap"'));
assert.ok(projectHtml.includes('data-wb-panel="files"'));
assert.ok(projectHtml.includes('aria-controls="wb-panel-files-'));
assert.ok(projectHtml.includes('aria-labelledby="wb-tab-files-'));
assert.ok(projectHtml.includes("function setTab"));
assert.ok(projectHtml.includes('setParam("tab"'));
assert.ok(projectHtml.includes('class="action-row card-actions"'));
assert.ok(projectHtml.includes("Copy resume prompt"));
assert.ok(projectHtml.includes("Continue work on"));
assert.ok(projectHtml.includes('<summary class="btn">More</summary>'));
assert.ok(projectHtml.includes("projectPicker"));
assert.ok(projectHtml.includes('setParam("key", select.value)'));
assert.ok(projectHtml.includes('id="topics-'));
assert.ok(projectHtml.includes('location.hash === "#topics"'));
assert.ok(projectHtml.includes('data-action="rename"'));
assert.ok(projectHtml.includes('data-action="pin"') || projectHtml.includes('data-action="unpin"'));
ok("project.html gives a hub-native English project view for every project");

const sessionHtml = read(path.join(store, "views", "session.html"));
assert.ok(sessionHtml.includes("Session lens"));
assert.ok(sessionHtml.includes('id="session-data"'));
assert.ok(sessionHtml.includes("sl-session-picker"));
assert.ok(sessionHtml.includes("Fix alpha feature"));
assert.ok(sessionHtml.includes("Alpha Project"));
assert.ok(sessionHtml.includes("session.html?project="));
assert.ok(sessionHtml.includes("Runtime and checklists"));
assert.ok(sessionHtml.includes("Handoff note"));
assert.ok(sessionHtml.includes("Related thread"));
assert.ok(sessionHtml.includes("Subtask sessions"));
assert.ok(sessionHtml.includes("Open note"));
assert.ok(projectHtml.includes("Open session lens"));
assert.ok(projectHtml.includes("launch-menu"));
assert.ok(projectHtml.includes('data-launch-target="vscode"'));
assert.ok(projectHtml.includes("Resume"));
assert.ok(projectHtml.includes("checkpoint-panel"));
assert.ok(projectHtml.includes('id="hub-config-data"'));
assert.ok(sessionHtml.includes("launch-menu"));
assert.ok(sessionHtml.includes("checkpoint-panel"));
assert.ok(sessionHtml.includes("data-checkpoint-save"));
assert.ok(sessionHtml.includes("Bookmarks"));
assert.ok(sessionHtml.includes("data-bookmark-form"));
assert.ok(sessionHtml.includes("Copy context pack"));
assert.ok(sessionHtml.includes("Brief me"));
assert.ok(sessionHtml.includes("data-draft-handoff"));
assert.ok(sessionHtml.includes("Draft handoff"));
ok("session.html renders the session lens with real session data, runtime, files, thread, bookmarks and note actions");

const briefHtml = read(path.join(store, "views", "brief.html"));
assert.ok(briefHtml.includes("Pre-flight brief"));
assert.ok(briefHtml.includes('id="brief-data"'));
assert.ok(briefHtml.includes("Risks and dead ends"));
assert.ok(briefHtml.includes("data-deadend-form"));
assert.ok(briefHtml.includes("data-decision-supersede"));
assert.ok(briefHtml.includes("Copy context pack"));
assert.ok(briefHtml.includes("Verification commands"));
assert.ok(briefHtml.includes("Resume checkpoint"));
assert.ok(briefHtml.includes("Fix alpha feature"));
assert.ok(projectHtml.includes("Brief me"));
ok("brief.html renders the pre-flight dossier with dead ends, decisions, sessions, loops, files and context pack");

const inboxHtml = read(path.join(store, "views", "inbox.html"));
assert.ok(inboxHtml.includes("Nudges"));
assert.ok(inboxHtml.includes("Stale topics to review"));
assert.ok(inboxHtml.includes("Active edits"));
assert.ok(inboxHtml.includes("Health and hygiene"));
assert.ok(inboxHtml.includes("Recently resolved"));
assert.ok(inboxHtml.includes('data-action="nudge-snooze"') || inboxHtml.includes("No nudges right now"));
assert.ok(inboxHtml.includes("Decision follow-up") || inboxHtml.includes("No nudges right now") || inboxHtml.includes("Stale pending"));
const settingsHtml = read(path.join(store, "views", "settings.html"));
assert.ok(settingsHtml.includes("Decision follow-up"));
assert.ok(settingsHtml.includes("Appearance and density"));
assert.ok(settingsHtml.includes("Open with (Resume launchers)"));
assert.ok(settingsHtml.includes("Agent bridge preview"));
assert.ok(settingsHtml.includes("Local workspace note"));
assert.ok(settingsHtml.includes("data-settings-form"));
assert.ok(settingsHtml.includes("launcher-enabled-vscode"));
assert.ok(settingsHtml.includes("nudge-decision"));
assert.ok(indexHtml.includes('href="inbox.html"'));
assert.ok(indexHtml.includes('href="settings.html"'));
ok("inbox.html lists nudges/stale topics/claims and settings.html exposes preferences, launchers, nudges and bridge preview");

const mapHtml = read(path.join(store, "views", "map.html"));
assert.ok(mapHtml.includes("Impact map"));
assert.ok(mapHtml.includes('id="map-data"'));
assert.ok(mapHtml.includes("Active only"));
assert.ok(mapHtml.includes("Brief me"));
assert.ok(mapHtml.includes("Open Files graph"));
assert.ok(mapHtml.includes("Projects in motion"));
const onboardingHtml = read(path.join(store, "views", "onboarding.html"));
assert.ok(onboardingHtml.includes("First run"));
assert.ok(onboardingHtml.includes("States preview"));
assert.ok(onboardingHtml.includes("Empty hub"));
assert.ok(onboardingHtml.includes("Inbox zero"));
assert.ok(onboardingHtml.includes("No search results"));
assert.ok(onboardingHtml.includes("Loading"));
ok("map.html shows file/project impact with filters and onboarding.html previews first run and states");

const timelineHtml = read(path.join(store, "views", "timeline.html"));
assert.ok(timelineHtml.includes("<svg"));
assert.ok(timelineHtml.includes("Work over time by project"));
assert.ok(timelineHtml.includes("Work by month and project"));
assert.ok(timelineHtml.includes("Work by week and project"));
assert.ok(timelineHtml.includes("Each bar is one calendar month"));
assert.ok(timelineHtml.includes("Dec 2026"));
assert.ok(timelineHtml.includes("timeline.html?month="));
assert.ok(timelineHtml.includes("granularity=week"));
assert.ok(!/>W\d\d<\/text>/.test(timelineHtml), "timeline does not show bare W22 labels");
assert.ok(timelineHtml.includes("tlGranularity"));
assert.ok(timelineHtml.includes("tlMoreFilters"));
assert.ok(timelineHtml.includes("More filters"));
assert.ok(timelineHtml.includes(".filter-more:not([open])"));
assert.ok(timelineHtml.includes(":focus-visible"));
assert.ok(timelineHtml.includes("prefers-reduced-motion"));
assert.ok(timelineHtml.includes("tlMonth"));
assert.ok(timelineHtml.includes("tlProject"));
assert.ok(timelineHtml.includes("tlWeek"));
assert.ok(timelineHtml.includes("tlKind"));
assert.ok(timelineHtml.includes("tlStatus"));
assert.ok(timelineHtml.includes("tlPeriod"));
assert.ok(timelineHtml.includes("tlQ"));
assert.ok(timelineHtml.includes("tlHideSubtasks"));
assert.ok(timelineHtml.includes("tlCompact"));
assert.ok(timelineHtml.includes("tlChips"));
assert.ok(timelineHtml.includes('id="tlClear" disabled'));
assert.ok(timelineHtml.includes('id="timeline-events"'));
assert.ok(timelineHtml.includes('id="timeline-threads"'));
assert.ok(timelineHtml.includes("tl-modes"));
assert.ok(timelineHtml.includes('data-tl-mode="episodes"'));
assert.ok(timelineHtml.includes('data-tl-mode="lanes"'));
assert.ok(timelineHtml.includes('data-tl-mode="threads"'));
assert.ok(timelineHtml.includes('data-tl-mode="events"'));
assert.ok(timelineHtml.includes("episodeHtml"));
assert.ok(timelineHtml.includes("lanesHtml"));
assert.ok(timelineHtml.includes("threadsHtml"));
assert.ok(timelineHtml.includes("Session lens"));
assert.ok(timelineHtml.includes("Fix alpha feature"));
assert.ok(timelineHtml.includes("Alpha handoff"));
assert.ok(timelineHtml.includes("Subtask"));
assert.ok(timelineHtml.includes("Show more"));
assert.ok(timelineHtml.includes("2 days ago"));
assert.ok(!timelineHtml.includes("C:\\Users\\Test"), "timeline scrubs local absolute paths");
assert.ok(timelineHtml.includes("…/file.js"));
assert.ok(!timelineHtml.includes("Atividade semanal por projeto"));
assert.ok(!timelineHtml.includes("Subagente"));
ok("History uses compact client rendering, Episodes/Lanes/Threads/Events modes and date-range controls");

const searchHtml = read(path.join(store, "views", "search.html"));
assert.ok(searchHtml.includes('id="search-index"'));
assert.ok(searchHtml.includes("Fix alpha feature"));
assert.ok(searchHtml.includes("Manual decision for alpha"));
assert.ok(searchHtml.includes("Use Phinx for schema"));
assert.ok(searchHtml.includes('"kind":"Work session"'));
assert.ok(searchHtml.includes('"kind":"Handoff note"'));
assert.ok(searchHtml.includes('"kind":"Decision"'));
assert.ok(searchHtml.includes('"projectName":"Alpha Project"'));
assert.ok(!searchHtml.includes('"kind":"Sessão"'));
assert.ok(searchHtml.includes("searchKind"));
assert.ok(searchHtml.includes("searchProject"));
assert.ok(!searchHtml.includes("searchOnlyProject"));
assert.ok(searchHtml.includes("searchChips"));
assert.ok(searchHtml.includes("recentSearches"));
assert.ok(searchHtml.includes("data-suggest"));
assert.ok(searchHtml.includes("<mark>"));
assert.ok(searchHtml.includes("Try: invoice, login error, phinx"));
assert.ok(searchHtml.includes("Start typing to search"));
assert.ok(searchHtml.includes("searchFacets"));
assert.ok(searchHtml.includes("project:"));
assert.ok(searchHtml.includes("type:"));
assert.ok(searchHtml.includes("branch:"));
assert.ok(searchHtml.includes("is:dead-end"));
assert.ok(searchHtml.includes("is:stale"));
assert.ok(searchHtml.includes("Load more"));
assert.ok(searchHtml.includes('"kind":"File"'));
assert.ok(searchHtml.includes('"kind":"Active edit"'));
assert.ok(searchHtml.includes('"branch":'));
ok("Search embeds the plain-English index with highlight, keyboard, recent searches and suggestions");

const relationsHtml = read(path.join(store, "views", "relations.html"));
assert.ok(relationsHtml.includes("How projects are connected"));
assert.ok(relationsHtml.includes("Projects are linked because they share files, topics, or folders."));
assert.ok(relationsHtml.includes("Thicker line = more in common"));
assert.ok(relationsHtml.includes("What these projects share"));
assert.ok(relationsHtml.includes("<svg"));
assert.ok(relationsHtml.includes("src/shared.js"));
assert.ok(relationsHtml.includes("Alpha Project"));
assert.ok(relationsHtml.includes("relProject"));
assert.ok(relationsHtml.includes("relType"));
assert.ok(relationsHtml.includes("relQ"));
assert.ok(relationsHtml.includes("relChips"));
assert.ok(relationsHtml.includes('id="relClear" disabled'));
assert.ok(relationsHtml.includes('id="edgeMore"'));
assert.ok(relationsHtml.includes('id="sharedMore"'));
assert.ok(relationsHtml.includes("Shared files across projects"));
assert.ok(relationsHtml.includes('class="hot-file"'));
assert.ok(relationsHtml.includes("data-peek="));
assert.ok(relationsHtml.includes("mouseenter"));
assert.ok(!relationsHtml.includes("Mapa de relações entre projetos"));
ok("Connections is explorable with hover, quick look and type filter");

const decisionsHtml = read(path.join(store, "views", "decisions.html"));
assert.ok(decisionsHtml.includes("Use Phinx for schema"));
assert.ok(decisionsHtml.includes("Manual decision for alpha"));
assert.ok(decisionsHtml.includes("Use legacy MySQL 8.0"));
assert.ok(decisionsHtml.includes("Search decisions"));
assert.ok(decisionsHtml.includes("Open note"));
assert.ok(decisionsHtml.includes("decProject"));
assert.ok(decisionsHtml.includes("decPeriod"));
assert.ok(decisionsHtml.includes("decQ"));
assert.ok(decisionsHtml.includes("decChips"));
assert.ok(decisionsHtml.includes('id="decEmpty"'));
assert.ok(decisionsHtml.includes('id="decClear" disabled'));
assert.ok(decisionsHtml.includes('id="decisions-data"'));
assert.ok(decisionsHtml.includes('id="decMore"'));
assert.ok(decisionsHtml.includes('"page":30'));
assert.ok(decisionsHtml.includes("Alpha Project"));
assert.ok(decisionsHtml.includes('data-peek-kind="decision"'));
assert.ok(decisionsHtml.includes("2 days ago"));
ok("Decisions lists plain-English decisions with filters, chips and quick look");

const digestHtml = read(path.join(store, "views", "digest.html"));
assert.ok(digestHtml.includes("data-period-view="));
assert.ok(digestHtml.includes("periodSelect"));
assert.ok(digestHtml.includes("By project"));
assert.ok(digestHtml.includes("Completed work"));
assert.ok(digestHtml.includes("Decisions"));
assert.ok(digestHtml.includes("Open items"));
assert.ok(digestHtml.includes("Files revisited"));
assert.ok(digestHtml.includes("?period="));
assert.ok(digestHtml.includes("Previous"));
assert.ok(digestHtml.includes("Next"));
assert.ok(digestHtml.includes("Copy summary"));
assert.ok(digestHtml.includes("highlights"));
assert.ok(digestHtml.includes("mini-bars"));
assert.ok(digestHtml.includes("Compared with the previous"));
assert.ok(digestHtml.includes("Show details: completed work"));
assert.ok(!digestHtml.includes("Patamar por projeto"));
ok("Period Summary has highlights, previous-period comparison, mini bars and copy summary");

const claimsHtml = read(path.join(store, "views", "claims.html"));
assert.ok(claimsHtml.includes("Conflicts to resolve"));
assert.ok(claimsHtml.includes("Same folder, different branches"));
assert.ok(claimsHtml.includes("Alpha Project"));
assert.ok(claimsHtml.includes("Beta"));
assert.ok(claimsHtml.includes("Active"));
assert.ok(claimsHtml.includes("Expired"));
assert.ok(claimsHtml.includes("Finished"));
assert.ok(claimsHtml.includes("claimsState"));
assert.ok(claimsHtml.includes("claimsChips"));
assert.ok(claimsHtml.includes('id="claimsClear" disabled'));
assert.ok(claimsHtml.includes("Copy session ID"));
assert.ok(claimsHtml.includes('data-action="claim-done"'));
assert.ok(claimsHtml.includes("Mark done"));
assert.ok(!claimsHtml.includes("Mesmo worktree"));
ok("Active Edits lists edits and conflicts in plain English");

const healthHtml = read(path.join(store, "views", "health.html"));
assert.ok(healthHtml.includes("Health"));
assert.ok(healthHtml.includes("A few things need attention") || healthHtml.includes("Some notebooks need attention") || healthHtml.includes("All notebooks look good"));
assert.ok(healthHtml.includes("Project pages have not been generated yet."));
assert.ok(healthHtml.includes("Show technical details"));
assert.ok(healthHtml.includes('data-action="update"'));
assert.ok(healthHtml.includes("Update this project"));
assert.ok(healthHtml.includes("Needs a page update"));
assert.ok(healthHtml.includes("Backup copies"));
assert.ok(healthHtml.includes("healthStatus"));
assert.ok(healthHtml.includes("healthChips"));
assert.ok(healthHtml.includes('id="healthClear" disabled'));
assert.ok(healthHtml.includes('class="action-row card-actions"'));
assert.ok(healthHtml.includes("Backup copies ("));
assert.ok(healthHtml.includes("OpenCode database: not used"));
assert.ok(!healthHtml.includes("views ausentes"));
ok("Health groups issues, supports per-project update and collapsible technical details");

const archiveHtml = read(path.join(store, "views", "archive.html"));
assert.ok(archiveHtml.includes("How archiving works"));
assert.ok(archiveHtml.includes("Note ages"));
assert.ok(archiveHtml.includes("data-action=\"archive\""));
assert.ok(archiveHtml.includes("data-action=\"reactivate\""));
assert.ok(archiveHtml.includes("data-name="));
assert.ok(archiveHtml.includes("archive-table"));
assert.ok(archiveHtml.includes('data-label="Project"'));
assert.ok(archiveHtml.includes("Alpha Project"));
assert.ok(archiveHtml.includes("Gamma"));
assert.ok(archiveHtml.includes("archiveChips"));
assert.ok(archiveHtml.includes('id="archiveClear" disabled'));
assert.ok(archiveHtml.includes('id="archiveMore"'));
assert.ok(archiveHtml.includes('class="archive-actions"'));
assert.ok(!archiveHtml.includes('data-label="Size"'));
assert.ok(!archiveHtml.includes("<th class=\"num\">Size</th>"));
assert.ok(!archiveHtml.includes("Copy command"));
assert.ok(!archiveHtml.includes("Política de retenção"));
ok("Archive shows plain-English retention info, mobile cards and Undo-ready actions");

const helpHtml = read(path.join(store, "views", "help.html"));
assert.ok(helpHtml.includes("How to use this hub"));
assert.ok(helpHtml.includes("Simple view and Advanced view"));
assert.ok(helpHtml.includes("What do the words mean?"));
assert.ok(helpHtml.includes("Project notebook"));
assert.ok(helpHtml.includes("Handoff note"));
assert.ok(helpHtml.includes("Is anything sent to the internet?"));
assert.ok(helpHtml.includes("Everything stays on this computer. Nothing is uploaded."));
assert.ok(helpHtml.includes("displayNames"));
assert.ok(helpHtml.includes("node hub.mjs serve"));
assert.ok(helpHtml.includes("Ctrl/Cmd + K"));
assert.ok(helpHtml.includes("Quick Look"));
assert.ok(helpHtml.includes("OpenCode activity"));
assert.ok(helpHtml.includes("read-only mode"));
assert.ok(helpHtml.includes("About this project and contributors"));
assert.ok(helpHtml.includes("GitHub contributors are not synced yet"));
assert.ok(helpHtml.includes("node hub.mjs contributors"));
assert.ok(helpHtml.includes('data-action="refresh-contributors"'));
assert.ok(helpHtml.includes("Load from GitHub"));
ok("Help page has guide, glossary, FAQ, shortcuts, contributors fallback and privacy in plain English");

// --- Incremental build ---
const indexFile = path.join(store, "views", "index.html");
const mtimeBefore = fs.statSync(indexFile).mtimeMs;
const second = runHub(["build", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(second.changed, false);
assert.equal(second.skipped, true);
assert.deepEqual(second.written, []);
assert.equal(second.rescanned.length, 0);
assert.equal(second.reused.length, 4);
assert.equal(second.inputsHash, first.inputsHash);
assert.equal(fs.statSync(indexFile).mtimeMs, mtimeBefore);
ok("second build without changes reuses cache and skips rendering");

// Change a single store: only it is rescanned.
const alphaLedgerFile = path.join(fx.alpha.dir, "ledger.json");
const alphaLedger = JSON.parse(read(alphaLedgerFile));
alphaLedger.sessions[`ses_alpha`].decisions.push("Second decisions update");
alphaLedger.sessions[`ses_alpha`].summary = "Updated alpha summary with brand new content";
fs.writeFileSync(alphaLedgerFile, JSON.stringify(alphaLedger, null, 2));
const third = runHub(["build", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(third.changed, true);
assert.deepEqual(third.rescanned, [fx.alpha.key]);
assert.equal(third.reused.length, 3);
assert.ok(read(path.join(store, "views", "decisions.html")).includes("Second decisions update"));
ok("changing one store rescans only that store");

// Force rescans all.
const forced = runHub(["build", "--store", store, "--now", String(NOW), "--force", "--json"]);
assert.equal(forced.rescanned.length, 4);
assert.equal(forced.changed, true);
ok("--force rescans every store and re-renders");

// --- Status ---
const status = runHub(["status", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(status.ok, true);
assert.equal(status.pages.length, 17);
assert.deepEqual(status.missingPages, []);
assert.equal(status.ledgerExists, true);
assert.equal(status.projects.length, 4);
assert.equal(status.projects.find((p) => p.key === fx.beta.key).status, "paused");
assert.equal(status.hubVersion, "0.3.7");
ok("status reports projects, classifications and all hub pages");

// --- Update store views (all initially missing) ---
const update1 = runHub(["update", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(update1.command, "update");
assert.equal(update1.storeViews.failed, 0);
assert.equal(update1.storeViews.updated, 4);
for (const key of [fx.alpha.key, fx.beta.key, fx.gamma.key, fx.delta.key]) {
  for (const file of ["index.html", "timeline.html", "graph.html", "heatmap.html", "threads.html", "digest.html"]) {
    assert.ok(fs.existsSync(path.join(store, key, "views", file)), `missing store view ${key}/${file}`);
  }
  assert.ok(fs.existsSync(path.join(store, key, "views", ".views-build.json")));
}
assert.equal(update1.changed, true);
const alphaViewIndex = read(path.join(store, fx.alpha.key, "views", "index.html"));
assert.ok(alphaViewIndex.includes('class="wb-rail"'), "project view uses workbench rail");
assert.ok(alphaViewIndex.includes('class="wb-topbar"'), "project view uses workbench topbar");
assert.ok(alphaViewIndex.includes('class="wb-page-head"'), "project view has page head");
assert.ok(alphaViewIndex.includes('class="wb-page-title"'), "project view has page title");
assert.ok(alphaViewIndex.includes("--accent: #1f4fd8"), "project view uses shared blue token");
assert.ok(!alphaViewIndex.includes("--accent: #0f766e"), "project view has no legacy teal token");
assert.ok(alphaViewIndex.includes('rel="icon" type="image/svg+xml" href="data:image/svg+xml,'), "project view has favicon");
assert.ok(alphaViewIndex.includes('class="wb-brand-mark"') && alphaViewIndex.includes("M4 7h10"), "project view uses C3 brand");
assert.ok(!alphaViewIndex.includes('<header class="top">'), "project view has no legacy header shell");
assert.ok(alphaViewIndex.includes('href="timeline.html"'), "project view rail keeps timeline nav");
assert.ok(alphaViewIndex.includes('href="graph.html"'), "project view rail keeps graph nav");
assert.ok(alphaViewIndex.includes('href="heatmap.html"'), "project view rail keeps heatmap nav");
assert.ok(alphaViewIndex.includes('href="threads.html"'), "project view rail keeps threads nav");
assert.ok(alphaViewIndex.includes('href="digest.html"'), "project view rail keeps digest nav");
const alphaViewTimeline = read(path.join(store, fx.alpha.key, "views", "timeline.html"));
assert.ok(alphaViewTimeline.includes('class="wb-rail"'), "timeline view uses workbench rail");
assert.ok(!alphaViewTimeline.includes("--accent: #0f766e"), "timeline view has no legacy teal token");
ok("update renders project views with all 6 files, workbench shell and shared theme tokens");

const update2 = runHub(["update", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(update2.storeViews.updated, 0);
assert.equal(update2.storeViews.unchanged, 4);
assert.equal(update2.storeViews.failed, 0);
assert.equal(update2.changed, false);
assert.equal(update2.skipped, true);
ok("second update skips unchanged stores and does not rewrite the hub");

// Touch only alpha ledger -> only alpha store views and hub data refresh.
const alphaLedger2 = JSON.parse(read(alphaLedgerFile));
alphaLedger2.sessions[`ses_alpha`].decisions.push("Third decision after update");
fs.writeFileSync(alphaLedgerFile, JSON.stringify(alphaLedger2, null, 2));
const update3 = runHub(["update", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(update3.storeViews.updated, 1);
assert.equal(update3.storeViews.unchanged, 3);
assert.deepEqual(update3.stores.filter((s) => s.action === "updated").map((s) => s.key), [fx.alpha.key]);
assert.deepEqual(update3.rescanned, [fx.alpha.key]);
assert.equal(update3.storeViews.failed, 0);
assert.ok(read(path.join(store, "views", "decisions.html")).includes("Third decision after update"));
ok("update refreshes only the changed store views and rescans only that store in the hub");

const skip = runHub(["update", "--store", store, "--now", String(NOW), "--skip-store-views", "--json"]);
assert.equal(skip.storeViews.skipped, 4);
assert.equal(skip.storeViews.updated, 0);
assert.equal(skip.storeViews.failed, 0);
ok("update --skip-store-views skips store view scripts and still rebuilds the hub");

// Health after store views exist should no longer report missing pages.
const health2 = runHub(["build", "--store", store, "--now", String(NOW), "--force", "--json"]);
assert.equal(health2.changed, true);
const health2Html = read(path.join(store, "views", "health.html"));
assert.ok(!health2Html.includes("Project pages have not been generated yet."));
assert.ok(health2Html.includes('id="healthyProjects"'));
ok("health page clears missing-pages warning after update and collapses healthy projects");

// --- Archive / unarchive ---
const archived = runHub(["archive", fx.delta.key, "--store", store, "--now", String(NOW), "--json"]);
assert.equal(archived.command, "archive");
assert.equal(archived.key, fx.delta.key);
assert.equal(archived.archived, true);
let config = JSON.parse(read(path.join(store, "hub-config.json")));
assert.ok(config.archived.includes(fx.delta.key));
assert.ok(config.archived.includes(fx.gamma.key));
assert.equal(config.displayNames[fx.alpha.key], "Alpha Project");
let statusArchived = runHub(["status", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(statusArchived.projects.find((p) => p.key === fx.delta.key).status, "archived");
assert.ok(read(path.join(store, "views", "index.html")).includes(`data-key="${fx.delta.key}" data-status="archived"`));
const unarchived = runHub(["unarchive", fx.delta.key, "--store", store, "--now", String(NOW), "--json"]);
assert.equal(unarchived.archived, false);
config = JSON.parse(read(path.join(store, "hub-config.json")));
assert.ok(!config.archived.includes(fx.delta.key));
assert.ok(config.archived.includes(fx.gamma.key));
assert.equal(config.displayNames[fx.alpha.key], "Alpha Project");
const statusActive = runHub(["status", "--store", store, "--now", String(NOW), "--json"]);
assert.equal(statusActive.projects.find((p) => p.key === fx.delta.key).status, "active");
ok("archive/unarchive update hub-config.json, status and rendered project cards");

// Unknown key fails with code 2.
const bad = runHub(["archive", "does-not-exist", "--store", store, "--json"], { allowFail: true });
assert.equal(bad.code, 2);
assert.match(bad.stderr, /unknown project/);
ok("archive rejects unknown project keys");

// --- Local server API ---
{
  const viewsDir = path.join(store, "views");
  const server = createHubServer({
    store,
    output: viewsDir,
    actions: {
      status: () => statusHub({ store, now: NOW }),
      update: (payload) => updateHub({ store, output: viewsDir, now: NOW, onlyKey: payload && payload.key ? payload.key : "" }),
      archive: ({ key, archived: flag }) => archiveProject({ store, output: viewsDir, key, archived: flag, now: NOW }),
      topic: ({ gid, action }) => setTopicState({ store, output: viewsDir, gid, action, now: NOW }),
      project: ({ key, displayName, pinned }) => setProjectSettings({ store, output: viewsDir, key, displayName, pinned, now: NOW }),
      claim: ({ key, file }) => setClaimDone({ store, output: viewsDir, key, file, now: NOW }),
      checkpoint: (payload) => setCheckpoint({ store, output: viewsDir, key: payload.key, checkpoint: payload, now: NOW }),
      deadend: (payload) => setDeadEnd({ store, output: viewsDir, key: payload.key, action: payload.action, text: payload.text, file: payload.file, sessionId: payload.sessionId, id: payload.id, now: NOW }),
      decision: (payload) => setDecisionState({ store, output: viewsDir, id: payload.id, action: payload.action, supersededBy: payload.supersededBy, now: NOW }),
      bookmark: (payload) => setBookmark({ store, output: viewsDir, sessionId: payload.sessionId, action: payload.action, text: payload.text, kind: payload.kind, bookmarkId: payload.bookmarkId, now: NOW }),
      nudge: (payload) => setNudgeState({ store, output: viewsDir, id: payload.id, action: payload.action, now: NOW }),
      settings: (payload) => setSettings({ store, output: viewsDir, settings: payload.settings, nudgePrefs: payload.nudgePrefs, launchers: payload.launchers, resetNudges: Boolean(payload.resetNudges), now: NOW }),
      capture: (payload) => setCapture({ store, output: viewsDir, key: payload.key, kind: payload.kind, title: payload.title, text: payload.text, sessionId: payload.sessionId, now: NOW }),
      contributors: async (payload) => ({ ok: true, action: "synced", repo: "acme/demo", totalContributors: 3, refresh: Boolean(payload && payload.refresh) }),
    },
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const homeRes = await fetch(`${baseUrl}/views/index.html`);
    assert.equal(homeRes.status, 200);
    const homeBody = await homeRes.text();
    assert.ok(homeBody.includes("What should I pick up next?"));
    assert.equal((await fetch(`${baseUrl}/views/help.html`)).status, 200);
    const statusRes = await fetch(`${baseUrl}/api/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.command, "status");
    assert.equal(statusBody.pages.length, 17);
    const archiveRes = await fetch(`${baseUrl}/api/archive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.delta.key, archived: true }),
    });
    assert.equal(archiveRes.status, 200);
    const archivedBody = await archiveRes.json();
    assert.equal(archivedBody.archived, true);
    assert.ok(JSON.parse(read(path.join(store, "hub-config.json"))).archived.includes(fx.delta.key));
    const restoreRes = await fetch(`${baseUrl}/api/archive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.delta.key, archived: false }),
    });
    assert.equal(restoreRes.status, 200);
    assert.equal((await restoreRes.json()).archived, false);
    const updateRes = await fetch(`${baseUrl}/api/update`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(updateRes.status, 200);
    assert.equal((await updateRes.json()).ok, true);
    const testGid = ledger.threads[0].gid;
    const topicRes = await fetch(`${baseUrl}/api/topic`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gid: testGid, action: "snooze" }),
    });
    assert.equal(topicRes.status, 200);
    assert.ok(JSON.parse(read(path.join(store, "hub-config.json"))).topicStates[testGid].snoozedUntil > 0);
    let afterTopic = JSON.parse(read(path.join(store, "global-ledger.json")));
    assert.ok(!afterTopic.attention.some((t) => t.gid === testGid));
    assert.ok(afterTopic.handledTopics.some((t) => t.gid === testGid));
    const restoreTopic = await fetch(`${baseUrl}/api/topic`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gid: testGid, action: "restore" }),
    });
    assert.equal(restoreTopic.status, 200);
    afterTopic = JSON.parse(read(path.join(store, "global-ledger.json")));
    assert.ok(!afterTopic.handledTopics.some((t) => t.gid === testGid));
    const projectRes = await fetch(`${baseUrl}/api/project`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, displayName: "Alpha Renamed", pinned: true }),
    });
    assert.equal(projectRes.status, 200);
    const cfgAfterProject = JSON.parse(read(path.join(store, "hub-config.json")));
    assert.equal(cfgAfterProject.displayNames[fx.alpha.key], "Alpha Renamed");
    assert.ok(cfgAfterProject.pinned.includes(fx.alpha.key));
    assert.ok(read(path.join(store, "views", "index.html")).includes("Alpha Renamed"));
    const restoreProject = await fetch(`${baseUrl}/api/project`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, displayName: "Alpha Project", pinned: false }),
    });
    assert.equal(restoreProject.status, 200);
    const updateOne = await fetch(`${baseUrl}/api/update`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key }),
    });
    assert.equal(updateOne.status, 200);
    assert.equal((await updateOne.json()).ok, true);
    const claimFile = "ses_alpha_claim-abc.json";
    const claimRes = await fetch(`${baseUrl}/api/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, file: claimFile }),
    });
    assert.equal(claimRes.status, 200);
    const claimBody = await claimRes.json();
    assert.equal(claimBody.claim.status, "done");
    const claimOnDisk = JSON.parse(read(path.join(store, fx.alpha.key, "claims", claimFile)));
    assert.equal(claimOnDisk.status, "done");
    assert.ok(read(path.join(store, "views", "claims.html")).includes("Finished"));
    const badClaim = await fetch(`${baseUrl}/api/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, file: "../../outside.json" }),
    });
    assert.equal(badClaim.status, 400);
    const cpRes = await fetch(`${baseUrl}/api/checkpoint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, file: "src/alpha.js", line: 42, command: "npm test", checks: "tests passing", nextStep: "Ship it", sessionId: "ses_alpha" }),
    });
    assert.equal(cpRes.status, 200);
    const cpBody = await cpRes.json();
    assert.equal(cpBody.checkpoint.file, "src/alpha.js");
    assert.equal(cpBody.checkpoint.line, 42);
    const cfgWithCp = JSON.parse(read(path.join(store, "hub-config.json")));
    assert.equal(cfgWithCp.checkpoints[fx.alpha.key].nextStep, "Ship it");
    assert.ok(read(path.join(store, "views", "project.html")).includes("src/alpha.js"));
    const badCp = await fetch(`${baseUrl}/api/checkpoint`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key }),
    });
    assert.equal(badCp.status, 400);
    const deadRes = await fetch(`${baseUrl}/api/deadend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, action: "add", text: "Do not use legacy parser", file: "src/alpha.js" }),
    });
    assert.equal(deadRes.status, 200);
    const deadBody = await deadRes.json();
    assert.equal(deadBody.deadEnds.length, 1);
    assert.equal(deadBody.deadEnds[0].text, "Do not use legacy parser");
    const deadId = deadBody.deadEnds[0].id;
    const decId = ledger.decisions[0].id;
    const decRes = await fetch(`${baseUrl}/api/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: decId, action: "supersede", supersededBy: "Use the new parser" }),
    });
    assert.equal(decRes.status, 200);
    const cfgAfterDec = JSON.parse(read(path.join(store, "hub-config.json")));
    assert.equal(cfgAfterDec.decisionStates[decId].supersededBy, "Use the new parser");
    assert.ok(read(path.join(store, "views", "decisions.html")).includes("Superseded by: Use the new parser"));
    const decRestore = await fetch(`${baseUrl}/api/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: decId, action: "restore" }),
    });
    assert.equal(decRestore.status, 200);
    const bmRes = await fetch(`${baseUrl}/api/bookmark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: "ses_alpha", action: "add", text: "Check parser edge case", kind: "stuck" }),
    });
    assert.equal(bmRes.status, 200);
    const bmBody = await bmRes.json();
    assert.equal(bmBody.bookmarks.length, 1);
    const bmId = bmBody.bookmarks[0].id;
    const bmRemove = await fetch(`${baseUrl}/api/bookmark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: "ses_alpha", action: "remove", bookmarkId: bmId }),
    });
    assert.equal(bmRemove.status, 200);
    const deadDismiss = await fetch(`${baseUrl}/api/deadend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, action: "dismiss", id: deadId }),
    });
    assert.equal(deadDismiss.status, 200);
    const nudgeRes = await fetch(`${baseUrl}/api/nudge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: "decision:abc123", action: "snooze" }),
    });
    assert.equal(nudgeRes.status, 200);
    const nudgeBody = await nudgeRes.json();
    assert.equal(nudgeBody.state.dismissed, false);
    assert.ok(nudgeBody.state.snoozedUntil > NOW);
    const settingsRes = await fetch(`${baseUrl}/api/settings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: { density: "compact", watcher: "paused", autoCloseProposals: false, workspaceNote: "Local machine note" }, nudgePrefs: { stale: false }, launchers: { defaultTarget: "terminal", targets: [{ id: "vscode", label: "VS Code", kind: "uri", enabled: true, template: "vscode://file/{projectRoot}/{relPath}:{line}" }, { id: "terminal", label: "Terminal", kind: "command", enabled: true, template: "cd {projectRoot}" }] } }),
    });
    assert.equal(settingsRes.status, 200);
    const settingsBody = await settingsRes.json();
    assert.equal(settingsBody.settings.density, "compact");
    assert.equal(settingsBody.settings.watcher, "paused");
    assert.equal(settingsBody.nudges.prefs.stale, false);
    assert.equal(settingsBody.launchers.defaultTarget, "terminal");
    assert.ok(read(path.join(store, "views", "index.html")).includes("Watcher paused"));
    assert.ok(read(path.join(store, "views", "settings.html")).includes("Local machine note"));
    const resetRes = await fetch(`${baseUrl}/api/settings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetNudges: true }),
    });
    assert.equal(resetRes.status, 200);
    assert.deepEqual((await resetRes.json()).nudges.states, {});
    const captureRes = await fetch(`${baseUrl}/api/capture`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, kind: "decision", title: "Capture decision", text: "Use blue theme #ui @src/alpha.js", sessionId: "ses_alpha" }),
    });
    assert.equal(captureRes.status, 200);
    const captureBody = await captureRes.json();
    assert.ok(captureBody.file.endsWith(".md"));
    const capturedNote = read(path.join(fx.alpha.dir, captureBody.file));
    assert.ok(capturedNote.includes("## Decisions"));
    assert.ok(capturedNote.includes("Use blue theme #ui @src/alpha.js"));
    assert.ok(capturedNote.includes("src/alpha.js"));
    const badCapture = await fetch(`${baseUrl}/api/capture`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: fx.alpha.key, kind: "note", text: "" }),
    });
    assert.equal(badCapture.status, 400);
    const contribRes = await fetch(`${baseUrl}/api/contributors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: true }),
    });
    assert.equal(contribRes.status, 200);
    const contribBody = await contribRes.json();
    assert.equal(contribBody.totalContributors, 3);
    assert.equal(contribBody.refresh, true);
    const forbidden = await fetch(`${baseUrl}/api/status`, { headers: { Origin: "https://example.com" } });
    assert.equal(forbidden.status, 403);
    const missing = await fetch(`${baseUrl}/views/nope.html`);
    assert.equal(missing.status, 404);
    const traversal = await fetch(`${baseUrl}/%2e%2e/package.json`);
    assert.equal(traversal.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}
ok("local hub server serves pages and exposes update/archive/topic/project/claim/contributors/status APIs safely");

// --- Unavailable roots + custom output ---
const ghostStore = path.join(fx.base, "ghost-store");
fs.mkdirSync(path.join(ghostStore, "ghost-1234", "retro"), { recursive: true });
fs.writeFileSync(
  path.join(ghostStore, "ghost-1234", "project.txt"),
  JSON.stringify({ key: "ghost-1234", identity: "path:z:/unavailable/ghost", roots: ["Z:/unavailable/ghost"] })
);
fs.writeFileSync(
  path.join(ghostStore, "ghost-1234", "ledger.json"),
  JSON.stringify({ version: 1, project: { key: "ghost-1234" }, sessions: {} })
);
const customOut = path.join(fx.base, "custom-hub-views");
const ghostUpdate = runHub(["update", "--store", ghostStore, "--output", customOut, "--now", String(NOW), "--json"]);
assert.equal(ghostUpdate.stores.length, 1);
assert.equal(ghostUpdate.stores[0].action, "unavailable");
assert.equal(ghostUpdate.stores[0].reason, "project folder is not accessible on this machine");
assert.ok(!/não|pasta|sem roots|nenhum|ausente|atualizad|gerad/.test(ghostUpdate.stores[0].reason));
assert.equal(ghostUpdate.storeViews.failed, 0);
assert.equal(ghostUpdate.storeViews.unavailable, 1);
assert.equal(ghostUpdate.changed, true);
for (const page of PAGES) assert.ok(fs.existsSync(path.join(customOut, page)));
assert.ok(read(path.join(customOut, "project.html")).includes("No file paths recorded for this project yet."));
assert.ok(fs.existsSync(path.join(ghostStore, "global-ledger.json")));
assert.ok(!fs.existsSync(path.join(ghostStore, "ghost-1234", "views", "index.html")));
const storeDirs = fs.readdirSync(ghostStore).filter((n) => n !== "views" && n !== "global-ledger.json" && n !== "hub-config.json");
assert.deepEqual(storeDirs, ["ghost-1234"]);
const ghostConfig = JSON.parse(read(path.join(ghostStore, "hub-config.json")));
assert.deepEqual(ghostConfig, {
  archived: [],
  pausedAfterDays: 14,
  archiveSuggestDays: 30,
  displayNames: {},
  pinned: [],
  topicStates: {},
  contributors: {
    repo: "SeredaCoding/handoff-notebook-context",
    founder: "",
    limit: 12,
    avatarSize: 96,
    ttlHours: 24,
    autoSync: false,
  },
  launchers: {
    defaultTarget: "vscode",
    targets: [
      { id: "vscode", label: "VS Code", kind: "uri", enabled: true, template: "vscode://file/{projectRoot}/{relPath}:{line}" },
      { id: "opencode", label: "OpenCode session", kind: "command", enabled: false, template: "opencode --session {sessionId}" },
      { id: "terminal", label: "Terminal", kind: "command", enabled: false, template: "cd {projectRoot}" },
    ],
  },
  checkpoints: {},
  deadEnds: [],
  decisionStates: {},
  bookmarks: {},
  nudges: {
    prefs: { decision: true, stale: true, claim: true, drift: true, unfinished: true },
    states: {},
  },
  settings: { density: "comfortable", watcher: "live", autoCloseProposals: true, workspaceNote: "" },
});
ok("update skips unavailable project roots gracefully and honors --output");

// --- OpenCode SQLite enrichment (fixture, read-only) ---
{
  let DatabaseSync = null;
  try {
    const req = createRequire(import.meta.url);
    const original = process.emitWarning;
    process.emitWarning = function (warning, ...args) {
      if (String((warning && warning.message) || warning || "").includes("SQLite is an experimental feature")) return;
      return original.call(process, warning, ...args);
    };
    try {
      DatabaseSync = req("node:sqlite").DatabaseSync;
    } finally {
      process.emitWarning = original;
    }
  } catch {}
  if (!DatabaseSync) {
    passed++;
    console.log("ok - OpenCode DB enrichment skipped (node:sqlite unavailable)");
  } else {
    const ocBase = fs.mkdtempSync(path.join(os.tmpdir(), "hub-opencode-"));
    const ocStore = path.join(ocBase, "handoffs");
    fs.mkdirSync(path.join(ocStore, "views"), { recursive: true });
    const ocProj = makeProject(ocBase, ocStore, "omega", {
      created: NOW - 1 * DAY,
      sessionStatus: "done",
      files: ["src/app.js"],
    });
    const dbPath = path.join(ocBase, "opencode.db");
    const db = new DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE project (id TEXT PRIMARY KEY, worktree TEXT NOT NULL);
      CREATE TABLE session_v2 (
        id TEXT PRIMARY KEY, project_id TEXT, directory TEXT, parent_id TEXT, fork_session_id TEXT,
        cost REAL, tokens_input INTEGER, tokens_output INTEGER, tokens_reasoning INTEGER,
        tokens_cache_read INTEGER, tokens_cache_write INTEGER, summary_files INTEGER,
        summary_additions INTEGER, summary_deletions INTEGER, agent TEXT, model TEXT,
        time_created INTEGER, time_updated INTEGER, time_archived INTEGER, time_suspended INTEGER
      );
      CREATE TABLE session_message (id TEXT PRIMARY KEY, session_id TEXT, type TEXT, seq INTEGER, time_created INTEGER, time_updated INTEGER, data TEXT);
      CREATE TABLE session_part (message_id TEXT, session_id TEXT, ordinal INTEGER, type TEXT, call_id TEXT, time_created INTEGER, time_updated INTEGER, data TEXT, PRIMARY KEY(message_id, ordinal));
      CREATE TABLE todo (session_id TEXT, content TEXT, status TEXT, priority TEXT, position INTEGER, time_created INTEGER, time_updated INTEGER, PRIMARY KEY(session_id, position));
    `);
    const outsideRoot = path.join(ocBase, "outside-project");
    fs.mkdirSync(outsideRoot, { recursive: true });
    const model = JSON.stringify({ id: "test-model", providerID: "local" });
    db.prepare("INSERT INTO project (id, worktree) VALUES (?, ?)").run("proj_omega", ocProj.root);
    db.prepare("INSERT INTO project (id, worktree) VALUES (?, ?)").run("proj_outside", outsideRoot);
    db.prepare(
      `INSERT INTO session_v2 (id, project_id, directory, parent_id, fork_session_id, cost, tokens_input, tokens_output, tokens_reasoning, tokens_cache_read, tokens_cache_write, summary_files, summary_additions, summary_deletions, agent, model, time_created, time_updated, time_archived, time_suspended)
       VALUES (?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`
    ).run("ses_omega", "proj_omega", ocProj.root, 1.25, 1000, 500, 100, 200, 50, 2, 30, 5, "build", model, NOW - 3600000, NOW - 60000);
    db.prepare(
      `INSERT INTO session_v2 (id, project_id, directory, parent_id, fork_session_id, cost, tokens_input, tokens_output, tokens_reasoning, tokens_cache_read, tokens_cache_write, summary_files, summary_additions, summary_deletions, agent, model, time_created, time_updated, time_archived, time_suspended)
       VALUES (?, ?, ?, NULL, NULL, 99, 9, 9, 9, 9, 9, 9, 9, 9, 'x', 'x', ?, ?, NULL, NULL)`
    ).run("ses_outside", "proj_outside", outsideRoot, NOW - 3600000, NOW - 60000);
    const msg = db.prepare("INSERT INTO session_message (id, session_id, type, seq, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?, ?, ?)");
    ["user", "assistant", "assistant", "compaction", "agent-switched"].forEach((type, idx) => msg.run(`msg_${idx}`, "ses_omega", type, idx, NOW - 3000000 + idx, NOW - 3000000 + idx, "{}"));
    const part = db.prepare("INSERT INTO session_part (message_id, session_id, ordinal, type, call_id, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    part.run("msg_1", "ses_omega", 0, "tool", "c1", NOW - 2000000, NOW - 1900000, JSON.stringify({ type: "tool", name: "edit", state: { status: "completed", input: { path: path.join(ocProj.root, "src", "app.js") } }, time: { created: NOW - 2000000, completed: NOW - 1900000 } }));
    part.run("msg_1", "ses_omega", 1, "tool", "c2", NOW - 1800000, NOW - 1700000, JSON.stringify({ type: "tool", name: "shell", state: { status: "error", input: { command: "echo fail" } }, time: { created: NOW - 1800000, completed: NOW - 1700000 } }));
    part.run("msg_1", "ses_omega", 2, "tool", "c3", NOW - 1600000, NOW - 1500000, JSON.stringify({ type: "tool", name: "shell", state: { status: "completed", input: { command: "echo ok" } }, time: { created: NOW - 1600000, completed: NOW - 1500000 } }));
    part.run("msg_1", "ses_omega", 3, "text", null, NOW - 1400000, NOW - 1400000, JSON.stringify({ type: "text", text: "not a tool" }));
    const todo = db.prepare("INSERT INTO todo (session_id, content, status, priority, position, time_created, time_updated) VALUES (?, ?, ?, ?, ?, ?, ?)");
    todo.run("ses_omega", "Done item", "completed", "medium", 0, NOW - 3600000, NOW - 3000000);
    todo.run("ses_omega", "Fix C:\\Users\\Test\\secret\\thing", "pending", "high", 1, NOW - 3600000, NOW - 2000000);
    todo.run("ses_omega", "Ship it", "in_progress", "medium", 2, NOW - 3600000, NOW - 1000000);
    db.close();

    try {
      process.env.HANDOFF_OPENCODE_DB = dbPath;
      const ocBuild = runHub(["build", "--store", ocStore, "--now", String(NOW), "--force", "--json"]);
      assert.equal(ocBuild.totals.projects, 1);
      const ocLedger = JSON.parse(read(path.join(ocStore, "global-ledger.json")));
      assert.equal(ocLedger.opencode.available, true);
      assert.equal(ocLedger.opencode.source, "opencode.db");
      assert.equal(ocLedger.opencode.projects[ocProj.key].sessions, 1);
      assert.equal(ocLedger.opencode.totals.projects, 1);
      assert.equal(ocLedger.opencode.totals.sessions, 1);
      assert.ok(!JSON.stringify(ocLedger).includes(ocBase), "ledger does not embed temp or DB paths");
      const ocProject = ocLedger.opencode.projects[ocProj.key];
      assert.equal(ocProject.tools.total, 3);
      assert.equal(ocProject.tools.errors, 1);
      assert.equal(ocProject.tools.top[0].name, "shell");
      assert.equal(ocProject.tools.top[0].count, 2);
      assert.equal(ocProject.files[0].path, "src/app.js");
      assert.equal(ocProject.todos.total, 3);
      assert.equal(ocProject.todos.done, 1);
      assert.equal(ocProject.todos.open, 2);
      assert.ok(ocProject.todos.items.some((item) => item.text.includes("Fix …/thing")));
      assert.ok(!ocProject.todos.items.some((item) => item.text.includes("C:\\Users\\Test")));
      assert.equal(ocProject.cost, 1.25);
      assert.equal(ocProject.tokens.total, 1600);
      assert.equal(ocProject.messages.compaction, 1);
      assert.equal(ocProject.messages.agentSwitched, 1);

      const ocProjectHtml = read(path.join(ocStore, "views", "project.html"));
      assert.ok(ocProjectHtml.includes("How the work happened"));
      assert.ok(ocProjectHtml.includes('class="tech-details section-card opencode-card"'));
      assert.ok(ocProjectHtml.indexOf("How the work happened") > ocProjectHtml.indexOf("Recent work"));
      assert.ok(ocProjectHtml.includes("Most used tools"));
      assert.ok(ocProjectHtml.includes("Real checklists from work sessions"));
      assert.ok(ocProjectHtml.includes("1/3"));
      assert.ok(ocProjectHtml.includes("Fix …/thing"));
      assert.ok(ocProjectHtml.includes("local/test-model"));
      assert.ok(!ocProjectHtml.includes("C:\\Users\\Test"));
      assert.ok(!ocProjectHtml.includes(ocBase));
      const ocTimelineHtml = read(path.join(ocStore, "views", "timeline.html"));
      assert.ok(ocTimelineHtml.includes("3 tool calls"));
      assert.ok(ocTimelineHtml.includes("1 failed"));
      assert.ok(ocTimelineHtml.includes("1 compaction"));
      const ocDigestHtml = read(path.join(ocStore, "views", "digest.html"));
      assert.ok(ocDigestHtml.includes("OpenCode runs"));
      assert.ok(ocDigestHtml.includes("OpenCode tracked 1 run(s)"));
      assert.ok(ocDigestHtml.includes("OpenCode activity by project"));
      const ocHealthHtml = read(path.join(ocStore, "views", "health.html"));
      assert.ok(ocHealthHtml.includes("OpenCode activity"));
      assert.ok(ocHealthHtml.includes("3 tool call(s)"));
      assert.ok(ocHealthHtml.includes("OpenCode database: available"));

      const ocCached = runHub(["build", "--store", ocStore, "--now", String(NOW), "--json"]);
      assert.equal(ocCached.changed, false);
      assert.equal(ocCached.skipped, true);

      const db2 = new DatabaseSync(dbPath);
      db2.prepare("INSERT INTO session_part (message_id, session_id, ordinal, type, call_id, time_created, time_updated, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
        "msg_1",
        "ses_omega",
        4,
        "tool",
        "c4",
        NOW - 1000000,
        NOW - 900000,
        JSON.stringify({ type: "tool", name: "read", state: { status: "completed", input: { path: "README.md" } }, time: { created: NOW - 1000000, completed: NOW - 900000 } })
      );
      db2.close();
      const ocChanged = runHub(["build", "--store", ocStore, "--now", String(NOW), "--json"]);
      assert.equal(ocChanged.changed, true);
      const ocLedger2 = JSON.parse(read(path.join(ocStore, "global-ledger.json")));
      assert.equal(ocLedger2.opencode.projects[ocProj.key].tools.total, 4);
    } finally {
      process.env.HANDOFF_OPENCODE_DB = "off";
      fs.rmSync(ocBase, { recursive: true, force: true });
    }
    ok("OpenCode SQLite enrichment is read-only, cached, path-safe and feeds Project, History, Period Summary and Health");
  }
}

// --- GitHub contributors sync (mock API, local avatars, offline fallback) ---
{
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
  const calls = { repo: 0, contributors: 0, users: 0, avatars: 0 };
  const mock = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const sendJson = (status, payload, headers = {}) => {
      res.writeHead(status, { "Content-Type": "application/json", ...headers });
      res.end(payload == null ? "" : JSON.stringify(payload));
    };
    if (url.pathname === "/repos/acme/demo") {
      calls.repo++;
      sendJson(200, { full_name: "acme/demo", html_url: "https://github.com/acme/demo", description: "Demo hub repo", owner: { login: "founder" } });
      return;
    }
    if (url.pathname === "/repos/acme/demo/contributors") {
      calls.contributors++;
      if (req.headers["if-none-match"] === 'W/"mock-etag"') {
        sendJson(304, null, { ETag: 'W/"mock-etag"' });
        return;
      }
      sendJson(
        200,
        [
          { login: "alice", html_url: "https://github.com/alice", avatar_url: `http://127.0.0.1:${mock.address().port}/avatars/alice.png`, contributions: 6, type: "User" },
          { login: "founder", html_url: "https://github.com/founder", avatar_url: `http://127.0.0.1:${mock.address().port}/avatars/founder.png`, contributions: 10, type: "User" },
          { login: "bob", html_url: "https://github.com/bob", avatar_url: `http://127.0.0.1:${mock.address().port}/avatars/bob.png`, contributions: 2, type: "User" },
        ],
        { ETag: 'W/"mock-etag"' }
      );
      return;
    }
    if (url.pathname.startsWith("/users/")) {
      calls.users++;
      const login = url.pathname.split("/").pop();
      sendJson(200, {
        login,
        name: login === "founder" ? "Founder Name" : login === "alice" ? "Alice Dev" : "Bob",
        html_url: `https://github.com/${login}`,
        avatar_url: `http://127.0.0.1:${mock.address().port}/avatars/${login}.png`,
      });
      return;
    }
    if (url.pathname.startsWith("/avatars/")) {
      calls.avatars++;
      if (url.pathname === "/avatars/bob.png") {
        sendJson(404, { message: "avatar unavailable" });
        return;
      }
      res.writeHead(200, { "Content-Type": "image/png", "Content-Length": png.length });
      res.end(png);
      return;
    }
    sendJson(404, { message: "Not found" });
  });
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  const mockBase = `http://127.0.0.1:${mock.address().port}`;
  const cBase = fs.mkdtempSync(path.join(os.tmpdir(), "hub-contributors-test-"));
  const cStore = path.join(cBase, "handoffs");
  fs.mkdirSync(path.join(cStore, "views"), { recursive: true });
  const cProj = makeProject(cBase, cStore, "contrib", { created: NOW - 1 * DAY, sessionStatus: "done", files: ["src/app.js"] });
  fs.writeFileSync(
    path.join(cStore, "hub-config.json"),
    JSON.stringify({ contributors: { repo: "acme/demo", founder: "founder", limit: 3 } }, null, 2)
  );
  try {
    const sync1 = await runHubAsync(["contributors", "--store", cStore, "--now", String(NOW), "--json"], { env: { HANDOFF_GITHUB_API: mockBase } });
    assert.equal(sync1.ok, true);
    assert.equal(sync1.action, "synced");
    assert.equal(sync1.repo, "acme/demo");
    assert.equal(sync1.totalContributors, 3);
    assert.equal(sync1.founder.login, "founder");
    assert.equal(sync1.changed, true);
    const cache = JSON.parse(read(path.join(cStore, "hub-contributors.json")));
    assert.equal(cache.repo, "acme/demo");
    assert.equal(cache.contributors.length, 3);
    assert.equal(cache.contributors[0].login, "founder");
    assert.equal(cache.contributors[0].name, "Founder Name");
    assert.equal(cache.contributors[0].contributions, 10);
    assert.equal(cache.contributors[0].isFounder, true);
    assert.equal(cache.contributors[1].login, "alice");
    assert.ok(cache.contributors[0].avatarFile);
    assert.ok(fs.existsSync(path.join(cStore, "contributors-avatars", cache.contributors[0].avatarFile)));
    const avatarFiles = fs.readdirSync(path.join(cStore, "contributors-avatars"));
    assert.equal(avatarFiles.length, 2, "failed avatar download falls back to initials");
    assert.ok(!avatarFiles.some((file) => file.startsWith("bob-")));
    const cLedger = JSON.parse(read(path.join(cStore, "global-ledger.json")));
    assert.equal(cLedger.contributors.synced, true);
    assert.equal(cLedger.contributors.repo, "acme/demo");
    assert.equal(cLedger.contributors.founder.name, "Founder Name");
    assert.ok(cLedger.contributors.founder.avatar.startsWith("data:image/png;base64,"));
    assert.equal(cLedger.contributors.contributors.length, 3);
    assert.ok(cLedger.contributors.contributors[0].avatar.startsWith("data:image/png;base64,"));
    assert.equal(cLedger.contributors.contributors[2].avatar, "");
    assert.ok(!JSON.stringify(cLedger.contributors).includes(cBase), "contributors ledger has no temp paths");
    const cHelp = read(path.join(cStore, "views", "help.html"));
    assert.ok(cHelp.includes("About this project and contributors"));
assert.ok(cHelp.includes('data-action="refresh-contributors"'));
assert.ok(cHelp.includes("Refresh from GitHub"));
    assert.ok(cHelp.includes("Founder / original creator"));
    assert.ok(cHelp.includes("Founder Name"));
    assert.ok(cHelp.includes("Alice Dev"));
    assert.ok(cHelp.includes("Bob"));
    assert.ok(cHelp.includes('src="data:image/png;base64,'));
    assert.ok(cHelp.includes('class="contributor-avatar fallback"'));
    assert.ok(cHelp.includes("3 contributor(s)"));
    assert.ok(!/<img[^>]+src=["']https?:/i.test(cHelp), "contributor images are embedded locally");
    const cHome = read(path.join(cStore, "views", "index.html"));
    assert.ok(cHome.includes("contributors-strip"));
    assert.ok(cHome.includes("Created by"));
    assert.ok(cHome.includes("Founder Name"));
    assert.ok(cHome.includes("Top contributors"));
    assert.ok(cHome.includes("help.html#contributors"));
    assert.ok(!/<img[^>]+src=["']https?:/i.test(cHome), "home contributor images are embedded locally");
    const st = await runHubAsync(["contributors", "status", "--store", cStore, "--json"]);
    assert.equal(st.synced, true);
    assert.equal(st.totalContributors, 3);
    assert.equal(st.founder.login, "founder");
    const avatarsBefore = calls.avatars;
    const sync2 = await runHubAsync(["contributors", "--store", cStore, "--now", String(NOW + 1000), "--json"], { env: { HANDOFF_GITHUB_API: mockBase } });
    assert.equal(sync2.action, "unchanged");
    assert.equal(calls.avatars, avatarsBefore, "etag 304 reuses cached avatars");
    const offlineBuild = await runHubAsync(["build", "--store", cStore, "--now", String(NOW), "--json"], { env: { HANDOFF_GITHUB_API: "http://127.0.0.1:1" } });
    assert.equal(offlineBuild.totals.projects, 1);
    assert.equal(JSON.parse(read(path.join(cStore, "global-ledger.json"))).contributors.synced, true);
    const failed = await runHubAsync(["contributors", "--store", cStore, "--refresh", "--now", String(NOW + 2000), "--json"], {
      env: { HANDOFF_GITHUB_API: "http://127.0.0.1:1" },
      allowFail: true,
    });
    assert.notEqual(failed.code, 0);
    assert.equal(JSON.parse(read(path.join(cStore, "hub-contributors.json"))).repo, "acme/demo");
  } finally {
    await new Promise((resolve) => mock.close(resolve));
    fs.rmSync(cBase, { recursive: true, force: true });
  }
  ok("contributors sync uses mock GitHub API, caches avatars locally, reuses ETag and keeps cache offline");
}

fs.rmSync(fx.base, { recursive: true, force: true });
console.log(`\n${passed} checks passed`);
