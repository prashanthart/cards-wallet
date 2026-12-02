export const CARD_COLORS = [
  { name: "Light Blue", value: "#8ecae6" },
  { name: "Navy", value: "#1f3b73" },
  { name: "Black", value: "#222222" },
  { name: "Purple", value: "#6a4c93" },
  { name: "Green", value: "#2e7d32" },
  { name: "Teal", value: "#00838f" },
  { name: "Red", value: "#c62828" },
  { name: "Orange", value: "#ef6c00" },
  { name: "Pink", value: "#d81b60" },
  { name: "Gold", value: "#c9a227" },
  { name: "Silver", value: "#b0b7c3" },
];

export const DEFAULT_COLOR = "#0a023e"; // light blue

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

export function isLight(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

// main text/icon color that stays readable on the card color
export const textOn = (hex) => (isLight(hex) ? "#12202e" : "#ffffff");
// softer secondary text color
export const subTextOn = (hex) => (isLight(hex) ? "#3b4a5a" : "#dfe6f5");