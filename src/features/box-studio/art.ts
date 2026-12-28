import * as THREE from "three";

import { isDark, type BoxDesign } from "./options";

/** Draws the printed panels of the box, plus a mask that says where the gold foil is. */

const KRAFT = "#bd8f60";
const GOLD = "#f2c766";

export type PanelKind = "front" | "side" | "top" | "plain";
export type PanelArt = { map: THREE.CanvasTexture; surface: THREE.CanvasTexture };

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function fibres(g: CanvasRenderingContext2D, w: number, h: number) {
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = i % 2 ? "rgba(70,40,12,.10)" : "rgba(255,235,200,.12)";
    // A fixed pattern, so the board does not flicker while you change the design.
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 12543.987) % 1;
    g.fillRect(Math.abs(x) * w, Math.abs(y) * h, 7, 1.2);
  }
}

export function panelArt(
  kind: PanelKind,
  widthCm: number,
  heightCm: number,
  design: BoxDesign,
  logo: ImageBitmap | null,
  fonts: { display: string; sans: string },
): PanelArt {
  const px = Math.min(48, 1024 / Math.max(widthCm, heightCm));
  const w = Math.max(16, Math.round(widthCm * px));
  const h = Math.max(16, Math.round(heightCm * px));
  const art = canvas(w, h);
  const mask = canvas(w, h);
  const kraft = design.finish === "kraft";
  const foil = design.finish === "foil";

  art.g.fillStyle = kraft ? KRAFT : design.color;
  art.g.fillRect(0, 0, w, h);
  if (kraft) fibres(art.g, w, h);
  // Surface: green = roughness, blue = metal.
  const rough = design.finish === "gloss" ? 70 : kraft ? 245 : 190;
  mask.g.fillStyle = `rgb(0,${rough},0)`;
  mask.g.fillRect(0, 0, w, h);

  const ink = foil ? GOLD : kraft ? design.color : isDark(design.color) ? "#f7f1e4" : "#1a1816";
  const both = (draw: (g: CanvasRenderingContext2D, color: string) => void) => {
    draw(art.g, ink);
    if (foil) draw(mask.g, "rgb(0,70,190)");
  };
  const m = Math.min(w, h);

  if (kind !== "plain") {
    both((g, color) => {
      g.strokeStyle = color;
      g.lineWidth = Math.max(1.5, m * 0.008);
      g.strokeRect(m * 0.07, m * 0.07, w - m * 0.14, h - m * 0.14);
    });
    const name = design.brand.trim();
    const upright = kind === "side" && h > w * 1.5;
    const across = (upright ? h : w) * 0.74;
    const depth = (upright ? w : h) * (kind === "side" ? 0.3 : 0.26);
    const place = (g: CanvasRenderingContext2D, dy = 0) => {
      g.translate(w / 2, h / 2);
      if (upright) g.rotate(-Math.PI / 2);
      g.translate(0, dy);
    };
    let textY = 0;
    if (logo && kind !== "side") {
      const boxW = w * 0.62;
      const boxH = h * (name ? 0.42 : 0.62);
      const k = Math.min(boxW / logo.width, boxH / logo.height);
      const lw = logo.width * k;
      const lh = logo.height * k;
      const y = h * (name ? 0.4 : 0.5) - lh / 2;
      art.g.drawImage(logo, w / 2 - lw / 2, y, lw, lh);
      textY = h * 0.24;
    }
    if (name) {
      both((g, color) => {
        g.save();
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = color;
        let size = depth;
        g.font = `${size}px ${fonts.display}`;
        size = Math.min(size, (size * across) / g.measureText(name).width);
        if (textY) size *= 0.6;
        g.font = `${size}px ${fonts.display}`;
        place(g, textY);
        g.fillText(name, 0, 0);
        if (kind === "front" && !textY) {
          g.fillRect(-m * 0.09, size * 0.72, m * 0.18, Math.max(1.5, m * 0.008));
        }
        g.restore();
      });
    }
  }

  const map = new THREE.CanvasTexture(art.c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const surface = new THREE.CanvasTexture(mask.c);
  return { map, surface };
}
