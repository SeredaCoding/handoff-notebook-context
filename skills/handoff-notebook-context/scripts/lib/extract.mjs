// Deterministic extraction of a structured handoff record from an OpenCode session export.

import {
  compact,
  filenameStamp,
  formatLocal,
  oneLine,
  redactSecrets,
  sanitizePath,
  sha256,
  slugify,
} from "./common.mjs";

const EDIT_TOOLS = new Set([
  "edit",
  "write",
  "patch",
  "apply_patch",
  "multiedit",
  "edit_file",
  "write_file",
  "create_file",
  "notebook_edit",
]);

const PENDING_HEADINGS =
  /^(pend[êe]ncias?|pending|pending\s*\/\s*next\s*step|next\s*steps?|pr[óo]ximos?\s*passos?|em\s+aberto|to\s*do|todos|fiquei?|o\s+que\s+falta|a\s+fazer|backlog)/i;
const DECISION_HEADINGS =
  /^(decis[õo]es?(?:\s+e\s+regras(?:\s+aprendidas)?)?|regras?\s+aprendidas?|decisions?(?:\s+and\s+rules(?:\s+learned)?)?|acordos?|regras?)/i;

function stripMarkdownInline(s) {
  return String(s || "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]+/g, "")
    .replace(/^\s*[-*+]\s+/, "")
    .replace(/^\s*\d+[.)]\s+/, "")
    .replace(/^#+\s*/, "")
    .trim();
}

function cleanLine(s, max = 240) {
  return oneLine(stripMarkdownInline(s), max);
}

function extractHeadingSections(text, headingPattern) {
  const lines = String(text || "").split(/\r?\n/);
  const out = [];
  let active = false;
  let level = 0;
  for (const raw of lines) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    const boldHeading = !heading && line.match(/^\*\*([^*]+?)\*\*\s*:?\s*$/);
    if (heading || boldHeading) {
      const title = heading ? heading[2] : boldHeading[1];
      if (headingPattern.test(title.trim())) {
        active = true;
        level = heading ? heading[1].length : 0;
        continue;
      }
      if (active) {
        if (heading && level > 0 && heading[1].length <= level) break;
        if (boldHeading) break;
      }
    }
    if (!active) continue;
    if (!line) continue;
    if (/^[-*+]\s+/.test(line) || /^\d+[.)]\s+/.test(line) || /^\[[ xX]\]\s+/.test(line)) {
      const bullet = cleanLine(line);
      if (bullet && !/^nenhum|^none|^nada$/i.test(bullet)) out.push(bullet);
    } else if (out.length === 0 && !/^#/.test(line)) {
      // Paragraph right after the heading.
      const paragraph = cleanLine(line);
      if (paragraph && !/^nenhum|^none|^nada$/i.test(paragraph)) out.push(paragraph);
    }
    if (out.length >= 8) break;
  }
  return out;
}

function extractCheckboxes(text) {
  const out = [];
  for (const line of String(text || "").split(/\r?\n/)) {
    const m = line.match(/^\s*[-*+]\s*\[ \]\s+(.+)$/);
    if (m) out.push(cleanLine(m[1]));
  }
  return out;
}

export function extractGoal(userText, roots) {
  let text = String(userText || "").trim();
  // Remove attached file bodies from the goal text.
  text = text.replace(/<file\s+name=["'][^"']*["']\s*>[\s\S]*?<\/file>/gi, " ");
  text = text.replace(/<[^>]{1,80}>/g, " ");
  text = redactSecrets(text, roots);
  text = compact(text, 1200);
  return text;
}

export function deterministicTitle(record) {
  const goal = record.goal || "";
  // Quality-loop prompts carry the run and phase explicitly.
  if (record.qualityLoop && record.qualityLoop.run) {
    return `Qualidade ${record.qualityLoop.run} — ${record.qualityLoop.phase || "execução"}`;
  }
  const firstSentence = goal.split(/(?<=[.!?])\s/)[0] || goal;
  const title = oneLine(stripMarkdownInline(firstSentence), 68);
  if (title) return title.charAt(0).toUpperCase() + title.slice(1);
  return `${record.agent || "session"} — ${formatLocal(record.created)}`;
}

function ablePhase(agent) {
  // Kept separate so quality-loop agent names map to readable phases.
  const map = {
    "quality-auditor": "auditoria",
    "quality-planner": "plano",
    "quality-implementer": "implementação",
    "quality-verifier": "verificação",
  };
  return map[agent] || "";
}

