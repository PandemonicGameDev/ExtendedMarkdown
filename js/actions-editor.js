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

let outsidePointerDown = false;

modal.addEventListener("pointerdown", (e) => {
  outsidePointerDown = e.target === modal;
});

modal.addEventListener("click", (e) => {
  if (e.target === modal && outsidePointerDown) {
    closeEditor();
  }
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
