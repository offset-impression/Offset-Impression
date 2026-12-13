"use client";

import { useEffect } from "react";

/**
 * Mouse effects for computers, with one listener for the whole page:
 * - a soft light that follows the mouse across the page (.cursor-glow);
 * - cards marked `data-tilt` lean towards the mouse in 3D, with a highlight;
 * - cards marked `data-spot` light up where the mouse is;
 * - buttons marked `data-magnetic` are drawn a little towards the mouse.
 * Only with a mouse or trackpad, and never when the computer is set to reduce motion.
 */
export function PointerEffects() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let tilted: HTMLElement | null = null;
    let pulled: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const release = (el: HTMLElement | null, ...props: string[]) => {
      if (!el) return;
      for (const p of props) el.style.removeProperty(p);
      el.removeAttribute("data-tilting");
    };

    const update = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
      root.setAttribute("data-pointer", "");

      const target = e.target as Element | null;

      const tilt = target?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (tilted !== tilt) release(tilted, "--tilt-x", "--tilt-y");
      tilted = tilt;
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        tilt.style.setProperty("--tilt-x", `${((0.5 - y) * 10).toFixed(2)}deg`);
        tilt.style.setProperty("--tilt-y", `${((x - 0.5) * 12).toFixed(2)}deg`);
        tilt.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
        tilt.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
        tilt.setAttribute("data-tilting", "");
      }

      const spot = target?.closest<HTMLElement>("[data-spot]");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--spot-x", `${(e.clientX - r.left).toFixed(0)}px`);
        spot.style.setProperty("--spot-y", `${(e.clientY - r.top).toFixed(0)}px`);
      }

      const magnet = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (pulled !== magnet) release(pulled, "--pull-x", "--pull-y");
      pulled = magnet;
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        magnet.style.setProperty("--pull-x", `${(dx * 0.22).toFixed(1)}px`);
        magnet.style.setProperty("--pull-y", `${(dy * 0.3).toFixed(1)}px`);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!fine.matches || calm.matches || e.pointerType !== "mouse") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onLeave = () => {
      root.removeAttribute("data-pointer");
      release(tilted, "--tilt-x", "--tilt-y");
      release(pulled, "--pull-x", "--pull-y");
      tilted = pulled = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <div aria-hidden className="cursor-glow" />;
}
