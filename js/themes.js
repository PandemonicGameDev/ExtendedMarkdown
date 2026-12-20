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

  "--spoiler-bg": "#414d60",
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
