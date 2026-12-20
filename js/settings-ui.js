/* =========================================================
 Settings UI
========================================================= */
let lastSettingsTab = "appearance";
let syncingSettingsUI = false;
const DEFAULT_TAG_COLOR = "#6699ff";
const ICON_TAG_SAVE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4Zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm3-10H6V5h9v4Z"/></svg>';
const ICON_TAG_REMOVE =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';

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
  renderTagSettings();
  syncCurrentFileSettings();
  syncingSettingsUI = false;
}

function syncCurrentFileSettings() {
  const name = tabsState.active;
  if (!name || !document.getElementById("current-file-name")) return;
  const meta = tabMetadata(name);
  document.getElementById("current-file-name").value = name;
  document.getElementById("current-file-description").value =
    meta.description || extractDefines(tabsState.tabs[name]).description || "";
  const tagHost = document.getElementById("current-file-tag-list");
  tagHost.innerHTML = "";
  (settings.tags || []).forEach((tag) => {
    const color = validTagColor(tag.color);
    const selected = meta.tag === tag.name;
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "tag-choice";
    choice.setAttribute("aria-pressed", selected ? "true" : "false");
    choice.style.setProperty("--tag-choice-color", color);

    const swatch = document.createElement("span");
    swatch.className = "tag-choice-color";
    swatch.style.backgroundColor = color;
    const label = document.createElement("span");
    label.textContent = tag.name;
    choice.append(swatch, label);
    choice.addEventListener("click", () =>
      setTabTag(name, selected ? "" : tag.name),
    );
    tagHost.appendChild(choice);
  });

  const clearTag = document.createElement("button");
  clearTag.type = "button";
  clearTag.className = "tag-choice tag-choice-clear";
  clearTag.textContent = "No tag";
  clearTag.setAttribute("aria-pressed", meta.tag ? "false" : "true");
  clearTag.addEventListener("click", () => setTabTag(name, ""));
  tagHost.appendChild(clearTag);

  const custom = document.getElementById("current-file-color-list");
  custom.innerHTML = "";
  const { defines } = extractDefines(tabsState.tabs[name]);
  defines.forEach((def) => {
    const row = makeColorRow(def, "Defined in file");
    const colorControl = createColorPickerControl(
      def.hex,
      "Change " + def.name + " color",
      (color) => {
        const escaped = def.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const updated = tabsState.tabs[name].replace(
          new RegExp(
            "(^\\s*@define\\s+" + escaped + "\\s+)#[0-9a-f]{3,8}",
            "im",
          ),
          "$1" + color,
        );
        setSource(updated, { scrollTop: false });
        populateColorPanes();
        row.querySelector(".color-meta").textContent =
          color + (def.description ? " - " + def.description : "");
      },
    );
    row.querySelector(".color-swatch").replaceWith(colorControl);
    custom.appendChild(row);
  });
  if (!defines.length) {
    custom.innerHTML =
      '<div class="color-empty">No custom colors defined in this file.</div>';
  }
}

function validTagColor(color) {
  return /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_TAG_COLOR;
}

function closeTagColorPopovers(except) {
  document
    .querySelectorAll(".tag-color-popover:not([hidden])")
    .forEach((menu) => {
      if (menu === except) return;
      menu.hidden = true;
      menu
        .closest(".tag-color-control")
        .querySelector(".tag-color-trigger")
        .setAttribute("aria-expanded", "false");
    });
}

function createTagColorControl(tag) {
  return createColorPickerControl(
    validTagColor(tag.color),
    "Choose a color for " + tag.name,
    (color) => {
      tag.color = color;
      saveSettings();
      renderTabBar();
      syncCurrentFileSettings();
    },
  );
}

function createColorPickerControl(value, label, onColorChange) {
  const control = document.createElement("div");
  control.className = "tag-color-control";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "tag-color-trigger";
  trigger.style.backgroundColor = validTagColor(value);
  trigger.title = label;
  trigger.setAttribute("aria-label", trigger.title);
  trigger.setAttribute("aria-expanded", "false");

  const popover = document.createElement("div");
  popover.className = "tag-color-popover";
  popover.hidden = true;
  popover.setAttribute("role", "group");
  popover.setAttribute("aria-label", label);

  const picker = createColorPicker(validTagColor(value));
  picker.setAttribute("aria-label", label);
  picker.addEventListener("input", () => {
    const color = validTagColor(picker.value);
    trigger.style.backgroundColor = color;
    onColorChange(color);
  });
  popover.appendChild(picker);

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const opening = popover.hidden;
    closeTagColorPopovers(popover);
    popover.hidden = !opening;
    trigger.setAttribute("aria-expanded", opening ? "true" : "false");
  });
  popover.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    popover.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.focus();
  });

  control.append(trigger, popover);
  return control;
}

