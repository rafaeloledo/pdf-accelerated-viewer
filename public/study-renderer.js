// Lightweight, XSS-safe Markdown renderer for embedded study materials.

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "secao";
}

function safeUrl(raw) {
  const trimmed = raw.trim();
  if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
  return "#";
}

function renderInline(raw) {
  // Extract inline code first so markdown chars inside code stay untouched
  const codes = [];
  let text = String(raw).replace(/`([^`]+)`/g, (_, code) => {
    const idx = codes.length;
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  text = escapeHtml(text);

  // Links [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const href = escapeHtml(safeUrl(url));
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold, italic, strikethrough
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  text = text.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  text = text.replace(/~~([^~]+)~~/g, "<del>$1</del>");

  // Restore inline code
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codes[Number(idx)] ?? "");
  return text;
}

function splitTableRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

export function renderStudyMarkdown(markdown, checkedSet = new Set()) {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  const toc = [];
  let checkCount = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([\w+-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "";
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const langAttr = lang ? ` class="language-${escapeHtml(lang)}"` : "";
      const langBadge = lang ? `<span class="md-code-lang">${escapeHtml(lang)}</span>` : "";
      out.push(
        `<div class="md-code-wrap">${langBadge}<pre><code${langAttr}>${escapeHtml(codeLines.join("\n"))}</code></pre></div>`
      );
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      out.push("<hr />");
      i++;
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,4})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawTitle = headingMatch[2];
      const id = `study-${slugify(rawTitle)}-${toc.length}`;
      if (level === 2) {
        toc.push({ id, title: rawTitle.replace(/\*\*/g, "").replace(/`/g, "") });
      }
      out.push(`<h${level} id="${id}">${renderInline(rawTitle)}</h${level}>`);
      i++;
      continue;
    }

    // Table
    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      const alignments = splitTableRow(lines[i + 1]).map((cell) => {
        if (cell.startsWith(":") && cell.endsWith(":")) return "center";
        if (cell.endsWith(":")) return "right";
        return "left";
      });
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers
        .map((h, idx) => `<th style="text-align:${alignments[idx] || "left"}">${renderInline(h)}</th>`)
        .join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (r) =>
            `<tr>${headers
              .map((_, idx) => `<td style="text-align:${alignments[idx] || "left"}">${renderInline(r[idx] ?? "")}</td>`)
              .join("")}</tr>`
        )
        .join("")}</tbody>`;
      out.push(`<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote / Callout
    if (/^\s*>/.test(line)) {
      const bqLines = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        bqLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      const first = bqLines[0] || "";
      const alertMatch = first.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
      if (alertMatch) {
        const kind = alertMatch[1].toLowerCase();
        const rest = [alertMatch[2], ...bqLines.slice(1)].filter((l) => l.trim() !== "");
        out.push(
          `<blockquote class="md-callout md-callout-${kind}">${rest
            .map((l) => `<p>${renderInline(l)}</p>`)
            .join("")}</blockquote>`
        );
      } else {
        out.push(`<blockquote>${bqLines.filter((l) => l.trim()).map((l) => `<p>${renderInline(l)}</p>`).join("")}</blockquote>`);
      }
      continue;
    }

    // Unordered list / Checklist
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      let isChecklist = false;
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const rawItem = lines[i].replace(/^\s*[-*+]\s+/, "");
        const checkMatch = rawItem.match(/^\[([ xX])\]\s+(.*)$/);
        if (checkMatch) {
          isChecklist = true;
          const idx = checkCount++;
          const checked = checkedSet.has(idx) || (!checkedSet.size && checkMatch[1].toLowerCase() === "x");
          items.push(
            `<li class="md-check-item${checked ? " checked" : ""}"><label><input type="checkbox" data-check-idx="${idx}"${
              checked ? " checked" : ""
            } /><span>${renderInline(checkMatch[2])}</span></label></li>`
          );
        } else {
          items.push(`<li>${renderInline(rawItem)}</li>`);
        }
        i++;
      }
      out.push(`<ul${isChecklist ? ' class="md-checklist"' : ""}>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ""))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^```/.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      out.push(`<p>${renderInline(paraLines.join(" "))}</p>`);
    }
  }

  return { html: out.join("\n"), toc, totalChecks: checkCount };
}
