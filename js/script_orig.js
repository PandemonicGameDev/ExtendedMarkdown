"use strict";

/* =========================================================
         Built-in palette
         ========================================================= */

function hexToRgb(h) {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}
function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function blend(hex1, hex2, t) {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/* =========================================================
         Settings
         ========================================================= */
const STORAGE_KEY_SETTINGS = "md-viewer-settings";

const DEFAULT_SETTINGS = {
  theme: "dark",
  fontSize: 16,
  lineHeight: 1.72,
  contentWidth: 760,
  fontFamily: "sans",
  mobilePenSide: "right",
  mobileSettingsPosition: "opposite",
  enableMath: true,
  enableTables: true,
  enableImages: true,
  enableSpoilers: true,
  enableHighlights: true,
  enableColors: true,
  enableTaskInteractive: true,
  colorPalettePosition: "off",
  confirmTabDelete: true,
};

const FONT_FAMILIES = {
  sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  serif:
    'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, "Times New Roman", serif',
  mono: 'ui-monospace, "Cascadia Code", "SF Mono", Menlo, Consolas, monospace',
};

const RENDER_SETTINGS = new Set([
  "enableMath",
  "enableTables",
  "enableImages",
  "enableSpoilers",
  "enableHighlights",
  "enableColors",
  "enableTaskInteractive",
  "colorPalettePosition",
]);

class XStateToggle {
  constructor(select) {
    this.select =
      typeof select === "string" ? document.querySelector(select) : select;

    if (!this.select || this.select.tagName !== "SELECT") return;

    this.container = this.select.parentElement;

    this.render();

    this.select.addEventListener("change", () => {
      this.update();
    });
  }

  render() {
    this.states = [...this.select.options].map((option) => ({
      label: option.textContent.trim(),
      value: option.value,
    }));

    this.container.classList.add("x-toggle");

    this.toggle = document.createElement("div");
    this.toggle.className = "x-toggle-options";
    this.toggle.setAttribute("role", "group");

    this.toggle.innerHTML = this.states
      .map(
        (state, index) => `
                  <button
                      type="button"
                      class="x-toggle-option"
                      data-index="${index}"
                      aria-pressed="${state.value === this.select.value}"
                  >${state.label}</button>
              `,
      )
      .join("");

    this.container.appendChild(this.toggle);

    this.toggle.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;

      const index = Number(button.dataset.index);
      const state = this.states[index];

      this.select.value = state.value;

      this.select.dispatchEvent(
        new Event("change", {
          bubbles: true,
        }),
      );

      this.update();
    });

    this.update();
  }

  update() {
    const index = this.states.findIndex(
      (state) => state.value === this.select.value,
    );

    this.toggle.style.setProperty("--x-active", index);
    this.toggle.style.setProperty("--x-count", this.states.length);

    this.toggle.querySelectorAll("button").forEach((button, i) => {
      button.classList.toggle("active", i === index);
      button.setAttribute("aria-pressed", i === index);
    });
  }
}

let settings = loadSettings();

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const loaded = { ...DEFAULT_SETTINGS, ...parsed };

        if (typeof loaded.theme === "number") {
          if (loaded.theme >= 1) loaded.theme = "light";
          else if (loaded.theme > 0.25 && loaded.theme < 0.75)
            loaded.theme = "midnight";
          else loaded.theme = "dark";
        }
        if (!["dark", "midnight", "light"].includes(loaded.theme)) {
          loaded.theme = "dark";
        }

        if (
          !Object.prototype.hasOwnProperty.call(parsed, "colorPalettePosition")
        ) {
          loaded.colorPalettePosition =
            parsed.showColorPaletteFooter === true ? "bottom" : "off";
        } else if (
          !["off", "top", "bottom"].includes(loaded.colorPalettePosition)
        ) {
          loaded.colorPalettePosition = "off";
        }
        delete loaded.showColorPaletteFooter;
        if (!["left", "right"].includes(loaded.mobilePenSide)) {
          loaded.mobilePenSide = DEFAULT_SETTINGS.mobilePenSide;
        }
        if (
          !["opposite", "next-to", "above"].includes(
            loaded.mobileSettingsPosition,
          )
        ) {
          loaded.mobileSettingsPosition =
            DEFAULT_SETTINGS.mobileSettingsPosition;
        }

        return loaded;
      }
    }
  } catch (_) {}
  return { ...DEFAULT_SETTINGS };
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (_) {}
}

/* =========================================================
         Theme engine
         ========================================================= */
const root = document.documentElement;

const DARK = {
  "--bg": "#1e1e1e",
  "--bg-soft": "#252525",
  "--bg-code": "#2a2a2a",
  "--fg": "#d4d4d4",
  "--fg-dim": "#8a8a8a",
  "--border": "#333",
  "--accent": "#6bb6ff",
  "--toolbar-bg": "rgba(30, 30, 30, 0.88)",
  "--toolbar-border": "#333",
  "--button-bg": "#2b2b2b",
  "--button-border": "#3a3a3a",
  "--button-fg": "#e2e2e2",
  "--button-hover-bg": "#363636",
  "--button-hover-border": "#4a4a4a",
  "--button-active-bg": "#404040",
  "--modal-bg": "rgba(0, 0, 0, .72)",
  "--modal-inner-bg": "#242424",
  "--modal-border": "#3a3a3a",
  "--editor-bg": "#1c1c1c",
  "--editor-fg": "#e0e0e0",
  "--status-bg": "#333",
  "--status-border": "#444",
  "--status-fg": "#ececec",
  "--heading-fg": "#fff",
  "--heading-border": "#3a3a3a",
  "--heading-border-light": "#2f2f2f",
  "--blockquote-bg": "#252525",
  "--blockquote-border": "#4a4a4a",
  "--blockquote-fg": "#b4b4b4",
  "--hr-border": "#3a3a3a",
  "--code-bg": "#2a2a2a",
  "--code-fg": "#ff9a76",
  "--pre-bg": "#252525",
  "--pre-border": "#333",
  "--pre-code-fg": "#e0e0e0",
  "--table-head-bg": "#2c2c2c",
  "--table-border": "#3a3a3a",
  "--highlight-bg": "rgba(255, 208, 0, 0.22)",
  "--highlight-fg": "#ffe58a",
  "--spoiler-bg": "#4d4d4d",
};

const LIGHT = {
  "--bg": "#f5f5f5",
  "--bg-soft": "#eaeaea",
  "--bg-code": "#e0e0e0",
  "--fg": "#1a1a1a",
  "--fg-dim": "#5a5a5a",
  "--border": "#d0d0d0",
  "--accent": "#1a6eb5",
  "--toolbar-bg": "rgba(245, 245, 245, 0.88)",
  "--toolbar-border": "#d0d0d0",
  "--button-bg": "#e0e0e0",
  "--button-border": "#c0c0c0",
  "--button-fg": "#1a1a1a",
  "--button-hover-bg": "#d0d0d0",
  "--button-hover-border": "#b0b0b0",
  "--button-active-bg": "#c0c0c0",
  "--modal-bg": "rgba(0, 0, 0, .35)",
  "--modal-inner-bg": "#ffffff",
  "--modal-border": "#d0d0d0",
  "--editor-bg": "#ffffff",
  "--editor-fg": "#1a1a1a",
  "--status-bg": "#e0e0e0",
  "--status-border": "#c0c0c0",
  "--status-fg": "#1a1a1a",
  "--heading-fg": "#000000",
  "--heading-border": "#c0c0c0",
  "--heading-border-light": "#d8d8d8",
  "--blockquote-bg": "#eaeaea",
  "--blockquote-border": "#aaaaaa",
  "--blockquote-fg": "#3a3a3a",
  "--hr-border": "#c0c0c0",
  "--code-bg": "#e0e0e0",
  "--code-fg": "#b83b1b",
  "--pre-bg": "#eaeaea",
  "--pre-border": "#d0d0d0",
  "--pre-code-fg": "#1a1a1a",
  "--table-head-bg": "#e0e0e0",
  "--table-border": "#c8c8c8",
  "--highlight-bg": "rgba(255, 200, 0, 0.28)",
  "--highlight-fg": "#6b4a00",
  "--spoiler-bg": "#2a2a2a",
};

