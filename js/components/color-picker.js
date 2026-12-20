/* =========================================================
 Custom color picker
========================================================= */
const COLOR_PICKER_PRESETS = [
  { name: "Coral", color: "#f07868" },
  { name: "Orange", color: "#f29b55" },
  { name: "Amber", color: "#d8b64c" },
  { name: "Green", color: "#70b879" },
  { name: "Teal", color: "#45b7a3" },
  { name: "Blue", color: "#6699ff" },
  { name: "Violet", color: "#9b7bea" },
  { name: "Pink", color: "#df78aa" },
];

function createColorPicker(value) {
  const picker = document.createElement("div");
  picker.className = "color-picker color-picker-component";

  const sv = document.createElement("div");
  sv.className = "color-picker-sv";
  sv.setAttribute("role", "slider");
  sv.setAttribute("tabindex", "0");
  sv.setAttribute("aria-label", "Saturation and value");
  sv.setAttribute("aria-valuemin", "0");
  sv.setAttribute("aria-valuemax", "100");
  const marker = document.createElement("span");
  marker.className = "color-picker-sv-marker";
  marker.setAttribute("aria-hidden", "true");
  sv.appendChild(marker);

  const hue = document.createElement("input");
  hue.type = "range";
  hue.className = "color-picker-hue";
  hue.min = "0";
  hue.max = "360";
  hue.step = "1";
  hue.setAttribute("aria-label", "Hue");
  const hueTrack = document.createElement("div");
  hueTrack.className = "color-picker-hue-track";
  hueTrack.appendChild(hue);

  const hex = document.createElement("input");
  hex.type = "text";
  hex.className = "color-picker-hex";
  hex.maxLength = 7;
  hex.spellcheck = false;
  hex.autocomplete = "off";
  hex.setAttribute("aria-label", "Hex color");
  hex.setAttribute("inputmode", "text");

  const presets = document.createElement("div");
  presets.className = "color-picker-presets";
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", "Example colors");

  let color = /^#[0-9a-f]{6}$/i.test(value) ? value : "#6699ff";
  let hsv = hexToHsv(color);

  const render = () => {
    color = hsvToHex(hsv);
    sv.style.setProperty("--picker-hue", "hsl(" + hsv.h + " 100% 50%)");
    marker.style.left = hsv.s * 100 + "%";
    marker.style.top = (1 - hsv.v) * 100 + "%";
    sv.setAttribute("aria-valuenow", String(Math.round(hsv.s * 100)));
    sv.setAttribute(
      "aria-valuetext",
      Math.round(hsv.s * 100) +
        "% saturation, " +
        Math.round(hsv.v * 100) +
        "% value",
    );
    hue.value = String(Math.round(hsv.h));
    hex.value = color.toUpperCase();
    picker.dataset.color = color;
    presets.querySelectorAll(".color-picker-preset").forEach((swatch) => {
      const selected = swatch.dataset.color.toLowerCase() === color;
      swatch.classList.toggle("selected", selected);
      swatch.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  };

  const update = () => {
    render();
    picker.dispatchEvent(new Event("input", { bubbles: true }));
  };

  Object.defineProperty(picker, "value", {
    get: () => color,
    set: (next) => {
      if (!/^#[0-9a-f]{6}$/i.test(next)) return;
      hsv = hexToHsv(next);
      render();
    },
  });

  const updateFromPointer = (event) => {
    const bounds = sv.getBoundingClientRect();
    hsv.s = Math.max(
      0,
      Math.min(1, (event.clientX - bounds.left) / bounds.width),
    );
    hsv.v =
      1 -
      Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    update();
  };
  sv.addEventListener("pointerdown", (event) => {
    sv.setPointerCapture(event.pointerId);
    updateFromPointer(event);
  });
  sv.addEventListener("pointermove", (event) => {
    if (sv.hasPointerCapture(event.pointerId)) updateFromPointer(event);
  });
  sv.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 0.05 : 0.01;
    if (event.key === "ArrowLeft") hsv.s = Math.max(0, hsv.s - step);
    else if (event.key === "ArrowRight") hsv.s = Math.min(1, hsv.s + step);
    else if (event.key === "ArrowUp") hsv.v = Math.min(1, hsv.v + step);
    else if (event.key === "ArrowDown") hsv.v = Math.max(0, hsv.v - step);
    else return;
    event.preventDefault();
    update();
  });
  hue.addEventListener("input", () => {
    hsv.h = Number(hue.value);
    update();
  });
  hex.addEventListener("input", () => {
    if (!/^#[0-9a-f]{6}$/i.test(hex.value)) return;
    hsv = hexToHsv(hex.value);
    render();
    picker.dispatchEvent(new Event("input", { bubbles: true }));
  });
  hex.addEventListener("change", () => {
    if (!/^#[0-9a-f]{6}$/i.test(hex.value)) render();
  });

  COLOR_PICKER_PRESETS.forEach((preset) => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "color-picker-preset";
    swatch.style.backgroundColor = preset.color;
    swatch.dataset.color = preset.color;
    swatch.title = preset.name;
    swatch.setAttribute("aria-label", preset.name);
    swatch.addEventListener("click", () => {
      hsv = hexToHsv(preset.color);
      update();
    });
    presets.appendChild(swatch);
  });

  picker.append(sv, hueTrack, hex, presets);
  render();
  return picker;
}

function hexToHsv(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((channel) => parseInt(channel, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? delta / max : 0, v: max };
}

function hsvToHex({ h, s, v }) {
  const chroma = v * s;
  const section = h / 60;
  const secondary = chroma * (1 - Math.abs((section % 2) - 1));
  const match = v - chroma;
  const rgb =
    section < 1
      ? [chroma, secondary, 0]
      : section < 2
        ? [secondary, chroma, 0]
        : section < 3
          ? [0, chroma, secondary]
          : section < 4
            ? [0, secondary, chroma]
            : section < 5
              ? [secondary, 0, chroma]
              : [chroma, 0, secondary];
  return (
    "#" +
    rgb
      .map((channel) =>
        Math.round((channel + match) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
