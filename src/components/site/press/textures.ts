import * as THREE from "three";

/** Process colours as printed on white paper. */
export const INKS = {
  cyan: "#00a3e0",
  magenta: "#e6007e",
  yellow: "#ffd400",
  black: "#1a1a1a",
} as const;
export const INK_ORDER = ["cyan", "magenta", "yellow", "black"] as const;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * The sheet after 0–4 printing units: each unit adds one ink, multiplied over the
 * earlier ones, the way overprinting builds a full-colour image.
 */
export function sheetTextures() {
  const W = 512;
  const H = 360;
  const layers: ((g: CanvasRenderingContext2D) => void)[] = [
    // Cyan: carton panel and a wave
    (g) => {
      g.fillStyle = INKS.cyan;
      g.fillRect(60, 60, 250, 240);
      g.beginPath();
      g.moveTo(330, 260);
      g.bezierCurveTo(380, 200, 420, 320, 470, 250);
      g.lineTo(470, 300);
      g.lineTo(330, 300);
      g.fill();
    },
    // Magenta: round brand mark overlapping the panel
    (g) => {
      g.fillStyle = INKS.magenta;
      g.beginPath();
      g.arc(250, 150, 80, 0, Math.PI * 2);
      g.fill();
      g.fillRect(330, 90, 140, 26);
    },
    // Yellow: band across everything
    (g) => {
      g.fillStyle = INKS.yellow;
      g.fillRect(40, 200, 440, 60);
      g.beginPath();
      g.arc(400, 170, 40, 0, Math.PI * 2);
      g.fill();
    },
    // Black: type, crop marks and colour bar
    (g) => {
      g.fillStyle = INKS.black;
      g.font = "600 30px Georgia, serif";
      g.fillText("Offset", 330, 160);
      g.font = "italic 30px Georgia, serif";
      g.fillText("Impression", 330, 192);
      g.strokeStyle = INKS.black;
      g.lineWidth = 2;
      for (const [x, y, dx, dy] of [
        [30, 30, 1, 1],
        [482, 30, -1, 1],
        [30, 330, 1, -1],
        [482, 330, -1, -1],
      ]) {
        g.beginPath();
        g.moveTo(x - dx * 20, y);
        g.lineTo(x + dx * 10, y);
        g.moveTo(x, y - dy * 20);
        g.lineTo(x, y + dy * 10);
        g.stroke();
      }
      g.fillRect(60, 316, 28, 10);
    },
  ];
  const bars = [INKS.cyan, INKS.magenta, INKS.yellow];
  return Array.from({ length: 5 }, (_, n) => {
    const [c, g] = canvas(W, H);
    g.fillStyle = "#fbfaf6";
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "multiply";
    for (let i = 0; i < n; i++) {
      layers[i](g);
      if (i < 3) {
        g.fillStyle = bars[i];
        g.fillRect(100 + i * 34, 316, 28, 10);
      }
    }
    return toTexture(c);
  });
}

/** Wraps around a cylinder: soft banding plus a dark gap so you can see it turn. */
export function cylinderTexture(base: string, gap = "#2b2a28", tint?: string) {
  const [c, g] = canvas(256, 32);
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, base);
  grad.addColorStop(0.5, "#ffffff");
  grad.addColorStop(1, base);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 32);
  g.globalAlpha = 0.25;
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 32);
  g.globalAlpha = 1;
  if (tint) {
    g.globalAlpha = 0.35;
    g.fillStyle = tint;
    g.fillRect(30, 0, 196, 32);
    g.globalAlpha = 1;
  }
  g.fillStyle = gap;
  g.fillRect(0, 0, 10, 32);
  return toTexture(c);
}

