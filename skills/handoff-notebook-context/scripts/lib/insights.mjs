// @alteracao Mateus Sereda - https://github.com/SeredaCoding
// @data 29-12-2026 14:30 | Tipo: melhoria | Motivo: Series de temas e atividade na paleta do tema workbench (v0.3.0) | Antes: teal #0f766e e azul claro antigo | Depois: azul #1f4fd8 e #93b4f5
// Shared query, thread and rework helpers for the notebook views.

import {
  effectiveDecisions,
  effectivePending,
  effectiveSummary,
  effectiveThemes,
  recordsOf,
  displayStatus,
} from "./ledger.mjs";
import { noteTitleFor, displayTitle } from "./extract.mjs";
import { compact, formatLocal, localDateKey, localIsoWeek, localMonthKey, oneLine, parseDateBound, shortId } from "./common.mjs";

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_./-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOPWORDS = new Set(
  "a o as os um uma uns umas de da do das dos em no na nos nas por para com sem sobre entre e ou que qual quais como quando onde porque se nao sim ja mais menos muito pouco isso isto este esta esse essa aquele aquela ao aos pela pelo pelas pelos seu sua seus suas meu minha meus minhas teu tua nosso nossa dos das the a an and or of to in on for with from by is are was were be been this that these those it its as at into about all any but not no yes we you they he she i".split(
    " "
  )
);

export function tokenize(value) {
  return normalizeText(value)
    .split(" ")
    .map((t) => t.replace(/^[-./]+|[-./]+$/g, ""))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
}

export function recordText(record) {
  return [
    noteTitleFor(record),
    record.title || "",
    record.goal || "",
    effectiveSummary(record),
    ...(effectiveDecisions(record) || []),
    ...(effectivePending(record) || []),
    ...effectiveThemes(record),
    ...(record.filesTouched || []).map((f) => f.path),
    record.agent || "",
    record.id || "",
  ].join("\n");
}

export function matchesFile(record, needle) {
  if (!needle) return true;
  const n = normalizeText(needle).replace(/\\/g, "/");
  return (record.filesTouched || []).some((f) => normalizeText(f.path).replace(/\\/g, "/").includes(n));
}

export function passesFilters(record, opts = {}, ledger = null) {
  if (!record) return false;
  if (opts.session && opts.session.length && !opts.session.includes(record.id)) return false;
  if (opts.session && typeof opts.session === "string" && opts.session !== record.id) return false;
  if (opts.since && record.created < Number(opts.since)) return false;
  if (opts.until && record.created > Number(opts.until)) return false;
  if (opts.agent && String(record.agent || "").toLowerCase() !== String(opts.agent).toLowerCase()) return false;
  if (opts.area && !(record.areas || []).includes(opts.area) && !effectiveThemes(record).includes(opts.area)) return false;
  if (opts.status && displayStatus(record) !== opts.status) return false;
  if (opts.worktree && String(record.worktree || "").toLowerCase() !== String(opts.worktree).toLowerCase()) return false;
  if (opts.rootOnly && record.parentId) return false;
  if (opts.parent && record.parentId !== opts.parent) return false;
  if (opts.file && !matchesFile(record, opts.file)) return false;
  if (opts.theme) {
    const t = normalizeText(opts.theme);
    const hay = [...effectiveThemes(record), ...(record.areas || [])].map(normalizeText).join(" ");
    if (!hay.includes(t)) return false;
  }
  void ledger;
  return true;
}

export function buildFilterOptions(ledger) {
  const records = recordsOf(ledger);
  const agents = [...new Set(records.map((r) => r.agent).filter(Boolean))].sort();
  const areas = [...new Set(records.flatMap((r) => r.areas || []))].sort();
  const worktrees = [...new Set(records.map((r) => r.worktree).filter(Boolean))].sort();
  const statuses = [...new Set(records.map(displayStatus))].sort();
  const themes = [...new Set(records.flatMap((r) => effectiveThemes(r)).filter(Boolean))].sort();
  const months = [...new Set(records.map((r) => String(r.created || 0)).filter(Boolean).map((ms) => {
    const d = new Date(Number(ms));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }))].sort().reverse();
  return { agents, areas, worktrees, statuses, themes, months };
}