const MIDNIGHT = {
  ...DARK,

  "--bg": "#141a26",
  "--bg-soft": "#1b2535",
  "--bg-code": "#222f43",
  "--fg": "#d2dbea",
  "--fg-dim": "#8496b3",
  "--border": "#2b3b52",
  "--accent": "#70baff",

  "--toolbar-bg": "rgba(20, 26, 38, 0.88)",
  "--toolbar-border": "#2b3b52",

  "--button-bg": "#202c40",
  "--button-border": "#34445c",
  "--button-fg": "#d2dbea",
  "--button-hover-bg": "#2a3a53",
  "--button-hover-border": "#405776",
  "--button-active-bg": "#344a68",

  "--modal-inner-bg": "#1b2535",
  "--modal-border": "#34445c",

  "--editor-bg": "#141a26",
  "--editor-fg": "#d2dbea",

  "--status-bg": "#25344a",
  "--status-border": "#34445c",
  "--status-fg": "#d2dbea",

  "--heading-fg": "#eaf2ff",
  "--heading-border": "#34445c",
  "--heading-border-light": "#26364d",

  "--blockquote-bg": "#1b2535",
  "--blockquote-border": "#405776",
  "--blockquote-fg": "#a9bad3",

  "--hr-border": "#34445c",
  "--code-bg": "#222f43",
  "--code-fg": "#82c5ff",

  "--pre-bg": "#1b2535",
  "--pre-border": "#2b3b52",
  "--pre-code-fg": "#d2dbea",

  "--table-head-bg": "#222f43",
  "--table-border": "#34445c",

  "--highlight-bg": "rgba(80, 160, 255, 0.2)",
  "--highlight-fg": "#a8d5ff",

  "--spoiler-bg": "#d2dbea",
};

const THEMES = {
  dark: DARK,
  midnight: MIDNIGHT,
  light: LIGHT,
};

let currentTheme = "dark";

function applyTheme(theme) {
  if (!THEMES[theme]) return;

  currentTheme = theme;

  const palette = THEMES[theme];

  for (const [key, value] of Object.entries(palette)) {
    root.style.setProperty(key, value);
  }

  const colorScheme = document.querySelector('meta[name="color-scheme"]');
  if (colorScheme) {
    colorScheme.content = theme === "light" ? "light" : "dark";
  }

  refreshColorClasses(theme);
}

/* =========================================================
         Active color map (built-ins + per-file @define)
         ========================================================= */
let activeColorMap = Object.create(null);
let activeColorRe = null;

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
      const cls = t.lang ? ' class="language-' + escapeHtml(t.lang) + '"' : "";
      html += "<pre><code" + cls + ">" + escapeHtml(t.text) + "</code></pre>";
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
    const body = renderSegments(joinSegments(plines, " "));
    if (body.trim() !== "") html += "<p>" + body + "</p>";
  }

  if (settings.colorPalettePosition === "bottom" && defines.length > 0) {
    html += renderPaletteFooter(defines, "bottom");
  }

  return html;
}

/* =========================================================
         Sample content
         ========================================================= */
const SAMPLE = `@description A simple sample page demonstrating Markdown Viewer features.
@define coral #ff7f50
@define sky #87ceeb atmosphere
@define amber #ffbf00 warning highlight

# Markdown Viewer

A portable markdown reader with **math**, tables, task lists, spoilers,
and custom color definitions. Open the ⚙️ **Settings** menu to tweak
appearance and rendering.

## Custom colors

Define colors at the top of the file with \`@define\`:

\`\`\`
@define orange #ffaa00 dates
@define coral #ff7f50
\`\`\`

Use them just like built-in colors:

$coral This is coral. $coral

$sky Sky blue, with a description. $sky

$amber Amber warning. $amber

## Standard markdown

- **Bold**, *italic*, ***both***, ~~strikethrough~~, ==highlight==
- [Links](https://example.com "with title") and <https://example.com>
- Inline \`code\` too

1. First item
2. Second item

> A blockquote.

---

## Math

Inline: \\( E = mc^2 \\), $a^2 + b^2 = c^2$, $\\sum_{i=1}^{n} i$.

Display:

\\[
\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}
\\]

$$
\\frac{\\partial}{\\partial t}\\Psi =
\\frac{i\\hbar}{2m}\\nabla^2\\Psi
$$

## Tables

| Language | Year | Paradigm        |
|:---------|-----:|:---------------:|
| C        | 1972 | imperative      |
| Python   | 1991 | multi-paradigm  |
| Rust     | 2010 | systems         |

## Task lists

- [x] Add math
- [x] Add tables
- [x] Add clickable tasks
- [ ] Conquer the world

## Spoilers

The mystery word is ||pineapple|| — click to reveal.
Nested formatting works too: ||**bold** and \`code\` and $e^{i\\pi} = -1$||.

## Nested lists

- Top level
  - Second level
    - Third level
  - Back to second
- Back to top

## Images

![Sample](https://placehold.co/320x60/6bb6ff/white/png?text=Markdown+Viewer "Sample image")

\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`