/** Soft round shadow under the machine (cheaper than real shadows on phones). */
export function shadowTexture() {
  const [c, g] = canvas(256, 128);
  const grad = g.createRadialGradient(128, 64, 10, 128, 64, 120);
  grad.addColorStop(0, "rgba(22,21,19,0.45)");
  grad.addColorStop(1, "rgba(22,21,19,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 128);
  return toTexture(c);
}

/* ---------- Carton (die-cutting scene) ---------- */

/**
 * The flat carton ("net"), in carton units: front panel 1 × 1.4 centred on the origin,
 * then right side, back and left side to the right; lid above and base below the front.
 */
export const NET = {
  w: 1,
  h: 1.4,
  d: 0.6,
  minX: -0.5,
  maxX: 2.7,
  minY: -1.3,
  maxY: 1.3,
} as const;
export const NET_OUTLINE: [number, number][] = [
  [-0.5, -1.3],
  [0.5, -1.3],
  [0.5, -0.7],
  [2.7, -0.7],
  [2.7, 0.7],
  [0.5, 0.7],
  [0.5, 1.3],
  [-0.5, 1.3],
];
export const NET_CREASES: [number, number, number, number][] = [
  [0.5, -0.7, 0.5, 0.7],
  [1.1, -0.7, 1.1, 0.7],
  [2.1, -0.7, 2.1, 0.7],
  [-0.5, 0.7, 0.5, 0.7],
  [-0.5, -0.7, 0.5, -0.7],
];

const NET_PX = 200;
const netW = (NET.maxX - NET.minX) * NET_PX;
const netH = (NET.maxY - NET.minY) * NET_PX;
const nx = (x: number) => (x - NET.minX) * NET_PX;
const ny = (y: number) => (NET.maxY - y) * NET_PX;

/** The printed artwork of the whole carton, as one canvas. */
export function netArtCanvas() {
  const [c, g] = canvas(netW, netH);
  g.fillStyle = "#fbfaf6";
  g.fillRect(0, 0, netW, netH);
  const rect = (x0: number, y0: number, x1: number, y1: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(nx(x0), ny(y1), (x1 - x0) * NET_PX, (y1 - y0) * NET_PX);
  };
  g.globalCompositeOperation = "multiply";
  // Sides cyan, back yellow band, lid magenta stripe.
  rect(0.5, -0.7, 1.1, 0.7, INKS.cyan);
  rect(2.1, -0.7, 2.7, 0.7, INKS.cyan);
  rect(1.1, -0.2, 2.1, 0.25, INKS.yellow);
  rect(-0.5, 0.95, 0.5, 1.1, INKS.magenta);
  // Front: brand mark.
  g.fillStyle = INKS.magenta;
  g.beginPath();
  g.arc(nx(0), ny(0.25), 0.28 * NET_PX, 0, Math.PI * 2);
  g.fill();
  rect(-0.5, -0.45, 0.5, -0.3, INKS.yellow);
  g.fillStyle = INKS.cyan;
  g.beginPath();
  g.arc(nx(0.14), ny(0.12), 0.16 * NET_PX, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = "source-over";
  g.fillStyle = INKS.black;
  g.textAlign = "center";
  g.font = `600 ${0.13 * NET_PX}px Georgia, serif`;
  g.fillText("Offset", nx(0), ny(-0.12));
  g.font = `italic ${0.13 * NET_PX}px Georgia, serif`;
  g.fillText("Impression", nx(0), ny(-0.26));
  g.font = `600 ${0.1 * NET_PX}px Georgia, serif`;
  g.fillText("Offset Impression", nx(1.6), ny(0.05));
  // Barcode on the base.
  for (let i = 0; i < 22; i++) {
    const w = (i * 7) % 3 === 0 ? 5 : 2;
    g.fillRect(nx(-0.25) + i * 7, ny(-0.85), w, 0.25 * NET_PX);
  }
  return c;
}

/** A texture showing one panel of the carton art (x0..x1, y0..y1 in carton units). */
export function panelTexture(
  art: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
) {
  const t = toTexture(art);
  t.repeat.set((x1 - x0) / (NET.maxX - NET.minX), (y1 - y0) / (NET.maxY - NET.minY));
  t.offset.set((x0 - NET.minX) / (NET.maxX - NET.minX), (y0 - NET.minY) / (NET.maxY - NET.minY));
  return t;
}

/** Sheet on the die-cutter: 2.0 × 1.6 units, the carton printed at half size in the middle. */
export const SHEET = { w: 2, h: 1.6, scale: 0.5 } as const;
const SHEET_PX = 500;

function netPath() {
  const k = SHEET.scale * SHEET_PX;
  const cx = (NET.minX + NET.maxX) / 2;
  const px = (x: number) => (SHEET.w * SHEET_PX) / 2 + (x - cx) * k;
  const py = (y: number) => (SHEET.h * SHEET_PX) / 2 - y * k;
  return { px, py, k };
}

/**
 * The sheet before cutting ("printed"), after the die has cut and creased it ("cut"), and
 * what stays behind once the carton is lifted out ("waste", with a see-through hole).
 */
export function dieSheetTextures(art: HTMLCanvasElement) {
  const W = SHEET.w * SHEET_PX;
  const H = SHEET.h * SHEET_PX;
  const make = (kind: "printed" | "cut" | "waste") => {
    const [c, g] = canvas(W, H);
    const { px, py, k } = netPath();
    g.fillStyle = "#f6f3ec";
    g.fillRect(0, 0, W, H);
    g.drawImage(
      art,
      px(NET.minX),
      py(NET.maxY),
      (NET.maxX - NET.minX) * k,
      (NET.maxY - NET.minY) * k,
    );
    // Crop marks
    g.strokeStyle = "#1a1a1a";
    g.lineWidth = 2;
    for (const [x, y] of [
      [30, 30],
      [W - 30, 30],
      [30, H - 30],
      [W - 30, H - 30],
    ]) {
      g.beginPath();
      g.moveTo(x - 14, y);
      g.lineTo(x + 14, y);
      g.moveTo(x, y - 14);
      g.lineTo(x, y + 14);
      g.stroke();
    }
    const outline = () => {
      g.beginPath();
      NET_OUTLINE.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))));
      g.closePath();
    };
    if (kind !== "printed") {
      g.lineWidth = 3;
      g.strokeStyle = "#1a1a1a";
      outline();
      g.stroke();
      g.setLineDash([10, 8]);
      g.strokeStyle = "#b4532a";
      for (const [x0, y0, x1, y1] of NET_CREASES) {
        g.beginPath();
        g.moveTo(px(x0), py(y0));
        g.lineTo(px(x1), py(y1));
        g.stroke();
      }
      g.setLineDash([]);
    }
    if (kind === "waste") {
      g.globalCompositeOperation = "destination-out";
      outline();
      g.fill();
    }
    return toTexture(c);
  };
  return { printed: make("printed"), cut: make("cut"), waste: make("waste") };
}

/** The cutting die: plywood with steel rules in the carton's shape. */
export function dieBoardTexture() {
  const W = SHEET.w * SHEET_PX;
  const H = SHEET.h * SHEET_PX;
  const [c, g] = canvas(W, H);
  g.fillStyle = "#c79a68";
  g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.18;
  g.strokeStyle = "#7a5332";
  for (let y = 8; y < H; y += 14) {
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(W / 3, y + 6, (2 * W) / 3, y - 6, W, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  const { px, py } = netPath();
  g.lineWidth = 7;
  g.strokeStyle = "#9aa0a4";
  g.beginPath();
  NET_OUTLINE.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))));
  g.closePath();
  g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = "#6c7276";
  for (const [x0, y0, x1, y1] of NET_CREASES) {
    g.beginPath();
    g.moveTo(px(x0), py(y0));
    g.lineTo(px(x1), py(y1));
    g.stroke();
  }
  return toTexture(c);
}
