"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Container, Eyebrow } from "@/components/ui/container";

import type { SceneState } from "./kit";
import { webglAvailable } from "./webgl";

const DieCutScene = dynamic(() => import("./diecut-scene"), { ssr: false });

const STEPS = [
  {
    title: "Printed sheet",
    text: "The printed sheet is laid on the platen of our die-cutting machine.",
  },
  {
    title: "Cut and creased",
    text: "The platen closes against the cutting die. One press cuts the shape and creases the folds.",
  },
  {
    title: "Folded into a box",
    text: "The carton comes out of the sheet and folds along its creases.",
  },
];
/** Where each step starts, as scroll progress through the section. */
const STEP_AT = [0, 0.14, 0.52];

/**
 * "From sheet to box": a scroll-driven 3D story on our die-cutting machine. With reduced
 * motion it shows the finished box and all three steps at once.
 */
export function DieCutStory() {
  const section = useRef<HTMLElement>(null);
  const state = useRef<SceneState>({ progress: 0, reduced: false, start: 1e9 });
  const [ready, setReady] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    state.current.reduced = still;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only capability check
    setReady(webglAvailable());
    setReduced(still);
    const el = section.current;
    if (!el) return;
    const onScroll = () => {
      if (still) {
        state.current.progress = 1;
        return;
      }
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      state.current.progress = p;
      const s = STEP_AT.filter((a) => p >= a).length - 1;
      setStep((prev) => (prev === s ? prev : s));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), {
      rootMargin: "20% 0px",
    });
    io.observe(el);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      io.disconnect();
    };
  }, []);

  const scroll = ready && !reduced;

  return (
    <section
      ref={section}
      aria-labelledby="sheet-to-box"
      className={`relative border-y border-rule bg-paper-2/60 ${scroll ? "h-[340vh]" : ""}`}
    >
      <div
        className={scroll ? "sticky top-0 flex h-dvh flex-col overflow-hidden lg:block" : "py-20"}
      >
        {ready && (
          <div
            className={
              scroll
                ? "pointer-events-none relative order-2 min-h-0 flex-1 [mask-image:linear-gradient(to_bottom,transparent,black_14%)] lg:absolute lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[62%] lg:[mask-image:linear-gradient(to_right,transparent,black_22%)]"
                : "relative mx-auto aspect-[4/3] max-w-3xl"
            }
          >
            <DieCutScene state={state} active={active} />
          </div>
        )}
        <Container
          className={
            scroll ? "relative order-1 flex flex-col pt-20 lg:h-full lg:justify-center lg:pt-0" : ""
          }
        >
          <div className="max-w-md">
            <Eyebrow>How a carton is made</Eyebrow>
            <h2 id="sheet-to-box" className="mt-4 text-headline font-semibold">
              From printed sheet to finished box.
            </h2>
            <ol className="mt-6 space-y-3 md:mt-10 md:space-y-5">
              {STEPS.map((s, i) => {
                const on = !scroll || i === step;
                return (
                  <li
                    key={s.title}
                    data-testid="carton-step"
                    aria-current={scroll && on ? "step" : undefined}
                    className={`border-l-2 pl-4 transition-all duration-500 ${
                      on ? "border-copper opacity-100" : "border-rule opacity-45"
                    }`}
                  >
                    <span className="font-mono text-xs text-copper">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-lg font-semibold">{s.title}</h3>
                    <p
                      className={`text-sm leading-relaxed text-graphite md:text-base ${
                        on ? "" : "max-lg:hidden"
                      }`}
                    >
                      {s.text}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        </Container>
      </div>
      {ready && (
        <p className="sr-only">
          Illustration based on our die-cutting machine: a printed sheet is cut and creased, and the
          carton is folded into a box.
        </p>
      )}
    </section>
  );
}
