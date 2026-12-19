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

