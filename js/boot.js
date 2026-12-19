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