export function parseQualityLoop(userText, agent) {
  const raw = String(userText || "");
  const agentPhase = ablePhase(agent || "");
  const fileBlock = raw.match(/<file\s+name=["'][^"']*["']\s*>([\s\S]*?)<\/file>/i)?.[1] || "";
  const run = raw.match(/\brun\s+([a-z0-9][a-z0-9-]*)/i)?.[1] || fileBlock.match(/\brun\s+([a-z0-9][a-z0-9-]*)/i)?.[1];
  const phase =
    agentPhase ||
    raw.match(/#\s*Fase\s+([a-z]+)/i)?.[1] ||
    fileBlock.match(/#\s*Fase\s+([a-z]+)/i)?.[1] ||
    raw.match(/fase\s+([a-z]+)\s+do\s+ciclo/i)?.[1];
  if (!run || !phase) return null;
  if (!/^quality-/.test(agent || "") && !/\brun\s+[a-z0-9]/i.test(raw)) return null;
  return { run: run.toLowerCase(), phase: String(phase).toLowerCase() };
}

export function areaOf(p) {
  const s = String(p || "").toLowerCase();
  if (s.startsWith("app/") || s.startsWith("routes/") || s.startsWith("bootstrap/")) return "backend";
  if (s.startsWith("resources/js") || s.startsWith("resources/css") || s.startsWith("resources/views") || s.startsWith("lang/"))
    return "frontend";
  if (s.startsWith("tests/")) return "tests";
  if (s.startsWith("docs/") || s.startsWith("specs/") || s.startsWith(".specsfy/") || s.startsWith("graphify-out/"))
    return "docs/specs";
  if (s.startsWith("database/")) return "database";
  if (s.startsWith("config/") || s.startsWith(".github/") || s.startsWith("scripts/") || s.startsWith("docker") || s.startsWith("public/"))
    return "infra/tooling";
  if (s.endsWith(".md")) return "docs/specs";
  return "other";
}

function checkLabel(command) {
  const s = String(command || "");
  const tests = [
    [/\bphp\s+artisan\s+test\b/i, "php artisan test"],
    [/\bnpm\s+run\s+qa\b/i, "npm run qa"],
    [/\bnpm\s+run\s+gates:check\b/i, "npm run gates:check"],
    [/\bnpm\s+run\s+build\b/i, "npm run build"],
    [/\bnpm\s+test\b/i, "npm test"],
    [/\bvitest\b/i, "vitest"],
    [/\bphpunit\b/i, "phpunit"],
    [/\bpest\b/i, "pest"],
    [/\bplaywright\b/i, "playwright"],
    [/\bcomposer\s+(?:test|validate)\b/i, "composer"],
  ];
  for (const [re, label] of tests) if (re.test(s)) return label;
  return null;
}

export function extractSession(exportData, ctx = {}) {
  const info = exportData && exportData.info ? exportData.info : exportData;
  if (!info || !info.id) throw new Error("session export has no info.id");
  const messages = Array.isArray(exportData.messages) ? exportData.messages : [];
  const roots = ctx.roots || [ctx.projectRoot].filter(Boolean);
  const projectRoot = ctx.projectRoot || info.location?.directory || "";

  let firstUser = "";
  const assistantTexts = [];
  const files = new Map();
  const skills = new Set();
  const checks = new Set();
  let toolCalls = 0;
  let shellCommands = 0;
  let failedTools = 0;
  let commitCommands = 0;
  let compactionCount = 0;
  const messageIds = [];

  for (const message of messages) {
    if (message.id) messageIds.push(message.id);
    if (message.type === "compaction") compactionCount++;
    if (message.type === "user") {
      if (!firstUser && message.text) firstUser = String(message.text);
      continue;
    }
    if (message.type !== "assistant") continue;
    for (const item of message.content || []) {
      if (item.type === "text" && item.text) {
        assistantTexts.push({
          text: String(item.text),
          time: item.time?.completed || item.time?.created || message.time?.completed || message.time?.created || 0,
        });
        continue;
      }
      if (item.type !== "tool") continue;
      toolCalls++;
      const state = item.state || {};
      const name = String(item.name || item.toolName || "tool");
      const input = state.input || {};
      if (state.status === "error" || state.status === "failed" || state.error) failedTools++;
      if (EDIT_TOOLS.has(name)) {
        const rawPath = input.path || input.filePath || input.file_path || input.filename || input.file;
        const rel = sanitizePath(rawPath, roots);
        if (rel && rel !== "." && !rel.startsWith("external:") && !rel.startsWith("tmp/")) {
          const entry = files.get(rel) || { path: rel, ops: new Set(), count: 0 };
          entry.ops.add(name === "edit" ? "edit" : "write");
          entry.count++;
          files.set(rel, entry);
        }
      } else if (name === "shell" || name === "execute") {
        const command = String(input.command || input.cmd || input.script || "");
        if (name === "shell") shellCommands++;
        if (/git\s+commit\b/i.test(command)) commitCommands++;
        const label = checkLabel(command);
        if (label) checks.add(label);
      } else if (name === "skill") {
        const skill = input.id || input.name || input.skill;
        if (skill) skills.add(oneLine(String(skill), 60));
      }
    }
  }

  const qualityLoop = parseQualityLoop(firstUser, info.agent);
  const goal = extractGoal(firstUser, roots);
  const finalAssistantRaw = assistantTexts.length ? assistantTexts[assistantTexts.length - 1].text : "";
  const finalAssistant = redactSecrets(finalAssistantRaw, roots);
  const summary = compact(finalAssistant, 1400);
  const substantive = assistantTexts.filter((item) => item.text && item.text.trim().length >= 40);
  const highlights = [];
  const seenHighlights = new Set();
  for (const item of substantive.slice(-3)) {
    const text = compact(redactSecrets(item.text, roots), 900);
    if (text && !seenHighlights.has(text)) {
      highlights.push(text);
      seenHighlights.add(text);
    }
  }
  const longest = substantive
    .slice()
    .sort((a, b) => b.text.length - a.text.length)[0];
  if (longest) {
    const text = compact(redactSecrets(longest.text, roots), 900);
    if (text && !seenHighlights.has(text)) highlights.push(text);
  }
  const pending = [...extractHeadingSections(finalAssistantRaw, PENDING_HEADINGS), ...extractCheckboxes(finalAssistantRaw)]
    .map((s) => cleanLine(redactSecrets(s, roots), 240))
    .filter(Boolean);
  const decisions = extractHeadingSections(finalAssistantRaw, DECISION_HEADINGS).map((s) =>
    cleanLine(redactSecrets(s, roots), 240)
  );
  const filesTouched = [...files.values()]
    .map((f) => ({ path: f.path, ops: [...f.ops].sort(), count: f.count }))
    .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
    .slice(0, 400);
  const areas = [...new Set(filesTouched.map((f) => areaOf(f.path)))];
  if (areas.length === 0) areas.push("conversation");

  const outcome = info.outcome || "unknown";
  const status =
    outcome === "failed"
      ? "blocked"
      : outcome === "interrupted"
        ? "in progress"
        : pending.length > 0
          ? "in progress"
          : outcome === "succeeded"
            ? "done"
            : "unknown";

  const created = Number(info.time?.created) || 0;
  const updated = Number(info.time?.updated) || Number(info.time?.idle) || created;
  const title = info.title == null ? null : String(info.title);
  const model = info.model
    ? typeof info.model === "string"
      ? info.model
      : [info.model.providerID, info.model.id].filter(Boolean).join("/")
    : null;

  return {
    id: String(info.id),
    parentId: info.parentID || info.parentId || null,
    forkFrom: info.fork?.sessionID || info.fork?.sessionId || null,
    childIds: [],
    title,
    titleOriginal: title,
    agent: info.agent || null,
    model: model || null,
    directory: info.location?.directory || null,
    worktree: null,
    created,
    updated,
    archived: Boolean(info.time?.archived),
    outcome,
    status,
    tokens: info.tokens || null,
    cost: typeof info.cost === "number" ? info.cost : null,
    durationMs: created && updated ? Math.max(0, updated - created) : null,
    transcriptHash: sha256(messageIds.join("|") || `${info.id}:${updated}`),
    messageCount: messages.length,
    toolCalls,
    shellCommands,
    failedTools,
    commitCommands,
    compactionCount,
    qualityLoop,
    goal,
    summary,
    highlights,
    decisions: [...new Set(decisions)].slice(0, 8),
    pending: [...new Set([...pending, ...extractCheckboxes(finalAssistantRaw).map((s) => cleanLine(redactSecrets(s, roots), 240))])]
      .filter(Boolean)
      .slice(0, 8),
    filesTouched,
    areas,
    skills: [...skills].sort(),
    checks: [...checks].sort(),
    noteFile: null,
    noteTitle: null,
    summarySource: "deterministic",
    llm: null,
    rename: null,
    displayTitle: null,
  };
}

export function displayTitle(record) {
  if (record.rename && record.rename.applied && record.rename.newTitle) return record.rename.newTitle;
  if (record.title && !isPlaceholderTitle(record.title)) return record.title;
  if (record.llm && record.llm.title) return record.llm.title;
  return deterministicTitle(record);
}

export function isPlaceholderTitle(title) {
  if (title == null) return true;
  const t = String(title).trim();
  if (!t) return true;
  return /^(untitled session|new session\b.*|reply only ok|ok|session\b.*|sem t[íi]tulo)$/i.test(t);
}

export function noteTitleFor(record) {
  const candidate = displayTitle(record);
  return oneLine(candidate || deterministicTitle(record), 80);
}

export function noteFilenameFor(record) {
  const stamp = filenameStamp(record.created);
  const short = String(record.id).replace(/^ses_/, "").slice(-6);
  return `${stamp}-${slugify(noteTitleFor(record), 44)}-${short}.md`;
}
