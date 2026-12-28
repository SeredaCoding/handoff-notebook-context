import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scripts = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "skills", "handoff-notebook-context", "scripts");
const base = path.join(os.tmpdir(), "opencode", "handoff-notebook-context-retro-fixtures");
fs.rmSync(base, { recursive: true, force: true });
fs.mkdirSync(base, { recursive: true });

const store = path.join(base, "store");
const repo = path.join(base, "repo");
const input = path.join(base, "exports");
fs.mkdirSync(repo, { recursive: true });
fs.mkdirSync(input, { recursive: true });

function git(cwd, ...args) {
  return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8" }).trim();
}
git(repo, "init", "-q", "-b", "main");
git(repo, "config", "user.name", "Test");
git(repo, "config", "user.email", "test@example.com");
git(repo, "remote", "add", "origin", "https://github.com/acme/retro-test.git");
fs.writeFileSync(path.join(repo, "README.md"), "retro fixture\n");
git(repo, "add", ".");
git(repo, "commit", "-q", "-m", "init");

const env = { ...process.env, HANDOFF_HOME: store };
function run(script, args, opts = {}) {
  const result = spawnSync(process.execPath, [path.join(scripts, script), ...args], {
    cwd: repo,
    encoding: "utf8",
    env: { ...env, ...(opts.env || {}) },
  });
  return result;
}
function runOk(script, args, opts = {}) {
  const result = run(script, args, opts);
  assert.equal(result.status, 0, `${script} ${args.join(" ")} failed:\n${result.stderr}\n${result.stdout}`);
  return result.stdout;
}

const t0 = Date.UTC(2026, 0, 10, 12, 0, 0);
function exportFile({ id, title, created, updated, agent = "build", parentID = null, messages, outcome = "succeeded", directory = repo }) {
  const data = {
    info: {
      id,
      projectID: "fixture-project",
      parentID: parentID || undefined,
      agent,
      model: { id: "test-model", providerID: "test-provider" },
      cost: 0,
      tokens: { input: 100, output: 50, reasoning: 10 },
      outcome,
      time: { created, updated },
      title,
      location: { directory },
    },
    messages,
  };
  fs.writeFileSync(path.join(input, `${id}.json`), JSON.stringify(data, null, 2));
}

const secretKey = "xsmtpsib-AAAABBBBCCCCDDDDEEEEFFFF123456";
exportFile({
  id: "ses_aaaa000001",
  title: "Ajustes gerais",
  created: t0,
  updated: t0 + 3600_000,
  messages: [
    { id: "m1", type: "user", text: `Corrigir o cálculo de fatura. CHAVE: ${secretKey} contato test@example.com`, time: { created: t0 } },
    {
      id: "m2",
      type: "assistant",
      time: { created: t0 + 1000 },
      content: [
        { type: "tool", name: "edit", state: { status: "completed", input: { path: path.join(repo, "app", "Billing", "Round.ts") } } },
        { type: "tool", name: "write", state: { status: "completed", input: { path: path.join(repo, "docs", "billing.md") } } },
        { type: "tool", name: "skill", state: { status: "completed", input: { id: "pest-testing" } } },
        { type: "tool", name: "shell", state: { status: "completed", input: { command: "php artisan test" } } },
        { type: "text", text: "Implementei a regra de arredondamento.\n\n## Decisões\n- Arredondar apenas o total\n\n## Pendências\n- [ ] Adicionar teste de fatura com 3 itens\n- Validar com contador" },
      ],
    },
  ],
});
exportFile({
  id: "ses_bbbb000002",
  title: "ciclo-02-audit-1",
  created: t0 + 86400_000,
  updated: t0 + 86400_000 + 1800_000,
  agent: "quality-auditor",
  messages: [
    {
      id: "m3",
      type: "user",
      text: 'Execute a fase audit do ciclo 1 conforme o arquivo anexo. <file name="audit.md"># Fase audit - ciclo 1/1 - run ciclo-02\nValidar a fatura com o contador</file>',
      time: { created: t0 + 86400_000 },
    },
    {
      id: "m4",
      type: "assistant",
      time: { created: t0 + 86400_000 + 500 },
      content: [
        { type: "tool", name: "edit", state: { status: "completed", input: { path: path.join(repo, "app", "Billing", "Round.ts") } } },
        { type: "text", text: "Auditoria concluída. Validei a fatura com o contador e o relatório foi revisado." },
      ],
    },
  ],
});
exportFile({
  id: "ses_cccc000003",
  title: "Revisar testes de fatura",
  created: t0 + 2000,
  updated: t0 + 3000,
  agent: "general",
  parentID: "ses_aaaa000001",
  messages: [
    { id: "m5", type: "user", text: "Revisar os testes de fatura", time: { created: t0 + 2000 } },
    { id: "m6", type: "assistant", time: { created: t0 + 2500 }, content: [{ type: "text", text: "Testes revisados sem alterações." }] },
  ],
});
exportFile({
  id: "ses_dddd000004",
  title: "Ajustes gerais",
  created: t0 + 172800_000,
  updated: t0 + 172800_000 + 500,
  outcome: "failed",
  messages: [
    { id: "m7", type: "user", text: "Tentar de novo o ajuste de fatura", time: { created: t0 + 172800_000 } },
    { id: "m8", type: "assistant", time: { created: t0 + 172800_000 + 100 }, content: [{ type: "text", text: "Não foi possível concluir." }] },
  ],
});