function renderTagSettings() {
  const host = document.getElementById("tag-settings-list");
  if (!host) return;
  host.innerHTML = "";
  (settings.tags || []).forEach((tag, index) => {
    const row = document.createElement("div");
    row.className = "tag-setting-row";
    row.dataset.tagIndex = index;
    row.appendChild(createTagColorControl(tag));

    const renderedName = document.createElement("span");
    renderedName.className = "tag-setting-name";
    renderedName.textContent = tag.name;
    row.appendChild(renderedName);

    const input = document.createElement("input");
    input.type = "text";
    input.className = "tag-setting-name-input";
    input.value = tag.name;
    input.setAttribute("aria-label", "Rename tag " + tag.name);
    input.hidden = true;
    row.appendChild(input);

    const rename = document.createElement("button");
    rename.type = "button";
    rename.className = "tag-setting-action tag-setting-rename";
    rename.innerHTML = ICON_RENAME;
    rename.title = "Rename " + tag.name;
    rename.setAttribute("aria-label", rename.title);
    row.appendChild(rename);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "tag-setting-action tag-setting-remove";
    remove.innerHTML = ICON_TAG_REMOVE;
    remove.title = "Delete " + tag.name;
    remove.setAttribute("aria-label", remove.title);
    row.appendChild(remove);

    const cancelEdit = () => renderTagSettings();
    const saveName = () => {
      const oldName = tag.name;
      const newName = input.value.trim();
      if (!newName) {
        setStatus("A tag name cannot be empty");
        input.focus();
        return;
      }
      if (
        settings.tags.some(
          (other) =>
            other !== tag && other.name.toLowerCase() === newName.toLowerCase(),
        )
      ) {
        setStatus("A tag with that name already exists");
        input.focus();
        input.select();
        return;
      }
      if (newName !== oldName) {
        tag.name = newName;
        Object.values(tabsState.metadata || {}).forEach((metadata) => {
          if (metadata.tag === oldName) metadata.tag = newName;
        });
        if (activeTagFilter === oldName) activeTagFilter = newName;
        saveSettings();
        persistTabs();
        syncCurrentFileSettings();
        renderTabBar();
      }
      renderTagSettings();
      host
        .querySelector(
          '.tag-setting-row[data-tag-index="' +
            index +
            '"] .tag-setting-rename',
        )
        ?.focus();
    };

    rename.addEventListener("click", () => {
      if (!input.hidden) {
        saveName();
        return;
      }
      renderedName.hidden = true;
      input.hidden = false;
      row.classList.add("editing");
      rename.innerHTML = ICON_TAG_SAVE;
      rename.title = "Save tag name";
      rename.setAttribute("aria-label", rename.title);
      input.focus();
      input.select();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        saveName();
      } else if (event.key === "Escape") {
        event.preventDefault();
        cancelEdit();
      }
    });

    remove.addEventListener("click", () => {
      const oldName = tag.name;
      settings.tags.splice(index, 1);
      Object.values(tabsState.metadata || {}).forEach((metadata) => {
        if (metadata.tag === oldName) metadata.tag = "";
      });
      if (activeTagFilter === oldName) activeTagFilter = "";
      saveSettings();
      persistTabs();
      renderTagSettings();
      syncCurrentFileSettings();
      renderTabBar();
    });

    host.appendChild(row);
  });
}

