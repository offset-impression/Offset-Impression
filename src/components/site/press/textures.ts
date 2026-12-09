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