// Returns ranked matches with a small snippet around the first matched term.
export function searchRecords(ledger, query, filters = {}, { limit = 20 , includeChildren = true } = {}) {
  const terms = tokenize(query);
  const phrase = normalizeText(query);
  const records = recordsOf(ledger, { descending: true });
  const results = [];
  for (const record of records) {
    if (!includeChildren && record.parentId) continue;
    if (!passesFilters(record, filters, ledger)) continue;
    const hay = {
      title: normalizeText(`${noteTitleFor(record)} ${record.title || ""}`),
      goal: normalizeText(record.goal || ""),
      summary: normalizeText(effectiveSummary(record)),
      decisions: normalizeText((effectiveDecisions(record) || []).join(" ")),
      pending: normalizeText((effectivePending(record) || []).join(" ")),
      files: normalizeText((record.filesTouched || []).map((f) => f.path).join(" ")),
      themes: normalizeText(effectiveThemes(record).join(" ")),
      agents: normalizeText(record.agent || ""),
    };
    let score = 0;
    const matched = [];
    if (!terms.length) {
      score = 1;
    }
    for (const term of terms) {
      let hit = false;
      if (hay.title.includes(term)) {
        score += 8;
        hit = true;
      }
      if (hay.goal.includes(term)) {
        score += 4;
        hit = true;
      }
      if (hay.summary.includes(term)) {
        score += 3;
        hit = true;
      }
      if (hay.decisions.includes(term)) {
        score += 4;
        hit = true;
      }
      if (hay.pending.includes(term)) {
        score += 4;
        hit = true;
      }
      if (hay.files.includes(term)) {
        score += 5;
        hit = true;
      }
      if (hay.themes.includes(term)) {
        score += 3;
        hit = true;
      }
      if (hay.agents.includes(term)) {
        score += 2;
        hit = true;
      }
      if (hit) matched.push(term);
    }
    if (phrase.length >= 6 && hay.title.includes(phrase)) score += 10;
    if (phrase.length >= 6 && hay.summary.includes(phrase)) score += 5;
    if (!terms.length || matched.length > 0) {
      const topTerms = matched.length ? matched : terms.slice(0, 3);
      results.push({
        record,
        score,
        matched: topTerms,
        snippet: makeSnippet(record, topTerms),
      });
    }
  }
  results.sort((a, b) => b.score - a.score || b.record.created - a.record.created);
  return results.slice(0, limit);
}