$green Thanks for reading! $green`;

/* =========================================================
         Tabs state & persistence
         ========================================================= */
const STORAGE_KEY_TABS = "md-viewer-tabs";
const STORAGE_KEY_CONTENT_OLD = "md-viewer-content";

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function sanitizeTabsState(parsed) {
  if (!parsed || typeof parsed !== "object") return null;
  if (!parsed.tabs || typeof parsed.tabs !== "object") return null;
  if (!Array.isArray(parsed.order)) return null;
  if (typeof parsed.active !== "string") return null;

  const cleanTabs = Object.create(null);
  for (const key of Object.keys(parsed.tabs)) {
    if (typeof parsed.tabs[key] === "string") cleanTabs[key] = parsed.tabs[key];
  }

  const order = parsed.order.filter(
    (n) => typeof n === "string" && hasOwn(cleanTabs, n),
  );
  if (order.length === 0) return null;

  const active = hasOwn(cleanTabs, parsed.active) ? parsed.active : order[0];
  return { order, active, tabs: cleanTabs };
}

function loadTabsState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TABS);
    if (raw) {
      const clean = sanitizeTabsState(JSON.parse(raw));
      if (clean) return clean;
    }
  } catch (_) {}

  let oldContent = null;
  try {
    oldContent = localStorage.getItem(STORAGE_KEY_CONTENT_OLD);
  } catch (_) {}

  const tabs = Object.create(null);
  tabs.main = oldContent && oldContent.trim() ? oldContent : SAMPLE;
  return { order: ["main"], active: "main", tabs };
}

let tabsState = loadTabsState();

function persistTabs() {
  try {
    localStorage.setItem(
      STORAGE_KEY_TABS,
      JSON.stringify({
        order: tabsState.order,
        active: tabsState.active,
        tabs: tabsState.tabs,
      }),
    );
  } catch (_) {}
}

function forceSaveData() {
  try {
    localStorage.setItem(
      STORAGE_KEY_TABS,
      JSON.stringify({
        order: tabsState.order,
        active: tabsState.active,
        tabs: tabsState.tabs,
      }),
    );
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    document.getElementById("data-status").textContent =
      "Tabs and settings saved to browser storage.";
    setStatus("Tabs and settings saved to browser storage");
  } catch (error) {
    document.getElementById("data-status").textContent =
      "Could not save data: " + error.message;
    setStatus("Could not save data: " + error.message);
  }
}

async function deleteStoredData() {
  if (
    !(await showConfirm(
      "This permanently removes all saved tabs and settings from this browser.",
      "Delete application data?",
      "Delete data",
    ))
  )
    return;

  try {
    localStorage.removeItem(STORAGE_KEY_TABS);
    localStorage.removeItem(STORAGE_KEY_SETTINGS);
    localStorage.removeItem(STORAGE_KEY_CONTENT_OLD);
  } catch (error) {
    document.getElementById("data-status").textContent =
      "Could not delete data: " + error.message;
    setStatus("Could not delete data: " + error.message);
    return;
  }

  settings = { ...DEFAULT_SETTINGS };
  tabsState = {
    order: ["main"],
    active: "main",
    tabs: Object.assign(Object.create(null), { main: SAMPLE }),
  };
  currentSource = SAMPLE;
  applyVisualSettings();
  contentEl.innerHTML = renderMarkdown(SAMPLE);
  renderTabBar();
  syncSettingsUI();
  closeSettings();
  setStatus("Tabs and settings removed");
}

/* =========================================================
         App wiring
         ========================================================= */
const contentEl = document.getElementById("content");
const modal = document.getElementById("modal");
const editor = document.getElementById("editor");
const statusEl = document.getElementById("status");
const fileInput = document.getElementById("file-input");
const tabListEl = document.getElementById("tab-list");
const fileListEl = document.getElementById("file-list");
const settingsModal = document.getElementById("settings-modal");
const dialogModal = document.getElementById("dialog-modal");
const dialogPanel = dialogModal.querySelector(".dialog-panel");
const dialogTitle = document.getElementById("dialog-title");
const dialogMessage = document.getElementById("dialog-message");
const dialogInputWrap = document.getElementById("dialog-input-wrap");
const dialogInput = document.getElementById("dialog-input");
const dialogActions = document.getElementById("dialog-actions");
const imageModal = document.getElementById("image-modal");
const imageViewer = imageModal.querySelector(".image-viewer");
const imageStage = document.getElementById("image-stage");
const imageViewerImg = document.getElementById("image-viewer-img");
const imageCaption = document.getElementById("image-caption");
const imageZoomLevel = document.getElementById("image-zoom-level");
const imagePointers = new Map();

let currentSource = "";
let dialogResolve = null;
let dialogPreviousFocus = null;
let imagePreviousFocus = null;
let imagePreviousOverflow = "";
let imageFitWidth = 0;
let imageFitHeight = 0;
let imageZoom = 1;
let imageOffsetX = 0;
let imageOffsetY = 0;
let imagePanStart = null;
let pinchStartDistance = 0;
let pinchStartZoom = 1;

let statusTimer = null;
function setStatus(msg) {
  statusEl.textContent = msg;
  statusEl.classList.add("show");
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => statusEl.classList.remove("show"), 2200);
}

function finishDialog(accepted, resultOverride) {
  if (!dialogResolve) return;

  const result =
    resultOverride !== undefined
      ? resultOverride
      : accepted
        ? dialogInputWrap.hidden
          ? true
          : dialogInput.value
        : null;
  const resolve = dialogResolve;
  const previousFocus = dialogPreviousFocus;
  dialogResolve = null;
  dialogPreviousFocus = null;
  dialogModal.classList.remove("open");
  dialogModal.setAttribute("aria-hidden", "true");
  dialogInputWrap.hidden = true;
  dialogInput.value = "";
  if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  resolve(result);
}

function showDialog({
  title,
  message,
  inputValue,
  confirmLabel = "OK",
  cancelLabel = null,
  leftActionLabel = null,
}) {
  if (dialogResolve) {
    return Promise.reject(new Error("A dialog is already open"));
  }

  dialogTitle.textContent = title;
  dialogMessage.textContent = message;
  dialogInputWrap.hidden = typeof inputValue !== "string";
  dialogInput.value = typeof inputValue === "string" ? inputValue : "";
  dialogActions.innerHTML = "";

  return new Promise((resolve) => {
    dialogResolve = resolve;
    dialogPreviousFocus = document.activeElement;

    if (leftActionLabel) {
      const leftAction = document.createElement("button");
      leftAction.type = "button";
      leftAction.className = "dialog-action-left";
      leftAction.textContent = leftActionLabel;
      leftAction.addEventListener("click", () =>
        finishDialog(true, {
          action: "left",
          value: dialogInput.value,
        }),
      );
      dialogActions.appendChild(leftAction);
    }

    let cancelButton = null;
    if (cancelLabel) {
      cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.textContent = cancelLabel;
      cancelButton.addEventListener("click", () => finishDialog(false));
      dialogActions.appendChild(cancelButton);
    }

    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = "primary";
    if (confirmLabel.includes("Reset") || confirmLabel.includes("Delete")) {
      confirmButton.className = "danger";
    }
    confirmButton.textContent = confirmLabel;
    confirmButton.addEventListener("click", () => finishDialog(true));
    dialogActions.appendChild(confirmButton);

    dialogModal.classList.add("open");
    dialogModal.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => {
      if (!dialogInputWrap.hidden) {
        dialogInput.focus();
        dialogInput.select();
      } else if (cancelButton) {
        cancelButton.focus();
      } else {
        confirmButton.focus();
      }
    });
  });
}

function showConfirm(message, title, confirmLabel) {
  return showDialog({
    title: title || "Confirm",
    message,
    confirmLabel: confirmLabel || "Confirm",
    cancelLabel: "Cancel",
  }).then((result) => result === true);
}

function showPrompt(
  message,
  value,
  title,
  confirmLabel = "Save",
  leftActionLabel = null,
) {
  return showDialog({
    title: title || "Enter a value",
    message,
    inputValue: value,
    confirmLabel,
    cancelLabel: "Cancel",
    leftActionLabel,
  });
}

function showAlert(message, title) {
  return showDialog({
    title: title || "Notice",
    message,
  }).then(() => {});
}

dialogModal.addEventListener("click", (event) => {
  if (event.target === dialogModal) finishDialog(false);
});

dialogPanel.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    finishDialog(false);
    return;
  }

  if (event.key === "Enter" && event.target === dialogInput) {
    event.preventDefault();
    finishDialog(true);
    return;
  }

  if (event.key === "Tab") {
    const focusable = [
      ...(dialogInputWrap.hidden ? [] : [dialogInput]),
      ...dialogActions.querySelectorAll("button"),
    ];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

function renderImageZoom() {
  const maxX = Math.max(
    0,
    (imageFitWidth * imageZoom - imageStage.clientWidth) / 2,
  );
  const maxY = Math.max(
    0,
    (imageFitHeight * imageZoom - imageStage.clientHeight) / 2,
  );
  imageOffsetX = Math.min(maxX, Math.max(-maxX, imageOffsetX));
  imageOffsetY = Math.min(maxY, Math.max(-maxY, imageOffsetY));
  imageViewerImg.style.left = `calc(50% + ${imageOffsetX}px)`;
  imageViewerImg.style.top = `calc(50% + ${imageOffsetY}px)`;
  imageViewerImg.style.transform =
    "translate(-50%, -50%) scale(" + imageZoom + ")";
  imageZoomLevel.textContent =
    imageZoom === 1 ? "Fit" : Math.round(imageZoom * 100) + "%";
}

function setImageZoom(value, anchorX, anchorY) {
  const nextZoom = Math.min(6, Math.max(1, value));
  if (typeof anchorX === "number" && typeof anchorY === "number") {
    const rect = imageStage.getBoundingClientRect();
    const centerX = anchorX - rect.left - rect.width / 2;
    const centerY = anchorY - rect.top - rect.height / 2;
    const ratio = nextZoom / imageZoom;
    imageOffsetX = centerX + (imageOffsetX - centerX) * ratio;
    imageOffsetY = centerY + (imageOffsetY - centerY) * ratio;
  } else if (nextZoom === 1) {
    imageOffsetX = 0;
    imageOffsetY = 0;
  }
  imageZoom = nextZoom;
  renderImageZoom();
}

function fitImageToStage(preserveZoom = false) {
  if (!imageViewerImg.naturalWidth || !imageViewerImg.naturalHeight) return;
  const zoom = preserveZoom ? imageZoom : 1;
  const availableWidth = Math.max(1, imageStage.clientWidth - 24);
  const availableHeight = Math.max(1, imageStage.clientHeight - 24);
  const fitScale = Math.min(
    1,
    availableWidth / imageViewerImg.naturalWidth,
    availableHeight / imageViewerImg.naturalHeight,
  );
  imageFitWidth = imageViewerImg.naturalWidth * fitScale;
  imageFitHeight = imageViewerImg.naturalHeight * fitScale;
  imageViewerImg.style.width = imageFitWidth + "px";
  imageViewerImg.style.height = imageFitHeight + "px";
  imageZoom = zoom;
  if (!preserveZoom) {
    imageOffsetX = 0;
    imageOffsetY = 0;
  }
  renderImageZoom();
}

function openImageViewer(sourceImage) {
  imagePreviousFocus = sourceImage;
  imageViewerImg.alt = sourceImage.alt || "";
  imageCaption.textContent = sourceImage.title || sourceImage.alt || "";
  imageViewer.setAttribute(
    "aria-label",
    sourceImage.alt ? "Image preview: " + sourceImage.alt : "Image preview",
  );
  imageZoom = 1;
  imageOffsetX = 0;
  imageOffsetY = 0;
  imagePointers.clear();
  imagePanStart = null;
  pinchStartDistance = 0;
  imageStage.classList.remove("dragging");
  imageViewerImg.style.width = "";
  imageViewerImg.style.height = "";
  imagePreviousOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";
  imageModal.classList.add("open");
  imageModal.setAttribute("aria-hidden", "false");
  imageViewerImg.onload = fitImageToStage;
  imageViewerImg.onerror = () => {
    imageZoomLevel.textContent = "Unavailable";
  };
  imageViewerImg.src = sourceImage.currentSrc || sourceImage.src;
  requestAnimationFrame(() => {
    if (imageViewerImg.complete) fitImageToStage();
    document.getElementById("image-viewer-close").focus();
  });
}

function closeImageViewer() {
  if (!imageModal.classList.contains("open")) return;
  imageModal.classList.remove("open");
  imageModal.setAttribute("aria-hidden", "true");
  document.documentElement.style.overflow = imagePreviousOverflow;
  imagePreviousOverflow = "";
  imageViewerImg.onload = null;
  imageViewerImg.onerror = null;
  imageViewerImg.removeAttribute("src");
  imagePointers.clear();
  imagePreviousFocus =
    imagePreviousFocus && imagePreviousFocus.isConnected
      ? imagePreviousFocus
      : null;
  if (imagePreviousFocus) imagePreviousFocus.focus();
  imagePreviousFocus = null;
}

imageModal.addEventListener("click", (event) => {
  if (event.target === imageModal) closeImageViewer();
});
imageViewer.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeImageViewer();
  } else if (event.key === "+" || event.key === "=") {
    setImageZoom(imageZoom * 1.25);
  } else if (event.key === "-") {
    setImageZoom(imageZoom / 1.25);
  } else if (event.key === "0") {
    fitImageToStage();
  } else if (event.key === "Tab") {
    const focusable = imageViewer.querySelectorAll("button");
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
document
  .getElementById("image-viewer-close")
  .addEventListener("click", closeImageViewer);
document
  .getElementById("image-zoom-in")
  .addEventListener("click", () => setImageZoom(imageZoom * 1.25));
document
  .getElementById("image-zoom-out")
  .addEventListener("click", () => setImageZoom(imageZoom / 1.25));
document
  .getElementById("image-zoom-fit")
  .addEventListener("click", fitImageToStage);

imageStage.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  imageStage.setPointerCapture(event.pointerId);
  imagePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY,
  });

  if (imagePointers.size === 1) {
    imagePanStart = {
      x: event.clientX,
      y: event.clientY,
      offsetX: imageOffsetX,
      offsetY: imageOffsetY,
    };
    imageStage.classList.add("dragging");
  } else if (imagePointers.size === 2) {
    const points = [...imagePointers.values()];
    pinchStartDistance = Math.hypot(
      points[0].x - points[1].x,
      points[0].y - points[1].y,
    );
    pinchStartZoom = imageZoom;
    imagePanStart = null;
    imageStage.classList.remove("dragging");
  }
});

imageStage.addEventListener("pointermove", (event) => {
  if (!imagePointers.has(event.pointerId)) return;
  imagePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY,
  });

  if (imagePointers.size >= 2 && pinchStartDistance > 0) {
    const points = [...imagePointers.values()];
    const distance = Math.hypot(
      points[0].x - points[1].x,
      points[0].y - points[1].y,
    );
    const centerX = (points[0].x + points[1].x) / 2;
    const centerY = (points[0].y + points[1].y) / 2;
    setImageZoom(
      pinchStartZoom * (distance / pinchStartDistance),
      centerX,
      centerY,
    );
  } else if (imagePanStart && imageZoom > 1) {
    imageOffsetX = imagePanStart.offsetX + event.clientX - imagePanStart.x;
    imageOffsetY = imagePanStart.offsetY + event.clientY - imagePanStart.y;
    renderImageZoom();
  }
});

function finishImagePointer(event) {
  imagePointers.delete(event.pointerId);
  if (imagePointers.size >= 2) {
    const points = [...imagePointers.values()];
    pinchStartDistance = Math.hypot(
      points[0].x - points[1].x,
      points[0].y - points[1].y,
    );
    pinchStartZoom = imageZoom;
  } else if (imagePointers.size === 1) {
    const point = [...imagePointers.values()][0];
    imagePanStart = {
      x: point.x,
      y: point.y,
      offsetX: imageOffsetX,
      offsetY: imageOffsetY,
    };
    pinchStartDistance = 0;
  } else {
    imagePanStart = null;
    pinchStartDistance = 0;
    imageStage.classList.remove("dragging");
  }
}

imageStage.addEventListener("pointerup", finishImagePointer);
imageStage.addEventListener("pointercancel", finishImagePointer);
imageStage.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    setImageZoom(
      imageZoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15),
      event.clientX,
      event.clientY,
    );
  },
  { passive: false },
);
imageStage.addEventListener("dblclick", (event) => {
  event.preventDefault();
  setImageZoom(imageZoom === 1 ? 2 : 1, event.clientX, event.clientY);
});
window.addEventListener("resize", () => {
  if (imageModal.classList.contains("open")) fitImageToStage(true);
});

function setSource(text, { scrollTop = true } = {}) {
  currentSource = text;
  tabsState.tabs[tabsState.active] = text;
  contentEl.innerHTML = renderMarkdown(text);
  persistTabs();
  if (scrollTop) window.scrollTo(0, 0);
}

function patchSource(text) {
  currentSource = text;
  tabsState.tabs[tabsState.active] = text;
  persistTabs();
}

function renderCurrent() {
  contentEl.innerHTML = renderMarkdown(currentSource);
}

/* Apply appearance-only settings (no re-render) */
function applyVisualSettings() {
  root.style.setProperty("--base-font-size", settings.fontSize + "px");
  root.style.setProperty("--base-line-height", settings.lineHeight);
  root.style.setProperty("--max", settings.contentWidth + "px");
  root.style.setProperty(
    "--font-family",
    FONT_FAMILIES[settings.fontFamily] || FONT_FAMILIES.sans,
  );
  const mobileActions = document.getElementById("mobile-floating-actions");
  mobileActions.dataset.penSide = settings.mobilePenSide;
  mobileActions.dataset.settingsPosition = settings.mobileSettingsPosition;
  applyTheme(settings.theme);
}

function updateSetting(key, value) {
  settings[key] = value;
  saveSettings();
  applyVisualSettings();
  if (RENDER_SETTINGS.has(key)) {
    renderCurrent();
  }
}

/* =========================================================
         Interactive task checkboxes
         ========================================================= */
contentEl.addEventListener("change", (e) => {
  if (!settings.enableTaskInteractive) return;
  const cb = e.target;
  if (!cb.matches || !cb.matches('input[type="checkbox"][data-line]')) return;

  const lineNo = parseInt(cb.dataset.line, 10);
  if (isNaN(lineNo)) return;

  const lines = currentSource.split(/\r?\n/);
  if (lineNo < 0 || lineNo >= lines.length) return;

  const original = lines[lineNo];
  const flipped = original.replace(/\[([ xX])\]/, (_, c) =>
    c === " " ? "[x]" : "[ ]",
  );
  if (flipped === original) return;

  lines[lineNo] = flipped;
  patchSource(lines.join("\n"));

  const li = cb.closest(".task-item");
  if (li) li.classList.toggle("done", cb.checked);
});

/* =========================================================
         Spoiler reveal
         ========================================================= */
function toggleSpoiler(el) {
  const revealed = el.classList.toggle("revealed");
  el.setAttribute("aria-pressed", revealed ? "true" : "false");
}

contentEl.addEventListener("click", (e) => {
  const image = e.target.closest('img[role="button"]');
  if (image && contentEl.contains(image)) {
    e.preventDefault();
    openImageViewer(image);
    return;
  }
  if (e.target.closest("a")) return;
  const spoiler = e.target.closest(".spoiler");
  if (spoiler) toggleSpoiler(spoiler);
});

contentEl.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target;
  if (el.matches && el.matches('img[role="button"]')) {
    e.preventDefault();
    openImageViewer(el);
    return;
  }
  if (!el.classList || !el.classList.contains("spoiler")) return;
  e.preventDefault();
  toggleSpoiler(el);
});

/* =========================================================
         Settings UI
         ========================================================= */
let lastSettingsTab = "appearance";
let syncingSettingsUI = false;

function syncSettingsUI() {
  syncingSettingsUI = true;
  const themeSelect = document.getElementById("s-theme");
  if (themeSelect.value !== settings.theme) {
    themeSelect.value = settings.theme;
    themeSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }

  document.getElementById("s-fontSize").value = settings.fontSize;
  document.getElementById("s-fontSize-val").textContent =
    settings.fontSize + "px";

  document.getElementById("s-lineHeight").value = settings.lineHeight;
  document.getElementById("s-lineHeight-val").textContent = parseFloat(
    settings.lineHeight,
  ).toFixed(2);

  document.getElementById("s-contentWidth").value = settings.contentWidth;
  document.getElementById("s-contentWidth-val").textContent =
    settings.contentWidth + "px";

  document.getElementById("s-fontFamily").value = settings.fontFamily;
  const mobilePenSideSelect = document.getElementById("s-mobilePenSide");
  if (mobilePenSideSelect.value !== settings.mobilePenSide) {
    mobilePenSideSelect.value = settings.mobilePenSide;
    mobilePenSideSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const mobileSettingsPositionSelect = document.getElementById(
    "s-mobileSettingsPosition",
  );
  if (mobileSettingsPositionSelect.value !== settings.mobileSettingsPosition) {
    mobileSettingsPositionSelect.value = settings.mobileSettingsPosition;
    mobileSettingsPositionSelect.dispatchEvent(
      new Event("change", { bubbles: true }),
    );
  }

  document.getElementById("s-enableMath").checked = settings.enableMath;
  document.getElementById("s-enableTables").checked = settings.enableTables;
  document.getElementById("s-enableImages").checked = settings.enableImages;
  document.getElementById("s-enableSpoilers").checked = settings.enableSpoilers;
  document.getElementById("s-enableHighlights").checked =
    settings.enableHighlights;
  document.getElementById("s-enableColors").checked = settings.enableColors;
  document.getElementById("s-enableTaskInteractive").checked =
    settings.enableTaskInteractive;
  const palettePositionSelect = document.getElementById(
    "s-colorPalettePosition",
  );
  if (palettePositionSelect.value !== settings.colorPalettePosition) {
    palettePositionSelect.value = settings.colorPalettePosition;
    palettePositionSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }
  document.getElementById("s-confirmTabDelete").checked =
    settings.confirmTabDelete;

  // Activate last tab
  const tab = document.querySelector(
    `.settings-tab[data-tab="${lastSettingsTab}"]`,
  );
  if (tab) tab.click();

  populateColorPanes();
  syncingSettingsUI = false;
}

function populateColorPanes() {
  const custom = document.getElementById("custom-color-list");
  const builtin = document.getElementById("builtin-color-list");
  custom.innerHTML = "";
  builtin.innerHTML = "";

  const { defines } = extractDefines(currentSource);
  const customNames = new Set(defines.map((d) => d.name));

  if (defines.length === 0) {
    custom.innerHTML =
      '<div class="color-empty">No custom colors defined in this file.<br>' +
      "Add at the top:<br><code>@define orange #ffaa00 dates</code></div>";
  } else {
    for (const def of defines) {
      custom.appendChild(makeColorRow(def, "Defined in file"));
    }
  }

  for (const [name, variants] of Object.entries(COLORS)) {
    if (customNames.has(name)) continue;
    builtin.appendChild(
      makeColorRow(
        {
          name,
          hex: variants.bright,
          description: "",
        },
        "Built-in",
      ),
    );
  }
}

function makeColorRow(def, tag) {
  const row = document.createElement("div");
  row.className = "color-row";

  const sw = document.createElement("span");
  sw.className = "color-swatch";
  sw.style.background = def.hex;
  row.appendChild(sw);

  const info = document.createElement("div");
  info.className = "color-info";

  const name = document.createElement("div");
  name.className = "color-name";
  name.textContent = "$" + def.name;
  info.appendChild(name);

  const meta = document.createElement("div");
  meta.className = "color-meta";
  meta.textContent = def.hex + (def.description ? " · " + def.description : "");
  info.appendChild(meta);

  row.appendChild(info);

  if (tag) {
    const t = document.createElement("span");
    t.className = "color-tag";
    t.textContent = tag;
    row.appendChild(t);
  }

  return row;
}

function openSettings() {
  closeEditor();
  syncSettingsUI();
  renderFilesPane();
  settingsModal.classList.add("open");
}
function closeSettings() {
  settingsModal.classList.remove("open");
}

function bindRange(id, key, formatter) {
  const input = document.getElementById(id);
  const val = document.getElementById(id + "-val");
  input.addEventListener("input", () => {
    const v = parseFloat(input.value);
    val.textContent = formatter(v);
    updateSetting(key, v);
  });
}

function bindToggle(id, key) {
  const input = document.getElementById(id);
  input.addEventListener("change", () => {
    updateSetting(key, input.checked);
  });
}

function wireSettingsUI() {
  document
    .querySelectorAll('[data-action="settings"]')
    .forEach((button) => button.addEventListener("click", openSettings));
  document
    .getElementById("btn-settings-close")
    .addEventListener("click", closeSettings);
  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) closeSettings();
  });

  document.querySelectorAll(".settings-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      lastSettingsTab = tab.dataset.tab;
      document
        .querySelectorAll(".settings-tab")
        .forEach((t) => t.classList.toggle("active", t === tab));
      document
        .querySelectorAll(".settings-pane")
        .forEach((p) =>
          p.classList.toggle("active", p.dataset.pane === lastSettingsTab),
        );
    });
  });

  bindRange("s-fontSize", "fontSize", (v) => v + "px");
  bindRange("s-lineHeight", "lineHeight", (v) => parseFloat(v).toFixed(2));
  bindRange("s-contentWidth", "contentWidth", (v) => v + "px");

  document.getElementById("s-theme").addEventListener("change", (e) => {
    if (syncingSettingsUI) return;
    updateSetting("theme", e.target.value);
  });

  document.getElementById("s-fontFamily").addEventListener("change", (e) => {
    updateSetting("fontFamily", e.target.value);
  });
  document.getElementById("s-mobilePenSide").addEventListener("change", (e) => {
    if (syncingSettingsUI) return;
    updateSetting("mobilePenSide", e.target.value);
  });
  document
    .getElementById("s-mobileSettingsPosition")
    .addEventListener("change", (e) => {
      if (syncingSettingsUI) return;
      updateSetting("mobileSettingsPosition", e.target.value);
    });

  bindToggle("s-enableMath", "enableMath");
  bindToggle("s-enableTables", "enableTables");
  bindToggle("s-enableImages", "enableImages");
  bindToggle("s-enableSpoilers", "enableSpoilers");
  bindToggle("s-enableHighlights", "enableHighlights");
  bindToggle("s-enableColors", "enableColors");
  bindToggle("s-enableTaskInteractive", "enableTaskInteractive");
  document
    .getElementById("s-colorPalettePosition")
    .addEventListener("change", (e) => {
      if (syncingSettingsUI) return;
      updateSetting("colorPalettePosition", e.target.value);
    });
  bindToggle("s-confirmTabDelete", "confirmTabDelete");

  document
    .getElementById("btn-settings-reset")
    .addEventListener("click", async () => {
      if (
        !(await showConfirm(
          "Reset all settings to defaults?",
          "Reset settings?",
          "Reset",
        ))
      )
        return;
      settings = { ...DEFAULT_SETTINGS };
      saveSettings();
      applyVisualSettings();
      renderCurrent();
      syncSettingsUI();
      setStatus("Settings reset to defaults");
    });

  document
    .getElementById("btn-data-save")
    .addEventListener("click", forceSaveData);
  document
    .getElementById("btn-data-delete")
    .addEventListener("click", deleteStoredData);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && settingsModal.classList.contains("open"))
      closeSettings();
  });
}

/* =========================================================
         Tab UI
         ========================================================= */
const ICON_RENAME =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';
const ICON_CLOSE =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
const ICON_REORDER =
  '<svg viewBox="0 0 18 18" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="6" cy="4" r="1.3"/><circle cx="12" cy="4" r="1.3"/><circle cx="6" cy="9" r="1.3"/><circle cx="12" cy="9" r="1.3"/><circle cx="6" cy="14" r="1.3"/><circle cx="12" cy="14" r="1.3"/></svg>';

let tabReorderDrag = null;
let suppressNextTabClick = false;
let tabContextMenu = null;
let tabContextMenuOpener = null;

function closeTabContextMenu(restoreFocus = false) {
  if (!tabContextMenu) return;
  tabContextMenu.remove();
  tabContextMenu = null;
  if (restoreFocus && tabContextMenuOpener?.isConnected) {
    tabContextMenuOpener.focus();
  }
  tabContextMenuOpener = null;
}

function openTabContextMenu(name, x, y, opener) {
  closeTabContextMenu();

  const menu = document.createElement("div");
  menu.className = "tab-context-menu";
  menu.setAttribute("role", "group");
  menu.setAttribute("aria-label", "Actions for " + name);

  const renameButton = document.createElement("button");
  renameButton.type = "button";
  renameButton.textContent = "Rename";
  renameButton.addEventListener("click", () => {
    closeTabContextMenu();
    renameTab(name);
  });
  menu.appendChild(renameButton);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "danger";
  deleteButton.textContent = "Delete";
  deleteButton.disabled = tabsState.order.length <= 1;
  deleteButton.addEventListener("click", () => {
    closeTabContextMenu();
    deleteTab(name);
  });
  menu.appendChild(deleteButton);

  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left =
    Math.max(8, Math.min(x, window.innerWidth - rect.width - 8)) + "px";
  menu.style.top =
    Math.max(8, Math.min(y, window.innerHeight - rect.height - 8)) + "px";
  tabContextMenu = menu;
  tabContextMenuOpener = opener;
  renameButton.focus();
}

document.addEventListener("pointerdown", (event) => {
  if (tabContextMenu && !tabContextMenu.contains(event.target)) {
    closeTabContextMenu();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && tabContextMenu) {
    event.preventDefault();
    closeTabContextMenu(true);
  }
});

function moveTabTo(name, destination, restoreFileFocus) {
  const from = tabsState.order.indexOf(name);
  if (
    from < 0 ||
    destination < 0 ||
    destination >= tabsState.order.length ||
    from === destination
  )
    return;
  tabsState.order.splice(from, 1);
  tabsState.order.splice(destination, 0, name);
  persistTabs();
  renderTabBar();
  if (restoreFileFocus) {
    for (const handle of fileListEl.querySelectorAll(".file-reorder-handle")) {
      if (handle.dataset.name === name) {
        handle.focus();
        break;
      }
    }
  }
}

function createTabGhost(drag) {
  const selector = drag.surface === "tabs" ? ".tab" : ".file-entry";
  const list = drag.surface === "tabs" ? tabListEl : fileListEl;
  const original = [...list.querySelectorAll(selector)].find(
    (el) => el.dataset.name === drag.name,
  );

  if (!original) return;

  const rect = original.getBoundingClientRect();

  const ghost = original.cloneNode(true);
  ghost.classList.add("reorder-ghost");
  ghost.style.width = `${rect.width}px`;
  ghost.style.height = `${rect.height}px`;
  ghost.style.left = `${rect.left}px`;
  ghost.style.top = `${rect.top}px`;

  document.body.appendChild(ghost);

  original.classList.add("reorder-placeholder");

  drag.ghost = ghost;
  drag.original = original;
}

function removeTabGhost(drag) {
  drag.ghost?.remove();
  drag.original?.classList.remove("reorder-placeholder");
}

function clearReorderTarget() {
  document
    .querySelectorAll(".reorder-drop-before, .reorder-drop-after")
    .forEach((el) =>
      el.classList.remove("reorder-drop-before", "reorder-drop-after"),
    );
}

function beginTabReorder(event, name, surface, wholeTab) {
  if (event.button !== undefined && event.button !== 0) return;
  if (event.isPrimary === false) return;
  if (wholeTab || !wholeTab) {
    event.stopPropagation();
  }
  if (!wholeTab) event.preventDefault();
  const isTouchTab = wholeTab && event.pointerType === "touch";
  const tabElement = event.currentTarget;
  tabReorderDrag = {
    name,
    surface,
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    startX: event.clientX,
    startY: event.clientY,
    origin: tabsState.order.indexOf(name),
    destination: tabsState.order.indexOf(name),
    active: false,
    touchReorderReady: !isTouchTab,
    touchScrolling: false,
    scrollStartLeft: tabListEl.parentElement.scrollLeft,
  };
  const drag = tabReorderDrag;
  if (wholeTab) {
    drag.longPressTimer = setTimeout(() => {
      if (tabReorderDrag !== drag || drag.active || drag.touchScrolling) return;
      drag.longPressTriggered = true;
      openTabContextMenu(name, drag.startX, drag.startY, tabElement);
    }, 600);
  }
  if (isTouchTab) {
    drag.touchTimer = setTimeout(() => {
      if (tabReorderDrag === drag) drag.touchReorderReady = true;
    }, 250);
  }
  event.currentTarget.setPointerCapture(event.pointerId);
}

document.addEventListener("pointermove", (event) => {
  const drag = tabReorderDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;

  const distance = Math.hypot(
    event.clientX - drag.startX,
    event.clientY - drag.startY,
  );
  if (distance >= 6) clearTimeout(drag.longPressTimer);
  if (drag.longPressTriggered) return;
  if (drag.pointerType === "touch" && !drag.active) {
    if (drag.touchScrolling) {
      tabListEl.parentElement.scrollLeft =
        drag.scrollStartLeft - (event.clientX - drag.startX);
      return;
    }
    if (distance < 6) return;
    if (!drag.touchReorderReady) {
      drag.touchScrolling = true;
      tabListEl.parentElement.scrollLeft =
        drag.scrollStartLeft - (event.clientX - drag.startX);
      return;
    }
  }

  if (!drag.active) {
    if (distance < 6) return;
    drag.active = true;
    createTabGhost(drag);
    document.body.classList.add("reordering");
  }
  if (drag.ghost) {
    const offsetX = drag.surface === "files" ? 5 : drag.ghost.offsetWidth / 2;

    drag.ghost.style.left = `${event.clientX - offsetX}px`;
    drag.ghost.style.top = `${event.clientY - drag.ghost.offsetHeight / 2}px`;
  }

  const selector = drag.surface === "tabs" ? ".tab" : ".file-entry";
  const list = drag.surface === "tabs" ? tabListEl : fileListEl;
  const element = document.elementFromPoint(event.clientX, event.clientY);
  const target = element ? element.closest(selector) : null;
  clearReorderTarget();
  if (!target || target.parentElement !== list) return;

  const targetName = target.dataset.name;
  const targetIndex = tabsState.order.indexOf(targetName);
  if (targetIndex < 0) return;
  if (targetName === drag.name) {
    drag.destination = drag.origin;
    return;
  }

  const rect = target.getBoundingClientRect();
  const after =
    drag.surface === "tabs"
      ? event.clientX >= rect.left + rect.width / 2
      : event.clientY >= rect.top + rect.height / 2;
  target.classList.add(after ? "reorder-drop-after" : "reorder-drop-before");

  let destination = targetIndex + (after ? 1 : 0);
  const sourceIndex = tabsState.order.indexOf(drag.name);
  if (sourceIndex < destination) destination--;
  drag.destination = Math.max(
    0,
    Math.min(tabsState.order.length - 1, destination),
  );
});

function finishTabReorder(event, commit) {
  const drag = tabReorderDrag;
  if (!drag || (event && event.pointerId !== drag.pointerId)) return;
  tabReorderDrag = null;
  removeTabGhost(drag);
  clearTimeout(drag.touchTimer);
  clearTimeout(drag.longPressTimer);
  document.body.classList.remove("reordering");
  clearReorderTarget();
  if (commit && (drag.touchScrolling || drag.longPressTriggered)) {
    suppressNextTabClick = true;
    setTimeout(() => {
      suppressNextTabClick = false;
    }, 0);
  }
  if (commit && drag.active) {
    if (drag.surface === "tabs") {
      suppressNextTabClick = true;
      setTimeout(() => {
        suppressNextTabClick = false;
      }, 0);
    }
    moveTabTo(drag.name, drag.destination);
  }
}

document.addEventListener("pointerup", (event) =>
  finishTabReorder(event, true),
);
document.addEventListener("pointercancel", (event) =>
  finishTabReorder(event, false),
);

function wireReorderHandle(handle, name) {
  handle.addEventListener("pointerdown", (event) =>
    beginTabReorder(event, name, "files", false),
  );
  handle.addEventListener("click", (event) => event.stopPropagation());
  handle.addEventListener("keydown", (event) => {
    const directionKeys = { ArrowUp: -1, ArrowDown: 1 };
    const offset = directionKeys[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    moveTabTo(name, tabsState.order.indexOf(name) + offset, true);
  });
}

function renderTabBar() {
  tabListEl.innerHTML = "";
  for (const name of tabsState.order) {
    const isActive = name === tabsState.active;
    const tabEl = document.createElement("div");
    tabEl.className = "tab" + (isActive ? " active" : "");
    tabEl.setAttribute("role", "tab");
    tabEl.setAttribute("aria-selected", isActive ? "true" : "false");
    tabEl.setAttribute("aria-controls", "content");
    tabEl.setAttribute("tabindex", "0");
    tabEl.dataset.name = name;
    tabEl.title = name;

    const nameEl = document.createElement("span");
    nameEl.className = "tab-name";
    nameEl.textContent = name;
    tabEl.appendChild(nameEl);

    tabEl.addEventListener("pointerdown", (event) =>
      beginTabReorder(event, name, "tabs", true),
    );
    tabEl.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      openTabContextMenu(name, event.clientX, event.clientY, tabEl);
    });
    tabEl.addEventListener("click", () => {
      if (suppressNextTabClick || tabReorderDrag) {
        suppressNextTabClick = false;
        return;
      }
      switchTab(name);
    });
    tabEl.addEventListener("keydown", (e) => {
      if (e.target !== tabEl) return;
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
        e.preventDefault();
        const rect = tabEl.getBoundingClientRect();
        openTabContextMenu(name, rect.left, rect.bottom, tabEl);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        switchTab(name);
      }
    });

    tabListEl.appendChild(tabEl);
  }
  renderFilesPane();
}

function renderFilesPane() {
  fileListEl.innerHTML = "";

  for (const name of tabsState.order) {
    const entry = document.createElement("div");
    entry.className =
      "file-entry" + (name === tabsState.active ? " active" : "");
    entry.setAttribute("role", "listitem");
    entry.dataset.name = name;

    const reorderHandle = document.createElement("button");
    reorderHandle.type = "button";
    reorderHandle.className = "file-reorder-handle";
    reorderHandle.title = "Reorder " + name;
    reorderHandle.setAttribute(
      "aria-label",
      "Reorder " + name + "; use arrow keys to move",
    );
    reorderHandle.dataset.name = name;
    reorderHandle.innerHTML = ICON_REORDER;
    wireReorderHandle(reorderHandle, name);
    entry.appendChild(reorderHandle);

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "file-entry-open";
    openButton.setAttribute(
      "aria-current",
      name === tabsState.active ? "page" : "false",
    );

    const nameEl = document.createElement("span");
    nameEl.className = "file-entry-name";
    nameEl.textContent = name;
    openButton.appendChild(nameEl);

    const descriptionEl = document.createElement("span");
    descriptionEl.className = "file-entry-description";
    const metadata = extractDefines(tabsState.tabs[name]);
    descriptionEl.textContent =
      metadata.description || "No description provided.";
    openButton.appendChild(descriptionEl);
    openButton.addEventListener("click", () => {
      switchTab(name);
      closeSettings();
    });
    entry.appendChild(openButton);

    const actions = document.createElement("div");
    actions.className = "file-entry-actions";

    const renameButton = document.createElement("button");
    renameButton.type = "button";
    renameButton.className = "file-action";
    renameButton.title = "Rename " + name;
    renameButton.setAttribute("aria-label", "Rename " + name);
    renameButton.innerHTML = ICON_RENAME;
    renameButton.addEventListener("click", () => renameTab(name));
    actions.appendChild(renameButton);

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "file-action";
    closeButton.title = "Close " + name;
    closeButton.setAttribute("aria-label", "Close " + name);
    closeButton.innerHTML = ICON_CLOSE;
    closeButton.disabled = tabsState.order.length <= 1;
    closeButton.addEventListener("click", () => deleteTab(name));
    actions.appendChild(closeButton);

    entry.appendChild(actions);
    fileListEl.appendChild(entry);
  }
}

function scrollActiveTabIntoView() {
  requestAnimationFrame(() => {
    const el = tabListEl.querySelector(".tab.active");
    if (el)
      el.scrollIntoView({
        inline: "nearest",
        block: "nearest",
        behavior: "smooth",
      });
  });
}

function newTabName(base) {
  if (!hasOwn(tabsState.tabs, base)) return base;
  let i = 2;
  while (hasOwn(tabsState.tabs, base + " " + i)) i++;
  return base + " " + i;
}

function suggestNewTabName() {
  let i = 1;
  while (hasOwn(tabsState.tabs, "Untitled " + i)) i++;
  return "Untitled " + i;
}

async function createNamedTab() {
  let name = suggestNewTabName();
  while (true) {
    const result = await showPrompt(
      "Choose a name for your new tab.",
      name,
      "New tab",
      "Create",
      "Sample",
    );
    if (result === null) return;

    const useSample = typeof result === "object";
    name = (useSample ? result.value : result).trim();
    if (!name) {
      await showAlert("A tab name cannot be empty.", "Name required");
      name = suggestNewTabName();
      continue;
    }
    if (hasOwn(tabsState.tabs, name)) {
      await showAlert(
        'A tab named "' + name + '" already exists.',
        "Tab name already in use",
      );
      continue;
    }

    addTab(name, useSample ? SAMPLE : "");
    setStatus('Created "' + name + '"');
    return;
  }
}

function switchTab(name) {
  if (name === tabsState.active) return;
  if (!hasOwn(tabsState.tabs, name)) return;
  tabsState.active = name;
  setSource(tabsState.tabs[name], { scrollTop: true });
  renderTabBar();
  scrollActiveTabIntoView();
}

function addTab(name, content) {
  if (hasOwn(tabsState.tabs, name)) name = newTabName(name);
  tabsState.tabs[name] = content;
  tabsState.order.push(name);
  tabsState.active = name;
  setSource(content, { scrollTop: true });
  renderTabBar();
  scrollActiveTabIntoView();
  return name;
}

async function deleteTab(name) {
  if (tabsState.order.length <= 1) {
    setStatus("Cannot delete the last tab");
    return;
  }
  if (
    settings.confirmTabDelete &&
    !(await showConfirm('Delete tab "' + name + '"?', "Delete tab?", "Delete"))
  )
    return;

  const idx = tabsState.order.indexOf(name);
  const wasActive = tabsState.active === name;

  delete tabsState.tabs[name];
  tabsState.order.splice(idx, 1);

  if (wasActive) {
    const newIdx = Math.min(idx, tabsState.order.length - 1);
    tabsState.active = tabsState.order[newIdx];
    setSource(tabsState.tabs[tabsState.active], { scrollTop: false });
  } else {
    persistTabs();
  }
  renderTabBar();
  scrollActiveTabIntoView();
}

async function renameTab(oldName) {
  const input = await showPrompt(
    "Choose a new name for this tab.",
    oldName,
    "Rename tab",
  );
  if (input === null) return;
  const trimmed = input.trim();
  if (!trimmed || trimmed === oldName) return;
  if (hasOwn(tabsState.tabs, trimmed)) {
    await showAlert(
      'A tab named "' + trimmed + '" already exists.',
      "Tab name already in use",
    );
    return;
  }
  const idx = tabsState.order.indexOf(oldName);
  tabsState.tabs[trimmed] = tabsState.tabs[oldName];
  delete tabsState.tabs[oldName];
  tabsState.order[idx] = trimmed;
  if (tabsState.active === oldName) tabsState.active = trimmed;
  persistTabs();
  renderTabBar();
  scrollActiveTabIntoView();
}

/* ---------- Tab and editor actions ---------- */
document
  .getElementById("btn-tab-add")
  .addEventListener("click", createNamedTab);

document.getElementById("btn-clip").addEventListener("click", async () => {
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    setStatus("Clipboard access is not available");
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    if (!text || !text.trim()) {
      setStatus("Clipboard is empty");
      return;
    }
    editor.value = text;
    editor.focus();
    setStatus("Pasted into editor");
  } catch (err) {
    setStatus("Clipboard access failed: " + err.message);
  }
});

document.getElementById("btn-copy-all").addEventListener("click", async () => {
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    setStatus("Clipboard access is not available");
    return;
  }
  try {
    await navigator.clipboard.writeText(editor.value);
    setStatus("Copied editor source to clipboard");
  } catch (err) {
    setStatus("Clipboard access failed: " + err.message);
  }
});

document
  .getElementById("btn-file")
  .addEventListener("click", () => fileInput.click());
document.getElementById("btn-editor-clear").addEventListener("click", () => {
  editor.value = "";
  editor.focus();
  setStatus("Editor cleared");
});
fileInput.addEventListener("change", () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    setSource(String(reader.result));
    closeEditor();
    setStatus("Loaded " + file.name);
  };
  reader.onerror = () => setStatus("Could not read " + file.name);
  reader.readAsText(file);
  fileInput.value = "";
});

/* ---------- Editor modal ---------- */
function openEditor() {
  closeSettings();
  editor.value = currentSource;
  modal.classList.add("open");
  setTimeout(() => {
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
  }, 30);
}
function closeEditor() {
  modal.classList.remove("open");
}

document
  .querySelectorAll('[data-action="edit"]')
  .forEach((button) => button.addEventListener("click", openEditor));
document.getElementById("btn-cancel").addEventListener("click", closeEditor);
document.getElementById("btn-render").addEventListener("click", () => {
  setSource(editor.value);
  closeEditor();
  setStatus("Rendered");
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeEditor();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("open")) closeEditor();
  if (
    e.key === "Enter" &&
    (e.metaKey || e.ctrlKey) &&
    modal.classList.contains("open")
  ) {
    e.preventDefault();
    setSource(editor.value);
    closeEditor();
    setStatus("Rendered");
  }
});

/* =========================================================
         Boot
         ========================================================= */
(function boot() {
  applyVisualSettings();
  wireSettingsUI();
  renderTabBar();

  document.querySelectorAll(".setting-toggle select").forEach((select) => {
    new XStateToggle(select);
  });

  const activeName = tabsState.active;
  const content = tabsState.tabs[activeName];
  currentSource = content;
  contentEl.innerHTML = renderMarkdown(content);

  persistTabs();

  requestAnimationFrame(() => {
    const el = tabListEl.querySelector(".tab.active");
    if (el) el.scrollIntoView({ inline: "nearest", block: "nearest" });
  });
})();
