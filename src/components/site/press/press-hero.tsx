"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { PressState } from "./press-scene";
import { webglAvailable } from "./webgl";

const PressScene = dynamic(() => import("./press-scene"), { ssr: false });

const STEPS = ["Cyan", "Magenta", "Yellow", "Black"];

/**
 * Homepage hero: our single-colour offset press in 3D, building itself when the page opens.
 * Scrolling runs the four passes of a full-colour job. The text stays readable on top; without WebGL
 * the hero is just the text.
 */
export function PressHero({ children }: { children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const state = useRef<PressState>({ progress: 0, reduced: false, start: 1e9 });
  // Assume 3D works so the page does not jump when it loads; fall back if it does not.
  const [ready, setReady] = useState(true);
  const [active, setActive] = useState(true);
  const [step, setStep] = useState(-1);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    state.current.reduced = motion.matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only capability check
    setReady(webglAvailable());

    const el = section.current;
    if (!el) return;
    const onScroll = () => {
      const r = el.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / total));
      state.current.progress = p;
      const s = Math.min(3, Math.floor(p * 4 + 1e-6));
      setStep((prev) => (prev === s ? prev : s));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(el);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      io.disconnect();
    };
  }, []);

  return (
    <section
      ref={section}
      className={`relative border-b border-rule paper-grain ${ready ? "h-[210vh]" : ""}`}
    >
      <div className={ready ? "sticky top-0 h-dvh overflow-hidden" : ""}>
        {ready && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] [mask-image:linear-gradient(to_bottom,transparent,black_14%)] lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[64%] lg:[mask-image:linear-gradient(to_right,transparent,black_22%)]">
            <PressScene state={state} active={active} />
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2 lg:bottom-8">
              {STEPS.map((s, i) => (
                <span
                  key={s}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[0.65rem] tracking-wider uppercase transition-all duration-500 ${
                    i <= step
                      ? "border-ink bg-ink text-paper"
                      : "border-rule bg-paper/70 text-graphite"
                  }`}
                >
                  Pass {i + 1} · {s}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="relative h-full">{children}</div>
      </div>
      {ready && (
        <p className="sr-only">
          Illustration based on our single-colour offset press. It prints one ink per pass, so as
          you scroll a sheet goes through four times: cyan, magenta, yellow and black.
        </p>
      )}
    </section>
  );
}
