"use client";

import { useEffect, useRef, useState } from "react";
import { Container, Eyebrow } from "@/components/ui/container";
import { Missing } from "@/components/site/missing";
import { CONFIRMED } from "@/lib/site/facts";

export type Machine = {
  /** File name in public/machines, without extension (.mp4 and .jpg poster). */
  file: string;
  name: string;
  text: string;
  /** Make and model, once the owner has confirmed it. */
  model?: string;
};

/**
 * Real footage from the workshop, played by scrolling: each clip runs forward as the
 * visitor scrolls down and backwards as they scroll up, inside a frame that turns in 3D.
 * With reduced motion it is an ordinary video with controls.
 */
export function MachineReel({ machines }: { machines: Machine[] }) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only preference check
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <section aria-labelledby="machines-title" className="bg-ink text-paper">
      <Container className="pt-20 md:pt-28">
        <div className="grid reveal gap-6 md:grid-cols-12">
          <div className="md:col-span-7">
            <Eyebrow className="text-paper/50">Inside our workshop</Eyebrow>
            <h2 id="machines-title" className="mt-4 text-headline font-semibold">
              The machines behind your print.
            </h2>
          </div>
          <p className="self-end text-lg leading-relaxed text-paper/65 md:col-span-5">
            Real footage from our workshop in Karachi.{" "}
            {reduced ? "Press play to watch." : "Scroll to run each machine."} More on{" "}
            <a
              href={CONFIRMED.instagram.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-copper underline-offset-4 hover:underline"
            >
              our Instagram
            </a>
            .
          </p>
        </div>
      </Container>
      {machines.map((m, i) => (
        <MachineScene key={m.file} machine={m} index={i} reduced={reduced} />
      ))}
    </section>
  );
}

function MachineScene({
  machine,
  index,
  reduced,
}: {
  machine: Machine;
  index: number;
  reduced: boolean;
}) {
  const block = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const flip = index % 2 === 1;

  useEffect(() => {
    if (reduced) return;
    const el = block.current;
    const v = video.current;
    if (!el || !v) return;
    let raf = 0;
    let shown = 0;
    let visible = false;

    // Phones only decode frames for seeking once the video has played a moment.
    const prime = () => {
      v.play()
        .then(() => v.pause())
        .catch(() => {});
    };

    const tick = () => {
      raf = 0;
      if (!visible) return;
      const r = el.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / total));
      // Ease towards the scroll position so the footage glides instead of jumping.
      shown += (p - shown) * 0.18;
      const d = v.duration;
      if (d && !v.seeking) {
        const t = Math.min(d - 0.05, shown * d);
        if (Math.abs(v.currentTime - t) > 1 / 30) v.currentTime = t;
      }
      // Enter turned away and small, face the visitor in the middle, turn the other way out.
      const enter = Math.min(1, Math.max(0, (-r.top + window.innerHeight) / window.innerHeight));
      const turn = (flip ? -1 : 1) * ((1 - enter) * -22 + Math.max(0, shown - 0.75) * 32);
      const scale = 0.86 + enter * 0.14;
      if (frame.current) {
        frame.current.style.transform = `perspective(1400px) rotateY(${turn}deg) rotateX(${(1 - enter) * 8}deg) scale(${scale})`;
      }
      if (bar.current) bar.current.style.transform = `scaleX(${shown})`;
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          prime();
          if (!raf) raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced, flip]);

  const src = `/machines/${machine.file}.mp4`;
  const poster = `/machines/${machine.file}.jpg`;

  return (
    <div
      ref={block}
      data-testid="machine"
      className={reduced ? "py-12 md:py-16" : "relative h-[240vh]"}
    >
      <div className={reduced ? "" : "sticky top-0 flex h-dvh items-center overflow-hidden"}>
        <Container className="grid w-full items-center gap-8 py-8 md:grid-cols-12 md:gap-12">
          <div className={`md:col-span-5 ${flip ? "md:order-2 md:col-start-8" : ""}`}>
            <span className="font-mono text-sm text-copper">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-3 text-2xl font-semibold md:text-4xl">{machine.name}</h3>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-paper/65">{machine.text}</p>
            <p className="mt-5 text-sm text-paper/50">
              {machine.model ?? <Missing tone="dark" what="make and model" />}
            </p>
          </div>
          <div
            className={`flex justify-center md:col-span-6 ${flip ? "md:order-1" : "md:col-start-7"}`}
          >
            <div
              ref={frame}
              className="relative aspect-[9/16] h-[58dvh] max-h-[720px] overflow-hidden rounded-lg bg-paper/5 shadow-2xl ring-1 ring-paper/15 will-change-transform md:h-[78dvh]"
            >
              {reduced ? (
                <video
                  src={src}
                  poster={poster}
                  controls
                  muted
                  playsInline
                  preload="none"
                  className="h-full w-full object-cover"
                  aria-label={`Video: ${machine.name} in our workshop`}
                />
              ) : (
                <>
                  <video
                    ref={video}
                    src={src}
                    poster={poster}
                    muted
                    playsInline
                    preload="auto"
                    tabIndex={-1}
                    aria-label={`Video: ${machine.name} in our workshop, played by scrolling`}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-paper/15">
                    <div ref={bar} className="h-full origin-left scale-x-0 bg-copper" />
                  </div>
                </>
              )}
            </div>
          </div>
        </Container>
      </div>
    </div>
  );
}