async function addCurrentFileColor() {
  const fileName = tabsState.active;
  const source = tabsState.tabs[fileName];
  const existing = new Set(
    extractDefines(source).defines.map((define) => define.name.toLowerCase()),
  );
  let suggestedName = "newColor";
  let suffix = 2;
  while (existing.has(suggestedName.toLowerCase())) {
    suggestedName = "newColor" + suffix++;
  }

  while (true) {
    const result = await showPrompt(
      "Choose a name for the new custom color.",
      suggestedName,
      "Add custom color",
      "Add",
    );
    if (result === null) return;

    const name = result.trim().toLowerCase();
    if (!/^[a-z][a-z0-9_-]*$/.test(name)) {
      await showAlert(
        "Use a name that starts with a letter and contains only letters, numbers, hyphens, or underscores.",
        "Invalid color name",
      );
      continue;
    }
    if (
      existing.has(name) ||
      Object.prototype.hasOwnProperty.call(COLORS, name)
    ) {
      await showAlert(
        "That color name is already in use.",
        "Name already in use",
      );
      continue;
    }

    setSource("@define " + name + " " + DEFAULT_TAG_COLOR + "\n" + source);
    populateColorPanes();
    syncCurrentFileSettings();
    setStatus("Added custom color $" + name);
    return;
  }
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
  meta.textContent =
    def.hex + (def.description ? " Â· " + def.description : "");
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
  document.getElementById("btn-tag-add").addEventListener("click", async () => {
    while (true) {
      const name = await showPrompt(
        "Choose a name for the new tag.",
        "New tag",
        "Add tag",
        "Add",
      );
      if (name === null) return;
      const trimmed = name.trim();
      if (!trimmed) {
        await showAlert("A tag name cannot be empty.", "Name required");
        continue;
      }
      if (
        settings.tags.some(
          (tag) => tag.name.toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        await showAlert(
          "A tag with that name already exists.",
          "Name already in use",
        );
        continue;
      }
      settings.tags.push({ name: trimmed, color: DEFAULT_TAG_COLOR });
      saveSettings();
      renderTagSettings();
      syncCurrentFileSettings();
      return;
    }
  });
  document
    .getElementById("btn-current-file-color-add")
    .addEventListener("click", addCurrentFileColor);
  document
    .getElementById("current-file-description")
    .addEventListener("input", (event) => {
      tabMetadata(tabsState.active).description = event.target.value;
      persistTabs();
      renderFilesPane();
    });
  document
    .getElementById("current-file-name")
    .addEventListener("change", (event) => {
      const target = event.target.value.trim();
      if (target && target !== tabsState.active) {
        renameTab(tabsState.active, target).then(syncCurrentFileSettings);
      } else {
        syncCurrentFileSettings();
      }
    });
  document
    .getElementById("btn-tag-filter")
    .addEventListener("click", (event) => {
      const oldMenu = document.getElementById("tag-filter-menu");
      if (oldMenu) {
        oldMenu.remove();
        return;
      }

      const menu = document.createElement("div");
      menu.id = "tag-filter-menu";
      menu.className = "tab-context-menu tag-filter-menu";
      menu.setAttribute("role", "group");
      menu.setAttribute("aria-label", "Filter tabs by tag");

      const addOption = (label, value, color) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "tag-filter-option";
        option.textContent = label;
        option.style.setProperty(
          "--tag-color",
          color ? validTagColor(color) : "transparent",
        );
        option.setAttribute(
          "aria-pressed",
          activeTagFilter === value ? "true" : "false",
        );
        option.addEventListener("click", () => {
          menu.remove();
          setActiveTagFilter(value);
        });
        menu.appendChild(option);
      };

      addOption("All tags", "");
      (settings.tags || []).forEach((tag) =>
        addOption(tag.name, tag.name, tag.color),
      );
      document.body.appendChild(menu);
      const box = event.currentTarget.getBoundingClientRect();
      const menuBox = menu.getBoundingClientRect();
      menu.style.left =
        Math.max(8, Math.min(box.left, window.innerWidth - menuBox.width - 8)) +
        "px";
      menu.style.top = box.bottom + "px";
    });
  document
    .getElementById("btn-tag-filter-clear")
    .addEventListener("click", () => {
      activeTagFilter = "";
      document.getElementById("tag-filter-menu")?.remove();
      renderTabBar();
    });
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".tag-color-control")) {
      closeTagColorPopovers();
    }
    const menu = document.getElementById("tag-filter-menu");
    if (
      menu &&
      !menu.contains(event.target) &&
      event.target !== document.getElementById("btn-tag-filter")
    ) {
      menu.remove();
    }
  });
  document
    .querySelectorAll('[data-action="settings"]')
    .forEach((button) => button.addEventListener("click", openSettings));
  document
    .getElementById("btn-settings-close")
    .addEventListener("click", closeSettings);
  let settingsOutsidePointerDown = false;

  settingsModal.addEventListener("pointerdown", (e) => {
    settingsOutsidePointerDown = e.target === settingsModal;
  });

  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal && settingsOutsidePointerDown) {
      closeSettings();
    }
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
