/** What a visitor can choose in the 3D box studio, and how it is written in a request. */

export type Size = { length: number; width: number; height: number };
export type Finish = "matt" | "gloss" | "foil" | "kraft";

export type BoxDesign = Size & {
  shape: string;
  color: string;
  finish: Finish;
  brand: string;
};

export const LIMITS = { min: 3, max: 40 } as const;

/** Starting points, in centimetres. Every size can be changed. */
export const SHAPES: { id: string; label: string; size: Size }[] = [
  { id: "perfume", label: "Perfume", size: { length: 7, width: 5, height: 13 } },
  { id: "cosmetics", label: "Skincare", size: { length: 6, width: 6, height: 9 } },
  { id: "medicine", label: "Medicine", size: { length: 12, width: 4, height: 6 } },
  { id: "soap", label: "Soap", size: { length: 10, width: 7, height: 4 } },
  { id: "sweets", label: "Sweets", size: { length: 20, width: 16, height: 6 } },
];

export const COLORS = [
  { value: "#14213d", label: "Navy" },
  { value: "#0f5c4a", label: "Green" },
  { value: "#c8102a", label: "Red" },
  { value: "#e9b9b2", label: "Blush" },
  { value: "#f4efe4", label: "Cream" },
  { value: "#171615", label: "Black" },
] as const;

export const FINISHES: { id: Finish; label: string }[] = [
  { id: "matt", label: "Matt" },
  { id: "gloss", label: "Gloss" },
  { id: "foil", label: "Gold foil" },
  { id: "kraft", label: "Kraft board" },
];

export function clampSize(value: number) {
  if (!Number.isFinite(value)) return LIMITS.min;
  return Math.min(LIMITS.max, Math.max(LIMITS.min, Math.round(value * 2) / 2));
}

export function cleanBrand(value: string) {
  return value.replace(/\s+/g, " ").slice(0, 24);
}

/** True for dark colours, so the print on top is light. */
export function isDark(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 140;
}

/** The design in words, for WhatsApp and the quote form. */
export function describeBox(d: BoxDesign) {
  const shape = SHAPES.find((s) => s.id === d.shape)?.label ?? "Custom";
  const color = COLORS.find((c) => c.value === d.color)?.label ?? d.color;
  const finish = FINISHES.find((f) => f.id === d.finish)?.label ?? d.finish;
  return [
    `Box: ${shape}`,
    `Size (L x W x H): ${d.length} x ${d.width} x ${d.height} cm`,
    `Colour: ${d.finish === "kraft" ? `${color} print on kraft` : color}`,
    `Finish: ${finish}`,
    ...(d.brand.trim() ? [`Name on box: ${d.brand.trim()}`] : []),
  ].join("\n");
}
