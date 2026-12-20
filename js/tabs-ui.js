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
let activeTagFilter = "";
function tabMetadata(name) {
  if (!tabsState.metadata) tabsState.metadata = Object.create(null);
  if (!tabsState.metadata[name])
    tabsState.metadata[name] = { description: "", tag: "" };
  return tabsState.metadata[name];
}
function setTabTag(name, tag) {
  tabMetadata(name).tag = tag;
  persistTabs();
  renderTabBar();
  syncCurrentFileSettings?.();
}

function syncTagFilterButton() {
  const button = document.getElementById("btn-tag-filter");
  if (!button) return;
  const tag = (settings.tags || []).find(
    (item) => item.name === activeTagFilter,
  );
  const color = tag ? validTagColor(tag.color) : "";

  button.title = tag ? "Filter tabs by " + tag.name : "Filter tabs by tag";
  button.setAttribute("aria-label", button.title);
  button.setAttribute("aria-pressed", tag ? "true" : "false");
  if (color) {
    button.style.setProperty("--tag-filter-color", color);
  } else {
    button.style.removeProperty("--tag-filter-color");
  }
  button.style.color = color ? "#fff" : "";
  document.getElementById("btn-tag-filter-clear").hidden = !tag;
}

function setActiveTagFilter(tagName) {
  activeTagFilter = tagName;

  if (!tagName) {
    renderTabBar();
    return;
  }

  const firstTaggedTab = tabsState.order.find(
    (name) => tabMetadata(name).tag === tagName,
  );
  if (firstTaggedTab) {
    if (firstTaggedTab === tabsState.active) {
      renderTabBar();
    } else {
      switchTab(firstTaggedTab);
    }
    return;
  }

  const name = suggestTaggedTabName(tagName);
  addTab(name, "", tagName);
}

function suggestTaggedTabName(tagName) {
  let suffix = 1;
  let name = "Untitled " + tagName + " " + suffix;
  while (hasOwn(tabsState.tabs, name)) {
    suffix++;
    name = "Untitled " + tagName + " " + suffix;
  }
  return name;
}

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

  const settingsButton = document.createElement("button");
  settingsButton.type = "button";
  settingsButton.textContent = "File Settings";
  settingsButton.addEventListener("click", () => {
    closeTabContextMenu();
    switchTab(name);
    lastSettingsTab = "current-file";
    openSettings();
  });
  menu.appendChild(settingsButton);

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
  settingsButton.focus();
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
  syncTagFilterButton();
  tabListEl.innerHTML = "";

  for (const name of tabsState.order) {
    if (activeTagFilter && tabMetadata(name).tag !== activeTagFilter) continue;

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

    const tag = (settings.tags || []).find(
      (item) => item.name === tabMetadata(name).tag,
    );

    if (tag) {
      tabEl.style.setProperty("--tab-tag-color", validTagColor(tag.color));
      tabEl.classList.add("tagged");
    }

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
    const metadata = tabMetadata(name);

    const container = document.createElement("div");
    container.className = "file-entry-title";

    const nameEl = document.createElement("span");
    nameEl.className = "file-entry-name";
    nameEl.textContent = name;

    container.appendChild(nameEl);

    if (metadata.tag) {
      const badge = document.createElement("span");
      badge.className = "file-tag-badge";
      badge.textContent = metadata.tag;

      const tag = settings.tags.find((item) => item.name === metadata.tag);
      if (tag) badge.style.backgroundColor = tag.color;

      container.appendChild(badge);
    }

    openButton.appendChild(container);

    const descriptionEl = document.createElement("span");
    descriptionEl.className = "file-entry-description";

    descriptionEl.textContent =
      metadata.description ||
      extractDefines(tabsState.tabs[name]).description ||
      "No description provided.";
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

function adjustActiveTabPadding() {
  const tabs = [...document.querySelectorAll("#tab-list .tab")];
  const active = tabs.find((tab) => tab.classList.contains("active"));
  const inactive = tabs.find((tab) => tab !== active);
  const list = document.getElementById("tab-list");

  if (!active || !inactive) return;

  const difference = list.clientHeight - inactive.offsetHeight;
  active.style.paddingBottom = `${difference / 2}px`;
}

function switchTab(name) {
  if (name === tabsState.active) return;
  if (!hasOwn(tabsState.tabs, name)) return;
  if (activeTagFilter && tabMetadata(name).tag !== activeTagFilter) {
    activeTagFilter = "";
  }
  tabsState.active = name;
  setSource(tabsState.tabs[name], { scrollTop: true });
  renderTabBar();
  scrollActiveTabIntoView();
  adjustActiveTabPadding();
}

function addTab(name, content, tag = "") {
  if (hasOwn(tabsState.tabs, name)) name = newTabName(name);
  tabsState.tabs[name] = content;
  tabsState.order.push(name);
  tabsState.active = name;
  if (tag) tabMetadata(name).tag = tag;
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
  if (tabsState.metadata) delete tabsState.metadata[name];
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

async function renameTab(oldName, requestedName) {
  const input =
    requestedName === undefined
      ? await showPrompt(
          "Choose a new name for this tab.",
          oldName,
          "Rename tab",
        )
      : requestedName;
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
  if (tabsState.metadata?.[oldName]) {
    tabsState.metadata[trimmed] = tabsState.metadata[oldName];
    delete tabsState.metadata[oldName];
  }
  tabsState.order[idx] = trimmed;
  if (tabsState.active === oldName) tabsState.active = trimmed;
  persistTabs();
  renderTabBar();
  scrollActiveTabIntoView();
}
