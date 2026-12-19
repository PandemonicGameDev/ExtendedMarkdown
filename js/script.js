"use strict";

/* =========================================================
         Built-in palette
         ========================================================= */
const COLORS = {
  red: { bright: "#ff6b6b", deep: "#b00020" },
  orange: { bright: "#ffa94d", deep: "#a04a00" },
  yellow: { bright: "#ffd93d", deep: "#8a6d00" },
  lime: { bright: "#a3e635", deep: "#4a7a00" },
  green: { bright: "#5cd67a", deep: "#1b7a3a" },
  teal: { bright: "#14b8a6", deep: "#006b5e" },
  cyan: { bright: "#67e8f9", deep: "#006a7a" },
  blue: { bright: "#6bb6ff", deep: "#0a4a8a" },
  purple: { bright: "#c084fc", deep: "#6a1fa0" },
  magenta: { bright: "#e879f9", deep: "#9a1fa0" },
  pink: { bright: "#ff8ac4", deep: "#a02060" },
  brown: { bright: "#c98a5b", deep: "#7a4a20" },
  gray: { bright: "#adb5bd", deep: "#4a4a4a" },
  grey: { bright: "#adb5bd", deep: "#4a4a4a" },
  white: { bright: "#f8f9fa", deep: "#2a2a2a" },
};

function hexToRgb(h) {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}
function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function blend(hex1, hex2, t) {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

