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

