// @author Mateus Sereda - Dev Guimepa - https://github.com/SeredaCoding
// @data 29-12-2026 12:10 | Tipo: criacao | Motivo: Renderer Markdown seguro e offline para o viewer de notas do hub (v0.2.8) | Antes: links .md abriam arquivo bruto | Depois: HTML sanitizado com HTML escapado, listas, tabelas, code fences, checklists e links filtrados

// Safe, dependency-free Markdown renderer for the local hub note viewer.
// Raw HTML is always escaped; javascript:/data:/vbscript: links are dropped.

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function safeUrl(raw) {
  const url = String(raw || "").trim();
  if (!url) return "";
  if (/^(?:javascript|data|vbscript):/i.test(url)) return "";
  if (/^https?:\/\//i.test(url) || /^mailto:/i.test(url) || url.startsWith("#")) return url;
  if (/^\.{0,2}\//.test(url)) return url;
  if (/^[A-Za-z0-9_./-]+(?:[?#].*)?$/.test(url)) return url;
  return "";
}

function inline(text) {
  const codeSpans = [];
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, (_m, code) => {
    codeSpans.push(code);
    return `\u0000C${codeSpans.length - 1}\u0000`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
    const url = safeUrl(href);
    if (!url) return label;
    const external = /^https?:\/\//i.test(url);
    const note = /\.md(?:[?#].*)?$/i.test(url);
    return `<a href="${url}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}${note ? ' data-note-link="1"' : ""}>${label}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  out = out.replace(/\u0000C(\d+)\u0000/g, (_m, idx) => `<code>${codeSpans[Number(idx)] || ""}</code>`);
  return out;
}

function splitRow(line) {
  let row = line.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|")) row = row.slice(0, -1);
  return row.split("|").map((cell) => cell.trim());
}

function isTableSep(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line || "");
}

function startsBlock(line) {
  return /^(#{1,6})\s+/.test(line) || /^```/.test(line) || /^\s*>/.test(line) || /^\s*([-*]|\d+\.)\s+/.test(line) || /^\s*(---|\*\*\*)\s*$/.test(line);
}

function parseBlocks(lines) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(/^```(\w*)\s*$/);
    if (fence) {
      const lang = fence[1] || "";
      const buf = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push(`<pre class="md-code"><code${lang ? ` class="lang-${escapeHtml(lang)}"` : ""}>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*(---|\*\*\*)\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${parseBlocks(buf)}</blockquote>`);
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      out.push(
        `<div class="md-table-wrap"><table><thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join("")}</tr></thead><tbody>${rows
          .map((r) => `<tr>${head.map((_h, idx) => `<td>${inline(r[idx] || "")}</td>`).join("")}</tr>`)
          .join("")}</tbody></table></div>`
      );
      continue;
    }

    const listMatch = line.match(/^\s*([-*]|\d+\.)\s+/);
    if (listMatch) {
      const ordered = /\d+\./.test(listMatch[1]);
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^\s*([-*]|\d+\.)\s+(.*)$/);
        if (!m) break;
        if (/\d+\./.test(m[1]) !== ordered) break;
        const body = m[2];
        const task = body.match(/^\[([ xX])\]\s+(.*)$/);
        if (task) {
          const checked = task[1].toLowerCase() === "x";
          items.push(
            `<li class="md-task"><span class="md-check${checked ? " checked" : ""}" aria-hidden="true">${checked ? "✓" : ""}</span><span>${inline(task[2])}</span></li>`
          );
        } else {
          items.push(`<li>${inline(body)}</li>`);
        }
        i++;
      }
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }

    const para = [];
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1]))) {
      para.push(lines[i].trim());
      i++;
    }
    if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
    else i++;
  }
  return out.join("\n");
}

export function renderMarkdownSafe(markdown) {
  return parseBlocks(String(markdown == null ? "" : markdown).replace(/\r\n?/g, "\n").split("\n"));
}

export { escapeHtml as escapeMarkdownHtml };