function makeSnippet(record, terms) {
  const candidates = [
    effectiveSummary(record),
    record.goal,
    ...(effectiveDecisions(record) || []),
    ...(effectivePending(record) || []),
  ].filter(Boolean);
  if (!candidates.length) return "(no summary)";
  let best = candidates[0];
  let bestScore = -1;
  for (const text of candidates) {
    const n = normalizeText(text);
    const score = terms.reduce((acc, t) => acc + (n.includes(t) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = text;
    }
  }
  const flat = oneLine(best, 1200);
  const normalized = normalizeText(flat);
  const term = terms.find((t) => normalized.includes(t));
  if (!term) return compact(flat, 220);
  const idx = normalized.indexOf(term);
  const start = Math.max(0, idx - 70);
  const end = Math.min(flat.length, start + 240);
  return (start > 0 ? "…" : "") + flat.slice(start, end) + (end < flat.length ? "…" : "");
}

export function buildFileStats(ledger) {
  const stats = new Map();
  for (const record of recordsOf(ledger)) {
    for (const f of record.filesTouched || []) {
      const entry = stats.get(f.path) || {
        path: f.path,
        sessions: new Set(),
        roots: new Set(),
        edits: 0,
        writes: 0,
        total: 0,
        lastTouched: 0,
        areas: new Set(),
      };
      entry.sessions.add(record.id);
      if (!record.parentId) entry.roots.add(record.id);
      if ((f.ops || []).includes("edit")) entry.edits++;
      if ((f.ops || []).includes("write")) entry.writes++;
      entry.total += f.count || 1;
      entry.lastTouched = Math.max(entry.lastTouched, record.updated || record.created || 0);
      for (const a of record.areas || []) entry.areas.add(a);
      stats.set(f.path, entry);
    }
  }
  return [...stats.values()].map((e) => ({
    ...e,
    sessionCount: e.sessions.size,
    rootSessionCount: e.roots.size,
    rework: e.roots.size >= 2,
  }));
}

export function buildThreads(ledger) {
  const records = recordsOf(ledger);
  const byId = new Map(records.map((r) => [r.id, r]));
  const threads = [];
  for (const record of records) {
    const pending = effectivePending(record) || [];
    pending.forEach((text, index) => {
      const terms = [...new Set(tokenize(text))];
      threads.push({
        id: `th_${shortId(record.id)}_${index + 1}`,
        sessionId: record.id,
        index,
        text,
        createdAt: record.created || 0,
        worktree: record.worktree,
        agent: record.agent,
        themes: effectiveThemes(record),
        files: (record.filesTouched || []).slice(0, 6).map((f) => f.path),
        terms,
        related: [],
        inferred: true,
      });
    });
  }
  for (const thread of threads) {
    const source = byId.get(thread.sessionId);
    if (!source) continue;
    const sourceFiles = new Set((source.filesTouched || []).map((f) => f.path));
    for (const later of records) {
      if (later.id === source.id) continue;
      if ((later.created || 0) < (source.created || 0)) continue;
      const sharedFiles = (later.filesTouched || []).filter((f) => sourceFiles.has(f.path)).map((f) => f.path);
      const laterText = normalizeText(
        [noteTitleFor(later), later.goal, effectiveSummary(later), ...(effectiveDecisions(later) || []), ...(effectivePending(later) || [])].join(" ")
      );
      const matchedTerms = thread.terms.filter((t) => laterText.includes(t));
      if (!sharedFiles.length && matchedTerms.length < 2) continue;
      const confidence = Math.min(
        0.9,
        0.15 + (sharedFiles.length ? 0.35 : 0) + Math.min(0.4, matchedTerms.length * 0.12)
      );
      thread.related.push({
        sessionId: later.id,
        title: noteTitleFor(later),
        createdAt: later.created,
        confidence: Number(confidence.toFixed(2)),
        evidence: [
          ...(sharedFiles.length ? [`shared files: ${sharedFiles.slice(0, 3).join(", ")}`] : []),
          ...(matchedTerms.length ? [`matched terms: ${matchedTerms.slice(0, 4).join(", ")}`] : []),
        ],
        inferred: true,
      });
    }
    thread.related.sort((a, b) => b.confidence - a.confidence || b.createdAt - a.createdAt);
    thread.related = thread.related.slice(0, 5);
    if (thread.related.length && thread.related[0].confidence >= 0.55) {
      thread.possiblyResolvedBy = thread.related[0];
    }
  }
  threads.sort((a, b) => a.createdAt - b.createdAt);
  return threads;
}

export function periodKey(ms, by) {
  if (by === "month") return localMonthKey(ms);
  if (by === "day") return localDateKey(ms);
  return localIsoWeek(ms);
}

export function buildHeatmapData(ledger, { by = "week" } = {}) {
  const records = recordsOf(ledger);
  const periods = new Map();
  const areas = new Map();
  for (const record of records) {
    const period = periodKey(record.created, by);
    if (!periods.has(period)) periods.set(period, { period, sessions: 0, children: 0, tokens: 0, failed: 0, areas: {} });
    const p = periods.get(period);
    if (record.parentId) p.children++;
    else p.sessions++;
    const tokens = record.tokens || {};
    p.tokens += Number(tokens.input || 0) + Number(tokens.output || 0) + Number(tokens.reasoning || 0);
    if (record.outcome === "failed" || record.outcome === "interrupted") p.failed++;
    const themes = effectiveThemes(record);
    for (const area of themes.length ? themes : record.areas || ["conversation"]) {
      p.areas[area] = (p.areas[area] || 0) + 1;
      if (!areas.has(area)) areas.set(area, { area, total: 0, byPeriod: {} });
      const a = areas.get(area);
      a.total++;
      a.byPeriod[period] = (a.byPeriod[period] || 0) + 1;
    }
  }
  const fileStats = buildFileStats(ledger);
  const rework = fileStats.filter((f) => f.rework).sort((a, b) => b.rootSessionCount - a.rootSessionCount || b.total - a.total);
  return {
    by,
    periods: [...periods.values()].sort((a, b) => a.period.localeCompare(b.period)),
    areas: [...areas.values()].sort((a, b) => b.total - a.total),
    rework,
    fileStats,
    totals: {
      sessions: records.length,
      roots: records.filter((r) => !r.parentId).length,
      files: fileStats.length,
      reworkFiles: rework.length,
      failed: records.filter((r) => r.outcome === "failed" || r.outcome === "interrupted").length,
    },
  };
}

export function summarizePeriod(ledger, { since, until, label }) {
  const records = recordsOf(ledger).filter((r) => {
    if (since && r.created < since) return false;
    if (until && r.created > until) return false;
    return true;
  });
  const roots = records.filter((r) => !r.parentId);
  const themes = new Map();
  const decisions = [];
  const pending = [];
  const agents = new Map();
  for (const record of records) {
    for (const t of effectiveThemes(record)) themes.set(t, (themes.get(t) || 0) + 1);
    for (const d of effectiveDecisions(record) || []) decisions.push({ text: d, record });
    for (const p of effectivePending(record) || []) pending.push({ text: p, record });
    if (record.agent) agents.set(record.agent, (agents.get(record.agent) || 0) + 1);
  }
  const fileStats = buildFileStats(ledger);
  const periodFiles = new Map();
  for (const record of records) {
    for (const f of record.filesTouched || []) {
      const entry = periodFiles.get(f.path) || { path: f.path, roots: new Set(), sessions: new Set() };
      entry.sessions.add(record.id);
      if (!record.parentId) entry.roots.add(record.id);
      periodFiles.set(f.path, entry);
    }
  }
  const rework = [...periodFiles.values()]
    .filter((f) => f.roots.size >= 2)
    .map((f) => ({ path: f.path, rootSessionCount: f.roots.size, sessionCount: f.sessions.size }))
    .sort((a, b) => b.rootSessionCount - a.rootSessionCount);
  return {
    label,
    since,
    until,
    records,
    roots,
    themes: [...themes.entries()].sort((a, b) => b[1] - a[1]),
    decisions,
    pending,
    agents: [...agents.entries()].sort((a, b) => b[1] - a[1]),
    rework,
    fileStats: fileStats.filter((f) => records.some((r) => f.sessions.has(r.id))),
    children: records.filter((r) => r.parentId),
  };
}

export { formatLocal, localDateKey };


const SHORT_MONTHS = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];

