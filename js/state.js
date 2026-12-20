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
  const metadata = Object.create(null);
  if (parsed.metadata && typeof parsed.metadata === "object") {
    for (const key of Object.keys(parsed.metadata)) {
      const value = parsed.metadata[key];
      if (value && typeof value === "object")
        metadata[key] = {
          description:
            typeof value.description === "string" ? value.description : "",
          tag: typeof value.tag === "string" ? value.tag : "",
        };
    }
  }
  return { order, active, tabs: cleanTabs, metadata };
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
  return {
    order: ["main"],
    active: "main",
    tabs,
    metadata: Object.create(null),
  };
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
        metadata: tabsState.metadata || {},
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
        metadata: tabsState.metadata || {},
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
    metadata: Object.create(null),
  };
  currentSource = SAMPLE;
  applyVisualSettings();
  contentEl.innerHTML = renderMarkdown(SAMPLE);
  renderTabBar();
  syncSettingsUI();
  closeSettings();
  setStatus("Tabs and settings removed");
}
