/* =========================================================
         Active color map (built-ins + per-file @define)
         ========================================================= */
let activeColorMap = Object.create(null);
let activeColorRe = null;

hljs.registerLanguage("emd", (hljs) => {
  const markdown = hljs.getLanguage("markdown");

  return {
    ...markdown,
    name: "EMD",
    contains: [
      ...markdown.contains,

      // @define name value
      {
        scope: "meta",
        begin: /^@define\b/,
        end: /$/,
        contains: [
          {
            scope: "keyword",
            begin: /@define/,
          },
          {
            scope: "variable",
            begin: /\b[a-zA-Z_-][\w-]*(?=\s)/,
          },
          {
            scope: "number",
            begin: /#[0-9a-fA-F]{3,8}\b/,
          },
        ],
      },
    ],
  };
});

(function seedActiveColors() {
  for (const [k, v] of Object.entries(COLORS)) activeColorMap[k] = v;
  rebuildColorRegex();
})();

function rebuildColorRegex() {
  const names = Object.keys(activeColorMap).sort((a, b) => b.length - a.length);
  activeColorRe = new RegExp("\\$(" + names.join("|") + ")\\b", "g");
}

function refreshColorClasses(theme = currentTheme) {
  const styleEl = document.getElementById("dynamic-color-styles");
  if (!styleEl) return;
  const isLight = theme === "light";
  const pageBg = THEMES[theme]["--bg"];
  const bgStrength = isLight ? 0.12 : 0.2;
  let css = "";
  for (const [name, variants] of Object.entries(activeColorMap)) {
    const fg = isLight ? variants.deep : variants.bright;
    const tintBase = fg;
    const bg = blend(pageBg, tintBase, bgStrength);
    css += `.cc-${name}{color:${fg};background:${bg};}\n`;
  }
  styleEl.textContent = css;
}

(function injectColorCSS() {
  const el = document.createElement("style");
  el.id = "dynamic-color-styles";
  document.head.appendChild(el);
  refreshColorClasses(currentTheme);
})();

/* =========================================================
         Math rendering (KaTeX)
         ========================================================= */
function renderMath(tex, displayMode) {
  const trimmed = tex.trim();
  if (!trimmed) return "";
  if (window.katex && typeof window.katex.renderToString === "function") {
    try {
      return window.katex.renderToString(trimmed, {
        displayMode: !!displayMode,
        throwOnError: false,
        strict: "ignore",
        output: "html",
      });
    } catch (e) {
      /* fall through */
    }
  }
  return '<code class="math-error">' + escapeHtml(trimmed) + "</code>";
}

/* =========================================================
         Helpers
         ========================================================= */
const PH_OPEN = "\u0000";
const PH_CLOSE = "\u0001";

function mkPlaceholder(idx) {
  return PH_OPEN + "PH" + idx + PH_CLOSE;
}
const PH_RESTORE_RE = new RegExp(PH_OPEN + "PH(\\d+)" + PH_CLOSE, "g");

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* =========================================================
         @define extraction
         ---------------------------------------------------------
         Consumes lines of the form:
           @define <name> <#hex> [description]
         at the top of the source (outside code fences). Replaces
         the consumed line with an empty string to preserve line
         indices used by interactive task checkboxes.
         ========================================================= */
function extractDefines(md) {
  const lines = md.split(/\r?\n/);
  const defines = [];
  const keep = [];
  let description = "";
  let inCode = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      keep.push(line);
      continue;
    }
    if (!inCode) {
      const descriptionMatch = line.match(/^@description(?:\s+(.*))?$/i);
      if (descriptionMatch) {
        if (!description) description = (descriptionMatch[1] || "").trim();
        keep.push("");
        continue;
      }

      const m = line.match(
        /^@define\s+(\S+)\s+(#[0-9a-fA-F]{3,8})(?:\s+(.*))?$/,
      );
      if (m) {
        const name = m[1].toLowerCase();
        if (/^[a-z][a-z0-9_-]*$/.test(name)) {
          defines.push({
            name,
            hex: normalizeHex(m[2]),
            description: (m[3] || "").trim(),
          });
          keep.push(""); // preserve line count
          continue;
        }
      }
    }
    keep.push(line);
  }
  return { defines, description, remaining: keep.join("\n") };
}