export function periodLabelShort(key, by) {
  if (by === "week") return "S" + String(key).slice(-2);
  if (by === "month") {
    const m = String(key).match(/^(\d{4})-(\d{2})$/);
    return m ? SHORT_MONTHS[Number(m[2]) - 1] + "/" + m[1].slice(2) : key;
  }
  if (by === "day") {
    const m = String(key).match(/^\d{4}-(\d{2})-(\d{2})$/);
    return m ? m[2] + "/" + m[1] : key;
  }
  return key;
}

export function activitySeries(records, { by = "week" } = {}) {
  const map = new Map();
  for (const r of records) {
    const key = periodKey(r.created || 0, by);
    if (!map.has(key)) map.set(key, { key, label: periodLabelShort(key, by), roots: 0, subagents: 0, sessions: 0, themes: {} });
    const row = map.get(key);
    if (r.parentId) row.subagents++;
    else row.roots++;
    row.sessions++;
    for (const t of effectiveThemes(r)) row.themes[t] = (row.themes[t] || 0) + 1;
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

export function timelineCharts(records, { topThemes = 5 } = {}) {
  const rows = activitySeries(records, { by: "week" });
  const totals = new Map();
  for (const row of rows) for (const [t, n] of Object.entries(row.themes)) totals.set(t, (totals.get(t) || 0) + n);
  const top = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, topThemes).map(([t]) => t);
  const themeSeries = top.map((t, i) => ({ key: t, label: t, color: ["#1f4fd8", "#2563eb", "#7c3aed", "#b45309", "#be185d"][i % 5] }));
  themeSeries.push({ key: "__other", label: "Outros", color: "#94a3b8" });
  const themeRows = rows.map((row) => {
    const values = {};
    for (const t of top) values[t] = row.themes[t] || 0;
    values.__other = Object.entries(row.themes).reduce((sum, [t, n]) => sum + (top.includes(t) ? 0 : n), 0);
    return { key: row.key, label: row.label, values, title: row.key + " · " + row.sessions + " sessão(ões)" };
  });
  return {
    activityRows: rows.map((r) => ({ key: r.key, label: r.label, values: { roots: r.roots, subagents: r.subagents }, title: r.key + " · " + r.roots + " raiz, " + r.subagents + " subagente(s)" })),
    activitySeries: [{ key: "roots", label: "Sessões raiz", color: "#1f4fd8" }, { key: "subagents", label: "Subagentes", color: "#93b4f5" }],
    themeRows,
    themeSeries,
    themes: top,
  };
}

export function confidenceLabel(value) {
  if (value >= 0.7) return "alta";
  if (value >= 0.5) return "média";
  return "baixa";
}

export function buildCanonicalThreads(ledger) {
  const raw = buildThreads(ledger);
  const groups = [];
  const textNorm = (t) => normalizeText(t);
  for (const t of raw) {
    const tText = textNorm(t.text);
    const tTerms = new Set(t.terms || []);
    let target = null;
    for (const g of groups) {
      if (g.members.length >= 8) continue;
      let best = false;
      for (const m of g.members) {
        const mText = textNorm(m.text);
        if (tText.length >= 12 && (tText === mText || (tText.length >= 20 && (mText.includes(tText) || tText.includes(mText))))) { best = true; break; }
        const sharedTerms = [...tTerms].filter((x) => (m.terms || []).includes(x)).length;
        const union = new Set([...tTerms, ...(m.terms || [])]).size || 1;
        const jacc = sharedTerms / union;
        const sharedFiles = (t.files || []).filter((f) => (m.files || []).includes(f)).length;
        if (sharedTerms >= 3 && jacc >= 0.5) { best = true; break; }
        if (sharedTerms >= 2 && sharedFiles >= 1) { best = true; break; }
      }
      if (best) { target = g; break; }
    }
    if (!target) { target = { members: [] }; groups.push(target); }
    target.members.push(t);
  }
  const threads = groups.map((g, gi) => {
    const members = g.members;
    const first = members[0];
    const sourceIds = [...new Set(members.map((m) => m.sessionId))];
    const relatedMap = new Map();
    for (const m of members) for (const r of m.related || []) {
      const prev = relatedMap.get(r.sessionId);
      if (!prev || r.confidence > prev.confidence) relatedMap.set(r.sessionId, r);
    }
    const related = [...relatedMap.values()].sort((a, b) => b.confidence - a.confidence || b.createdAt - a.createdAt).slice(0, 6);
    const topConfidence = related.length ? related[0].confidence : 0;
    const files = [...new Set(members.flatMap((m) => m.files || []))].slice(0, 8);
    const themes = [...new Set(members.flatMap((m) => m.themes || []))].slice(0, 5);
    const createdAt = Math.min(...members.map((m) => m.createdAt));
    const lastAt = Math.max(...members.map((m) => m.createdAt));
    const text = members.map((m) => m.text).sort((a, b) => b.length - a.length)[0];
    const source = sourceIds.map((id) => ledger.sessions?.[id]).filter(Boolean).sort((a, b) => (b.created || 0) - (a.created || 0))[0];
    const category = !related.length ? "sem-retomada" : topConfidence >= 0.55 ? "retomar" : "parado";
    const id = "cth_" + String(first.id).replace(/^th_/, "");
    return {
      id,
      text,
      memberIds: members.map((m) => m.id),
      sourceIds,
      sourceCount: sourceIds.length,
      createdAt,
      lastAt,
      ageDays: Math.max(0, Math.floor((Date.now() - createdAt) / 86400000)),
      agent: first.agent,
      worktree: first.worktree,
      themes,
      files,
      terms: [...new Set(members.flatMap((m) => m.terms || []))].slice(0, 16),
      related,
      topConfidence,
      confidenceLabel: confidenceLabel(topConfidence),
      possiblyResolvedBy: related.length && topConfidence >= 0.55 ? related[0] : null,
      category,
      sourceTitle: source ? noteTitleFor(source) : first.sessionId,
      sourceNote: source ? "retro/" + source.noteFile : null,
      inferenceReason: related.length
        ? "confiança " + confidenceLabel(topConfidence) + " · " + related[0].evidence.join("; ")
        : "nenhuma sessão posterior relacionada por arquivos/termos",
    };
  });
  threads.sort((a, b) => a.createdAt - b.createdAt);
  return threads;
}

export function attentionThreads(ledger, { limit = 5 } = {}) {
  const threads = buildCanonicalThreads(ledger);
  return threads
    .slice()
    .sort((a, b) => {
      const score = (t) => (t.category === "retomar" ? 2 : 0) + Math.min(120, t.ageDays) / 60 + Math.min(2, t.sourceCount - 1) * 0.5;
      return score(b) - score(a);
    })
    .slice(0, limit);
}

export function rangeForPeriod(key, gran) {
  if (gran === "month") {
    const m = String(key).match(/^(\d{4})-(\d{2})$/);
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]);
    return { since: new Date(y, mo - 1, 1, 0, 0, 0, 0).getTime(), until: new Date(y, mo, 0, 23, 59, 59, 999).getTime() };
  }
  if (gran === "week") {
    const m = String(key).match(/^(\d{4})-W(\d{2})$/);
    if (!m) return null;
    const y = Number(m[1]), w = Number(m[2]);
    const jan4 = new Date(y, 0, 4, 0, 0, 0, 0);
    const day = (jan4.getDay() + 6) % 7;
    const week1Monday = new Date(y, 0, 4 - day, 0, 0, 0, 0);
    const since = new Date(week1Monday.getFullYear(), week1Monday.getMonth(), week1Monday.getDate() + (w - 1) * 7, 0, 0, 0, 0).getTime();
    const until = new Date(since);
    until.setDate(until.getDate() + 6);
    until.setHours(23, 59, 59, 999);
    return { since, until: until.getTime() };
  }
  return null;
}