// 1. Dry run does not write the store.
let r = run("retro.mjs", ["--source", "json", "--input", input, "--all", "--root", repo, "--json"]);
assert.equal(r.status, 0, r.stderr);
let summary = JSON.parse(r.stdout);
assert.equal(summary.dryRun, true);
assert.equal(summary.matched, 4);
assert.equal(summary.extracted, 4);
assert.equal(fs.existsSync(path.join(store, summary.project)), false, "dry run must not create project folder");

// 2. Apply.
r = run("retro.mjs", ["--source", "json", "--input", input, "--all", "--apply", "--root", repo, "--json"]);
assert.equal(r.status, 0, r.stderr);
summary = JSON.parse(r.stdout);
assert.equal(summary.extracted, 4);
const dir = summary.dir;
const ledger = JSON.parse(fs.readFileSync(path.join(dir, "ledger.json"), "utf8"));
assert.equal(Object.keys(ledger.sessions).length, 4);
const recA = ledger.sessions.ses_aaaa000001;
const recB = ledger.sessions.ses_bbbb000002;
const recC = ledger.sessions.ses_cccc000003;
assert.equal(recA.childIds.length, 1);
assert.equal(recA.childIds[0], "ses_cccc000003");
assert.equal(recC.parentId, "ses_aaaa000001");
assert.ok(recA.filesTouched.some((f) => f.path === "app/Billing/Round.ts"), JSON.stringify(recA.filesTouched));
assert.ok(recA.skills.includes("pest-testing"));
assert.ok(recA.checks.includes("php artisan test"));
assert.deepEqual(recA.areas.sort(), ["backend", "docs/specs"]);
assert.ok(recA.pending.some((p) => /teste de fatura/.test(p)), JSON.stringify(recA.pending));
assert.ok(recA.decisions.some((d) => /Arredondar apenas o total/.test(d)), JSON.stringify(recA.decisions));
assert.equal(recA.status, "in progress");
assert.equal(ledger.sessions.ses_dddd000004.status, "blocked");
assert.equal(ledger.sessions.ses_dddd000004.worktree, "main");