function normalizeHex(h) {
  h = h.toLowerCase();
  if (h.length === 4) {
    return "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  }
  if (h.length === 9) {
    return h.slice(0, 7);
  }
  return h;
}

function buildColorMap(defines) {
  activeColorMap = Object.create(null);
  for (const [k, v] of Object.entries(COLORS)) activeColorMap[k] = v;
  for (const def of defines) {
    activeColorMap[def.name] = {
      bright: def.hex,
      deep: blend(def.hex, "#000000", 0.4),
    };
  }
  rebuildColorRegex();
}

/* =========================================================
         Inline parsing
         ========================================================= */
function inlineMd(text, processSpoilers = true) {
  const placeholders = [];
  const push = (html) => {
    placeholders.push(html);
    return mkPlaceholder(placeholders.length - 1);
  };

  let s = text;

  // 1. inline code (always on)
  s = s.replace(/`([^`]+)`/g, (_, body) =>
    push("<code>" + escapeHtml(body) + "</code>"),
  );

  // 2. autolinks
  s = s.replace(/<(https?:\/\/[^>\s]+)>/g, (_, url) => {
    const safe = escapeHtml(url);
    return push(
      '<a href="' +
        safe +
        '" target="_blank" rel="noopener noreferrer">' +
        safe +
        "</a>",
    );
  });

  // 3. images
  if (settings.enableImages) {
    s = s.replace(
      /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
      (_, alt, src, title) => {
        const titleAttr = title ? ' title="' + escapeHtml(title) + '"' : "";
        return push(
          '<img src="' +
            escapeHtml(src) +
            '" alt="' +
            escapeHtml(alt) +
            '" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Open image preview: ' +
            escapeHtml(alt || "image") +
            '"' +
            titleAttr +
            ' loading="lazy">',
        );
      },
    );
  } else {
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt) =>
      push("<em>[image: " + escapeHtml(alt || "untitled") + "]</em>"),
    );
  }

  // 4. links (always)
  s = s.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_, txt, href, title) => {
      const titleAttr = title ? ' title="' + escapeHtml(title) + '"' : "";
      return push(
        '<a href="' +
          escapeHtml(href) +
          '" target="_blank" rel="noopener noreferrer"' +
          titleAttr +
          ">" +
          escapeHtml(txt) +
          "</a>",
      );
    },
  );

  // 5. math (conditional)
  if (settings.enableMath) {
    s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, body) =>
      push(renderMath(body, true)),
    );
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, body) =>
      push(renderMath(body, true)),
    );
    s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, body) =>
      push(renderMath(body, false)),
    );
    s = s.replace(
      /(?<![\\$])\$(?![\s$])([^\n$]+?)(?<!\s)\$(?![\d$])/g,
      (whole, body) => {
        if (
          activeColorMap[body.trim().toLowerCase()] &&
          !whole.startsWith("$ ")
        ) {
          return whole;
        }
        return push(renderMath(body, false));
      },
    );
  }

  // 6. escape remaining raw text
  s = escapeHtml(s);

  // 7. inline formatting
  s = s.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/__(.+?)__/g, "<strong>$1</strong>");
  s = s.replace(/\*(.+?)\*/g, "<em>$1</em>");
  s = s.replace(/(?<![A-Za-z0-9])_([^_\n]+?)_(?![A-Za-z0-9])/g, "<em>$1</em>");
  s = s.replace(/~~(.+?)~~/g, "<del>$1</del>");

  if (settings.enableHighlights) {
    s = s.replace(/==(.+?)==/g, "<mark>$1</mark>");
  }
  if (settings.enableSpoilers && processSpoilers) {
    s = s.replace(
      /\|\|(.+?)\|\|/g,
      '<span class="spoiler" role="button" tabindex="0" aria-pressed="false">$1</span>',
    );
  }

  // 8. restore placeholders
  s = s.replace(PH_RESTORE_RE, (_, i) => placeholders[parseInt(i, 10)]);
  return s;
}

/* =========================================================
         Colour spans
         ========================================================= */
function splitColors(text, state) {
  const segments = [];
  let pos = 0;
  let m;
  activeColorRe.lastIndex = 0;
  while ((m = activeColorRe.exec(text)) !== null) {
    if (m.index > pos)
      segments.push({ text: text.slice(pos, m.index), color: state });
    const name = m[1];
    state = state === name ? null : name;
    pos = m.index + m[0].length;
  }
  if (pos < text.length) segments.push({ text: text.slice(pos), color: state });
  return { segments, state };
}

function joinSegments(lines, joiner) {
  const merged = [];
  let pendingJoin = false;
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) pendingJoin = true;
    for (const seg of lines[i]) {
      let text = seg.text;
      if (pendingJoin) {
        text = joiner + text;
        pendingJoin = false;
      }
      const last = merged[merged.length - 1];
      if (last && last.color === seg.color) last.text += text;
      else merged.push({ text, color: seg.color });
    }
  }
  return merged;
}

function renderSegments(segments) {
  const source = segments.map((seg) => seg.text).join("");
  const renderRange = (start, end) => {
    let out = "";
    let offset = 0;
    for (const seg of segments) {
      const segStart = offset;
      const segEnd = segStart + seg.text.length;
      offset = segEnd;
      const partStart = Math.max(start, segStart);
      const partEnd = Math.min(end, segEnd);
      if (partStart >= partEnd) continue;

      let html = inlineMd(
        seg.text.slice(partStart - segStart, partEnd - segStart),
        false,
      );
      if (seg.color && settings.enableColors) {
        html = '<span class="cc-' + seg.color + '">' + html + "</span>";
      }
      out += html;
    }
    return out;
  };

  if (!settings.enableSpoilers) return renderRange(0, source.length);

  let out = "";
  let cursor = 0;
  const spoilerRe = /\|\|(.+?)\|\|/g;
  let match;
  while ((match = spoilerRe.exec(source)) !== null) {
    out += renderRange(cursor, match.index);
    out +=
      '<span class="spoiler" role="button" tabindex="0" aria-pressed="false">' +
      renderRange(match.index + 2, match.index + match[0].length - 2) +
      "</span>";
    cursor = match.index + match[0].length;
  }
  return out + renderRange(cursor, source.length);
}

/* =========================================================
         Table helpers
         ========================================================= */
function isTableSeparator(line) {
  return /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (s[i] === "|") {
      cells.push(cur.trim());
      cur = "";
    } else cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

function parseAlignment(sep) {
  sep = sep.trim();
  const l = sep.startsWith(":");
  const r = sep.endsWith(":");
  if (l && r) return "center";
  if (r) return "right";
  if (l) return "left";
  return "";
}

/* =========================================================
         Block math extraction — preserves line count
         ========================================================= */
function extractBlockMath(md, blocks) {
  const replaceFn = (_, pre, body) => {
    const newlinesInBody = (body.match(/\n/g) || []).length;
    blocks.push(body);
    return (
      pre +
      PH_OPEN +
      "BM" +
      (blocks.length - 1) +
      PH_CLOSE +
      "\n".repeat(newlinesInBody)
    );
  };
  md = md.replace(/(^|\n)[ \t]*\\\[([\s\S]+?)\\\][ \t]*(?=\n|$)/g, replaceFn);
  md = md.replace(/(^|\n)[ \t]*\$\$([\s\S]+?)\$\$[ \t]*(?=\n|$)/g, replaceFn);
  return md;
}

/* =========================================================
         Palette footer
         ========================================================= */
function renderPaletteFooter(defines, position) {
  let html =
    '<div class="palette-footer' + (position === "top" ? " at-top" : "") + '">';
  html += '<div class="palette-title">Colors in this file</div>';
  html += '<div class="palette-items">';
  for (const def of defines) {
    html +=
      '<div class="palette-item">' +
      '<span class="palette-swatch" style="background:' +
      def.hex +
      '"></span>' +
      "<code>$" +
      escapeHtml(def.name) +
      "</code>" +
      (def.description
        ? ' <span class="palette-desc">— ' +
          escapeHtml(def.description) +
          "</span>"
        : "") +
      "</div>";
  }
  html += "</div></div>";
  return html;
}

/* =========================================================
         Markdown renderer
         ========================================================= */
function renderMarkdown(md) {
  // 1. Custom color defines
  const { defines, remaining } = extractDefines(md);
  buildColorMap(defines);
  refreshColorClasses(currentTheme);

  // 2. Block math (conditional)
  const mathBlocks = [];
  let body = remaining;
  if (settings.enableMath) {
    body = extractBlockMath(body, mathBlocks);
  }

  const lines = body.split(/\r?\n/);
  const tokens = [];
  let colorState = null;
  let inCode = false;
  let codeLang = "";
  let codeBuf = null;

  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li];

    const fenceMatch = raw.match(/^\s*```(\S*)\s*$/);
    if (fenceMatch) {
      if (!inCode) {
        inCode = true;
        codeLang = fenceMatch[1] || "";
        codeBuf = [];
      } else {
        tokens.push({
          type: "code",
          lang: codeLang,
          text: codeBuf.join("\n"),
        });
        inCode = false;
        codeBuf = null;
        codeLang = "";
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(raw);
      continue;
    }

    const bmMatch = raw.match(new RegExp(PH_OPEN + "BM(\\d+)" + PH_CLOSE));
    if (bmMatch) {
      tokens.push({
        type: "display-math",
        index: parseInt(bmMatch[1], 10),
      });
      continue;
    }

    if (raw.trim() === "") {
      tokens.push({ type: "blank" });
      continue;
    }

    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(raw)) {
      tokens.push({ type: "hr" });
      continue;
    }

    if (
      settings.enableTables &&
      raw.includes("|") &&
      li + 1 < lines.length &&
      isTableSeparator(lines[li + 1])
    ) {
      const header = splitTableRow(raw);
      const aligns = splitTableRow(lines[li + 1]).map(parseAlignment);
      const rows = [];
      li += 2;
      while (
        li < lines.length &&
        lines[li].trim() !== "" &&
        lines[li].includes("|")
      ) {
        const cells = splitTableRow(lines[li]);
        while (cells.length < header.length) cells.push("");
        cells.length = header.length;
        rows.push(cells);
        li++;
      }
      li--;
      tokens.push({ type: "table", header, aligns, rows });
      continue;
    }

    let type = "para";
    let content = raw;
    let indent = 0;
    let task = false;
    let checked = false;
    let m;

    if ((m = raw.match(/^(#{1,6})\s+(.*)$/))) {
      type = "h" + m[1].length;
      content = m[2];
    } else if ((m = raw.match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)$/))) {
      type = "ul";
      indent = m[1].length;
      task = true;
      checked = m[2] !== " ";
      content = m[3];
    } else if ((m = raw.match(/^(\s*)[-*+]\s+(.*)$/))) {
      type = "ul";
      indent = m[1].length;
      content = m[2];
    } else if ((m = raw.match(/^(\s*)\d+\.\s+(.*)$/))) {
      type = "ol";
      indent = m[1].length;
      content = m[2];
    } else if ((m = raw.match(/^(\s*)>\s?(.*)$/))) {
      type = "quote";
      content = m[2];
    }

    const parsed = splitColors(content, colorState);
    colorState = parsed.state;

    if (type === "ul" || type === "ol") {
      tokens.push({
        type,
        segments: parsed.segments,
        indent,
        task,
        checked,
        lineNo: li,
      });
    } else {
      tokens.push({ type, segments: parsed.segments });
    }
  }

  if (inCode && codeBuf) {
    tokens.push({
      type: "code",
      lang: codeLang,
      text: codeBuf.join("\n"),
    });
  }

  function renderCode(t) {
    const result = t.lang
      ? hljs.highlight(t.text, { language: t.lang })
      : hljs.highlight(t.text, { language: "text" });

    const lang = t.lang || result.language || "text";
    const languageText = `<small>${lang.toUpperCase()}</small>`;

    return (
      `<pre><code class="hljs language-${lang}">` +
      result.value +
      `</code>${languageText}</pre>`
    );
  }

  let html = "";
  if (settings.colorPalettePosition === "top" && defines.length > 0) {
    html += renderPaletteFooter(defines, "top");
  }
  let i = 0;
  const n = tokens.length;

  function renderList(baseIndent) {
    const startType = tokens[i].type;
    const isTaskBlock = tokens[i].task;
    let out = "<" + startType + (isTaskBlock ? ' class="task-list"' : "") + ">";

    while (i < n) {
      const t = tokens[i];
      if ((t.type !== "ul" && t.type !== "ol") || t.indent < baseIndent) break;
      if (t.indent > baseIndent) {
        out += renderList(t.indent);
        continue;
      }

      i++;
      let inner = renderSegments(t.segments);

      let nested = "";
      if (
        i < n &&
        (tokens[i].type === "ul" || tokens[i].type === "ol") &&
        tokens[i].indent > baseIndent
      ) {
        nested = renderList(tokens[i].indent);
      }

      if (t.task) {
        const doneCls = t.checked ? " done" : "";
        const interactive = settings.enableTaskInteractive;
        const inputAttrs = interactive
          ? ' data-line="' + t.lineNo + '" aria-label="Toggle task"'
          : ' disabled aria-label="Task"';
        out +=
          '<li class="task-item' +
          doneCls +
          '">' +
          '<input type="checkbox"' +
          (t.checked ? " checked" : "") +
          inputAttrs +
          ">" +
          '<span class="task-body">' +
          inner +
          "</span>" +
          nested +
          "</li>";
      } else {
        out += "<li>" + inner + nested + "</li>";
      }
    }

    out += "</" + startType + ">";
    return out;
  }

  while (i < n) {
    const t = tokens[i];

    if (t.type === "blank") {
      i++;
      continue;
    }

    if (t.type === "display-math") {
      html += renderMath(mathBlocks[t.index], true);
      i++;
      continue;
    }

    if (t.type === "code") {
      html += renderCode(t);
      i++;
      continue;
    }

    if (t.type === "hr") {
      html += "<hr>";
      i++;
      continue;
    }

    if (/^h[1-6]$/.test(t.type)) {
      html +=
        "<" + t.type + ">" + renderSegments(t.segments) + "</" + t.type + ">";
      i++;
      continue;
    }

    if (t.type === "table") {
      const headerHtml = t.header
        .map((h, idx) => {
          const align = t.aligns[idx];
          const style = align ? ' style="text-align:' + align + '"' : "";
          return (
            "<th" +
            style +
            ">" +
            renderSegments(splitColors(h, null).segments) +
            "</th>"
          );
        })
        .join("");
      const bodyHtml = t.rows
        .map((row) => {
          const cells = row
            .map((c, idx) => {
              const align = t.aligns[idx];
              const style = align ? ' style="text-align:' + align + '"' : "";
              return (
                "<td" +
                style +
                ">" +
                renderSegments(splitColors(c, null).segments) +
                "</td>"
              );
            })
            .join("");
          return "<tr>" + cells + "</tr>";
        })
        .join("");
      html +=
        '<div class="table-wrap"><table><thead><tr>' +
        headerHtml +
        "</tr></thead><tbody>" +
        bodyHtml +
        "</tbody></table></div>";
      i++;
      continue;
    }

    if (t.type === "ul" || t.type === "ol") {
      html += renderList(t.indent);
      continue;
    }

    if (t.type === "quote") {
      const qlines = [];
      while (i < n && tokens[i].type === "quote") {
        qlines.push(tokens[i].segments);
        i++;
      }
      html +=
        "<blockquote>" +
        renderSegments(joinSegments(qlines, " ")) +
        "</blockquote>";
      continue;
    }

    const plines = [];
    while (i < n && tokens[i].type === "para") {
      plines.push(tokens[i].segments);
      i++;
    }
    const body = renderSegments(joinSegments(plines, ""));
    if (body.trim() !== "") html += "<p>" + body + "</p>";
  }

  if (settings.colorPalettePosition === "bottom" && defines.length > 0) {
    html += renderPaletteFooter(defines, "bottom");
  }
  return html;
}
