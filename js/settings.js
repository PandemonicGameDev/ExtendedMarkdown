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
  tags: [],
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
        loaded.tags = Array.isArray(loaded.tags) ? loaded.tags.filter((tag) => tag && typeof tag.name === "string" && typeof tag.color === "string") : [];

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
