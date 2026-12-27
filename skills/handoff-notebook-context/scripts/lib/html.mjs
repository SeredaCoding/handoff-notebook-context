// Small self-contained HTML shell shared by the generated notebook views.

import { escapeHtml } from "./common.mjs";

const BASE_CSS = `
:root { --bg:#f6f5f1; --panel:#fffdf8; --ink:#1e2328; --muted:#6b7280; --line:#d9d6cc; --accent:#0f766e; --accent-soft:#d9efec; --warn:#b45309; --bad:#b91c1c; --ok:#15803d; --blue:#1d4ed8; --violet:#6d28d9; }
@media (prefers-color-scheme: dark) { :root { --bg:#14171a; --panel:#1c2125; --ink:#e8e6df; --muted:#9ca3af; --line:#31383f; --accent:#5eead4; --accent-soft:#123b38; --warn:#f59e0b; --bad:#f87171; --ok:#4ade80; --blue:#93c5fd; --violet:#c4b5fd; } }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.55 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
a { color:var(--accent); text-decoration:none; } a:hover { text-decoration:underline; }
header.top { padding:22px 28px 14px; border-bottom:1px solid var(--line); background:var(--panel); }
header.top h1 { margin:0 0 4px; font-size:22px; letter-spacing:-0.01em; }
header.top p { margin:0; color:var(--muted); font-size:13px; }
nav { display:flex; gap:14px; flex-wrap:wrap; margin-top:12px; font-size:13px; }
nav a { padding:4px 0; border-bottom:2px solid transparent; color:var(--muted); }
nav a.active, nav a:hover { color:var(--ink); border-bottom-color:var(--accent); text-decoration:none; }
main { padding:22px 28px 60px; max-width:1280px; margin:0 auto; }
.grid { display:grid; gap:16px; }
.cards { grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); }
.card { background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:16px; }
.metric .n { font-size:26px; font-weight:650; letter-spacing:-0.02em; }
.metric .l { color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:0.05em; }
.badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:11px; line-height:1.5; border:1px solid var(--line); color:var(--muted); background:transparent; white-space:nowrap; }
.badge.agent { color:var(--blue); border-color:color-mix(in srgb, var(--blue) 35%, transparent); }
.badge.status-done { color:var(--ok); border-color:color-mix(in srgb, var(--ok) 35%, transparent); }
.badge.status-progress { color:var(--warn); border-color:color-mix(in srgb, var(--warn) 35%, transparent); }
.badge.status-blocked { color:var(--bad); border-color:color-mix(in srgb, var(--bad) 35%, transparent); }
.muted { color:var(--muted); } .small { font-size:12px; } .mono { font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size:12px; }
.controls { display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin:14px 0 20px; }
input, select, button { font:inherit; color:inherit; background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:7px 10px; }
button { cursor:pointer; } button:hover { border-color:var(--accent); }
h2 { font-size:17px; margin:26px 0 10px; }
h3 { font-size:14px; margin:0 0 4px; }
table { border-collapse:collapse; width:100%; font-size:13px; }
th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); vertical-align:top; }
th { color:var(--muted); font-weight:600; font-size:11px; text-transform:uppercase; letter-spacing:0.05em; }
.day { margin:26px 0 8px; font-size:13px; color:var(--muted); font-weight:600; position:sticky; top:0; background:var(--bg); padding:6px 0; }
.session { border-left:3px solid var(--line); padding:4px 0 14px 16px; margin-left:6px; }
.session.root { border-left-color:var(--accent); }
.session.child { margin-left:28px; border-left-style:dashed; }
.session .meta { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:4px 0; }
.session p { margin:6px 0; } .session ul { margin:4px 0 8px 18px; padding:0; }
.chips { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
.chip { font-size:11px; padding:2px 7px; border-radius:6px; background:var(--accent-soft); color:var(--ink); }
.hidden { display:none !important; }
footer { color:var(--muted); font-size:12px; margin-top:40px; padding-top:14px; border-top:1px solid var(--line); }
pre { white-space:pre-wrap; background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:12px; overflow:auto; }
`;

const NAV_ITEMS = [
  ["timeline.html", "Timeline"],
  ["graph.html", "Graph"],
  ["heatmap.html", "Heatmap"],
  ["threads.html", "Open threads"],
  ["digest.html", "Digest"],
];

export function htmlPage({ title, subtitle = "", project = "", active = "", body = "", script = "", extraCss = "" }) {
  const nav = NAV_ITEMS.map(
    ([href, label]) =>
      `<a href="${href}"${href === active ? ' class="active"' : ""}>${escapeHtml(label)}</a>`
  ).join("");
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${BASE_CSS}${extraCss}</style>
</head>
<body>
<header class="top">
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(subtitle)}${project ? ` · <span class="mono">${escapeHtml(project)}</span>` : ""}</p>
  <nav>${nav}</nav>
</header>
<main>${body}</main>
<footer>Generated locally from handoff ledger.json — no data was uploaded.</footer>
<script>${script}</script>
</body>
</html>
`;
}