const noteA = fs.readFileSync(path.join(dir, "retro", recA.noteFile), "utf8");
assert.match(noteA, /Mode: retroactive/);
assert.match(noteA, /app\/Billing\/Round\.ts/);
assert.ok(!noteA.includes(secretKey), "secret must not leak into note");
assert.ok(!noteA.includes("test@example.com"), "email must not leak into note");
assert.match(noteA, /\[REDACTED_KEY\]/);
assert.match(noteA, /\[EMAIL\]/);
assert.match(noteA, /Subagents \(1\)/);
assert.match(noteA, /Revisar testes de fatura/);
const noteC = fs.readFileSync(path.join(dir, "retro", recC.noteFile), "utf8");
assert.match(noteC, /Parent session: .*ses_aaaa000001/);

const archive = fs.readFileSync(path.join(dir, "ARCHIVE.md"), "utf8");
assert.equal((archive.match(/\]\(retro\//g) || []).length, 4);
const index = fs.readFileSync(path.join(dir, "INDEX.md"), "utf8");
assert.equal((index.match(/\]\(retro\//g) || []).length, 4);

// 3. Idempotent re-run skips all unchanged sessions.
r = run("retro.mjs", ["--source", "json", "--input", input, "--all", "--apply", "--root", repo, "--json"]);
assert.equal(r.status, 0, r.stderr);
summary = JSON.parse(r.stdout);
assert.equal(summary.extracted, 0);
assert.equal(summary.skipped, 4);

// 4. Root-only run reflects scope (no writes, dry run).
r = run("retro.mjs", ["--source", "json", "--input", input, "--root", repo, "--json"]);
summary = JSON.parse(r.stdout);
assert.equal(summary.matched, 3);

// 5. Title proposal plan (deterministic).
const out = JSON.parse(runOk("title-sessions.mjs", ["propose", "--root", repo, "--json"], { env }));
assert.equal(out.total, 4);
assert.equal(out.counts.rename, 3, JSON.stringify(out));
assert.ok(out.rename.some((e) => e.id === "ses_aaaa000001" && e.to.length > 4));
const plan = JSON.parse(fs.readFileSync(path.join(dir, "title-proposals.json"), "utf8"));
const groupOf = Object.fromEntries(plan.entries.map((e) => [e.id, e.group]));
assert.equal(groupOf.ses_aaaa000001, "rename");
assert.equal(groupOf.ses_bbbb000002, "rename");
assert.equal(plan.entries.find((e) => e.id === "ses_bbbb000002").proposedTitle, "Qualidade ciclo-02 — auditoria");
assert.equal(groupOf.ses_cccc000003, "suggested");
assert.equal(groupOf.ses_dddd000004, "rename");
const applyDry = JSON.parse(runOk("title-sessions.mjs", ["apply", "--root", repo, "--dry-run", "--json"], { env }));
assert.equal(applyDry.dryRun, true);
assert.equal(applyDry.selected, 3);

// 6. Timeline.
runOk("timeline.mjs", ["--root", repo, "--output", path.join(dir, "views", "timeline-test.html")], { env });
const timelineHtml = fs.readFileSync(path.join(dir, "views", "timeline-test.html"), "utf8");
assert.match(timelineHtml, /Timeline/);
assert.match(timelineHtml, /Ajustes gerais/);
assert.match(timelineHtml, /Revisar testes de fatura/);
assert.match(timelineHtml, /color-scheme: light/);
assert.ok(!timelineHtml.includes("prefers-color-scheme: dark"), "views must stay light-only");
assert.match(timelineHtml, /data-children/);
assert.match(timelineHtml, /Mostrar subagentes/);
assert.match(timelineHtml, /Atividade por semana/);
assert.match(timelineHtml, /Temas ao longo do tempo/);
assert.match(timelineHtml, /intensity/);
assert.match(timelineHtml, /drawer-panel/);
const timelineJson = JSON.parse(runOk("timeline.mjs", ["--root", repo, "--format", "json"], { env }));
assert.equal(timelineJson.count, 4);

// 7. Graph.
const graph = JSON.parse(runOk("graph.mjs", ["--root", repo, "--format", "json", "--all-files"], { env }));
assert.ok(graph.nodes.some((n) => n.id === "file:app/Billing/Round.ts"));
assert.ok(graph.edges.some((e) => e.type === "touched" && e.target === "file:app/Billing/Round.ts"));
assert.ok(graph.edges.some((e) => e.type === "subagent" && e.source === "ses_aaaa000001" && e.target === "ses_cccc000003"));
assert.ok(graph.edges.some((e) => e.type === "used" && e.target === "skill:pest-testing"));
const graphFocus = JSON.parse(runOk("graph.mjs", ["--root", repo, "--around", "app/Billing/Round.ts", "--format", "json"], { env }));
assert.ok(graphFocus.focused);
assert.ok(graphFocus.nodes.filter((n) => n.type === "session").length >= 2);
runOk("graph.mjs", ["--root", repo, "--output", path.join(dir, "views", "graph-test.html")], { env });
const graphHtml = fs.readFileSync(path.join(dir, "views", "graph-test.html"), "utf8");
assert.match(graphHtml, /const G = /);
assert.match(graphHtml, /cy = H \/ 2/);
assert.ok(!graphHtml.includes("H()"), "graph script must not call H as a function");
assert.match(graphHtml, /data-filter="subagent"/);
assert.match(graphHtml, /Limpar filtros/);
assert.match(graphHtml, /Resultados da busca|renderSearchResults/);
assert.match(graphHtml, /data-mode="panorama"/);
assert.match(graphHtml, /Centralizar \(foco\)/);
assert.ok(!graphHtml.includes("prefers-color-scheme: dark"), "graph must stay light-only");
assert.match(runOk("graph.mjs", ["--root", repo, "--format", "mermaid", "--around", "fatura"], { env }), /flowchart LR/);

// 8. Heatmap.
const heat = JSON.parse(runOk("heatmap.mjs", ["--root", repo, "--format", "json"], { env }));
assert.ok(heat.rework.some((f) => f.path === "app/Billing/Round.ts" && f.rootSessionCount === 2), JSON.stringify(heat.rework));
runOk("heatmap.mjs", ["--root", repo, "--output", path.join(dir, "views", "heatmap-test.html")], { env });
const heatmapHtml = fs.readFileSync(path.join(dir, "views", "heatmap-test.html"), "utf8");
assert.match(heatmapHtml, /Arquivos revisitados/);
assert.match(heatmapHtml, /data-heat-theme|heatTable/);

// 9. Ask.
const ask = JSON.parse(runOk("ask.mjs", ["fatura", "--root", repo, "--format", "json"], { env }));
assert.ok(ask.results.length >= 2);
assert.ok(ask.results.some((x) => x.id === "ses_aaaa000001" && x.note.startsWith("retro/")));
const askFile = JSON.parse(runOk("ask.mjs", ["fatura", "--root", repo, "--file", "app/Billing/Round.ts", "--format", "json"], { env }));
assert.ok(askFile.results.every((x) => x.files.includes("app/Billing/Round.ts")));
assert.match(runOk("ask.mjs", ["fatura", "--root", repo], { env }), /nota:/);

// 10. Threads.
const threads = JSON.parse(runOk("threads.mjs", ["--root", repo, "--format", "json", "--all"], { env }));
assert.ok(threads.threads.some((t) => /teste de fatura/.test(t.text)));
const withRelated = threads.threads.find((t) => t.related.length > 0 && t.sourceIds.includes("ses_aaaa000001"));
assert.ok(withRelated, "expected an inferred continuation for the pending thread");
assert.ok(withRelated.related.some((r) => r.sessionId === "ses_bbbb000002" && r.inferred === true));
assert.ok(["retomar", "parado", "sem-retomada"].includes(withRelated.category));
const resume = runOk("threads.mjs", ["--resume", withRelated.id, "--root", repo, "--format", "md"], { env });
assert.match(resume, /Antes de editar/);
assert.match(resume, /ses_bbbb000002/);
const legacyResume = runOk("threads.mjs", ["--resume", withRelated.memberIds[0], "--root", repo, "--format", "md"], { env });
assert.match(legacyResume, /Fio canônico/);
runOk("threads.mjs", ["--root", repo, "--format", "html", "--output", path.join(dir, "views", "threads-test.html")], { env });
const threadsHtml = fs.readFileSync(path.join(dir, "views", "threads-test.html"), "utf8");
assert.match(threadsHtml, /Prontos para retomar/);
assert.match(threadsHtml, /Copiar briefing/);
assert.match(threadsHtml, /data-category=/);

// 11. Brief.
const brief = runOk("brief.mjs", ["app/Billing/Round.ts", "--root", repo, "--format", "json"], { env });
const briefData = JSON.parse(brief);
assert.equal(briefData.mode, "file");
assert.ok(briefData.sessions.length >= 2);
assert.ok(briefData.sessions.every((s) => s.id === "ses_aaaa000001" || s.id === "ses_bbbb000002"));
const briefMd = runOk("brief.mjs", ["fatura", "--root", repo], { env });
assert.match(briefMd, /O que já foi feito/);
assert.match(briefMd, /Antes de editar/);

// 12. Digest.
const digest = JSON.parse(runOk("digest.mjs", ["--root", repo, "--since", "2026-01-01", "--until", "2026-01-31", "--format", "json"], { env }));
assert.equal(digest.counts.sessions, 4);
assert.ok(digest.rework.some((f) => f.path === "app/Billing/Round.ts"));
const digestMd = runOk("digest.mjs", ["--root", repo, "--since", "2026-01-01", "--until", "2026-01-31"], { env });
assert.match(digestMd, /Retrospectiva/);
assert.match(digestMd, /Fios ainda abertos/);
runOk("digest.mjs", ["--root", repo, "--since", "2026-01-01", "--until", "2026-01-31", "--format", "html", "--output", path.join(dir, "views", "digest-test.html")], { env });
const digestHtml = fs.readFileSync(path.join(dir, "views", "digest-test.html"), "utf8");
assert.match(digestHtml, /theme-row/);
assert.match(digestHtml, /Resumo em 30 segundos/);
assert.match(digestHtml, /Para retomar agora/);
assert.ok(!digestHtml.includes("prefers-color-scheme: dark"));

// 13. Overview landing page.
const overview = JSON.parse(runOk("overview.mjs", ["--root", repo, "--json"], { env }));
assert.equal(overview.sessions, 4);
assert.ok(fs.existsSync(overview.output));
const indexHtml = fs.readFileSync(overview.output, "utf8");
assert.match(indexHtml, /Início/);
assert.match(indexHtml, /timeline\.html/);
assert.match(indexHtml, /graph\.html/);
assert.match(indexHtml, /heatmap\.html/);
assert.match(indexHtml, /threads\.html/);
assert.match(indexHtml, /digest\.html/);
assert.match(indexHtml, /color-scheme: light/);
assert.ok(!indexHtml.includes("prefers-color-scheme: dark"));
assert.match(indexHtml, /Resumo do momento/);
assert.match(indexHtml, /Precisa da sua atenção/);
assert.match(indexHtml, /Buscar no caderno/);
assert.match(indexHtml, /globalSearch/);
assert.match(indexHtml, /stacked|chart-hit|<svg/);

// 14. Pure redaction check (defense in depth).
const common = await import(new URL("../skills/handoff-notebook-context/scripts/lib/common.mjs", import.meta.url).href);
const redacted = common.redactSecrets(`token: ${secretKey}\nemail: a@b.co\nCPF 123.456.789-01`, []);
assert.ok(!redacted.includes(secretKey));
assert.ok(!redacted.includes("a@b.co"));
assert.ok(!redacted.includes("123.456.789-01"));

console.log("retro tests: ALL PASSED");
console.log("checks:", {
  project: summary.project,
  ledgerSessions: Object.keys(ledger.sessions).length,
  reworkFile: "app/Billing/Round.ts",
  titleGroups: out.counts,
  graphNodes: graph.nodes.length,
  graphEdges: graph.edges.length,
});
