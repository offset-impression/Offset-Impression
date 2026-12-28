"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { webglAvailable } from "@/components/site/press/webgl";
import { WhatsAppButton } from "@/components/site/whatsapp";
import { Button, LinkButton } from "@/components/ui/button";
import { whatsappLink } from "@/lib/site/whatsapp-link";
import { cn } from "@/lib/utils";

import type { BoxView } from "./box-scene";
import {
  COLORS,
  FINISHES,
  LIMITS,
  SHAPES,
  clampSize,
  cleanBrand,
  describeBox,
  type BoxDesign,
  type Size,
} from "./options";

const BoxScene = dynamic(() => import("./box-scene"), { ssr: false });

const SIDES: { key: keyof Size; label: string }[] = [
  { key: "length", label: "Length" },
  { key: "width", label: "Width" },
  { key: "height", label: "Height" },
];

const chip = (on: boolean) =>
  cn(
    "min-h-11 rounded-full border px-4 text-sm font-medium transition-colors",
    on ? "border-ink bg-ink text-paper" : "border-rule text-ink-2 hover:border-ink",
  );

export function BoxStudio({ whatsapp }: { whatsapp: string | null }) {
  const [design, setDesign] = useState<BoxDesign>({
    shape: SHAPES[0].id,
    ...SHAPES[0].size,
    color: COLORS[0].value,
    finish: "foil",
    brand: "Your Brand",
  });
  const [logo, setLogo] = useState<ImageBitmap | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(true);
  const [active, setActive] = useState(true);
  const viewRef = useRef<BoxView>({ yaw: -0.6, pitch: 0.28, open: false, idle: true });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const takePictureRef = useRef<(() => string) | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only capability check
    setReady(webglAvailable());
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) viewRef.current.idle = false;
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const change = (part: Partial<BoxDesign>) => setDesign((d) => ({ ...d, ...part }));

  function turn(yaw: number, pitch = 0) {
    const v = viewRef.current;
    v.idle = false;
    v.yaw += yaw;
    v.pitch = Math.min(1.1, Math.max(-0.5, v.pitch + pitch));
  }
  function onMove(e: PointerEvent) {
    if (!drag.current) return;
    turn((e.clientX - drag.current.x) * 0.011, (e.clientY - drag.current.y) * 0.007);
    drag.current = { x: e.clientX, y: e.clientY };
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowLeft") turn(-0.3);
    else if (e.key === "ArrowRight") turn(0.3);
    else return;
    e.preventDefault();
  }
  function toggleLid() {
    viewRef.current.open = !open;
    viewRef.current.pitch = open ? 0.28 : 0.5;
    setOpen(!open);
  }

  async function onLogo(file: File | undefined) {
    if (!file) return;
    setLogoError(null);
    try {
      setLogo(await createImageBitmap(file));
      setDesign((d) => (d.brand === "Your Brand" ? { ...d, brand: "" } : d));
    } catch {
      setLogoError("We could not open that picture. Please try a PNG or JPG.");
    }
  }

  function savePicture() {
    const url = takePictureRef.current?.();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-box-offset-impression.png";
    a.click();
  }

  const words = describeBox(design);
  const request = `Hello Offset Impression, I designed this box on your website and would like a quotation.\n\n${words}\nQuantity: `;
  const quoteHref = `/quote?${new URLSearchParams({ product: "printed-folding-cartons", notes: words })}`;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="min-w-0 lg:col-span-7">
        <div className="lg:sticky lg:top-24">
          {ready ? (
            <div
              ref={stage}
              role="group"
              tabIndex={0}
              aria-label="3D preview of your box. Use the left and right arrow keys to turn it."
              data-testid="box-stage"
              className="relative h-[52svh] min-h-80 cursor-grab touch-pan-y overflow-hidden rounded-lg border border-rule bg-[radial-gradient(circle_at_50%_42%,#3a342c,#181715_68%)] select-none active:cursor-grabbing lg:h-[68svh]"
              onPointerDown={(e) => {
                drag.current = { x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={onMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={onKey}
            >
              <BoxScene
                design={design}
                logo={logo}
                viewRef={viewRef}
                active={active}
                takePictureRef={takePictureRef}
              />
              <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-mono text-xs text-ink-2">
                Drag sideways to turn · {design.length} × {design.width} × {design.height} cm
              </p>
            </div>
          ) : (
            <p className="rounded-lg border border-rule p-8 text-graphite">
              Your browser cannot show the 3D preview, but you can still choose your box and ask for
              a quotation.
            </p>
          )}
          {ready && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={toggleLid} aria-pressed={open}>
                {open ? "Close the box" : "Open the box"}
              </Button>
              <Button variant="secondary" size="sm" onClick={savePicture}>
                Save picture
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="min-w-0 space-y-8 lg:col-span-5">
        <fieldset>
          <legend className="mb-3 font-semibold">What is it for?</legend>
          <div className="flex flex-wrap gap-2">
            {SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={design.shape === s.id}
                className={chip(design.shape === s.id)}
                onClick={() => change({ shape: s.id, ...s.size })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-3 font-semibold">Size in cm</legend>
          {SIDES.map(({ key, label }) => (
            <label key={key} className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3">
              <span className="text-sm text-graphite">{label}</span>
              <input
                type="range"
                min={LIMITS.min}
                max={LIMITS.max}
                step={0.5}
                value={design[key]}
                onChange={(e) => change({ [key]: clampSize(Number(e.target.value)) })}
                className="h-11 w-full accent-copper"
              />
              <output className="text-right font-mono text-sm">{design[key]}</output>
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-semibold">Colour</legend>
          <div className="flex flex-wrap items-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-label={c.label}
                aria-pressed={design.color === c.value}
                className={cn(
                  "size-11 rounded-full border-2",
                  design.color === c.value ? "border-copper" : "border-rule",
                )}
                style={{ backgroundColor: c.value }}
                onClick={() => change({ color: c.value })}
              />
            ))}
            <label className="flex min-h-11 items-center gap-2 text-sm text-graphite">
              <input
                type="color"
                value={design.color}
                onChange={(e) => change({ color: e.target.value })}
                className="size-11 cursor-pointer rounded-sm border border-rule bg-transparent"
              />
              Your own
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-semibold">Finish</legend>
          <div className="flex flex-wrap gap-2">
            {FINISHES.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={design.finish === f.id}
                className={chip(design.finish === f.id)}
                onClick={() => change({ finish: f.id })}
              >
                {f.label}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="box-brand" className="mb-3 block font-semibold">
            Name on the box
          </label>
          <input
            id="box-brand"
            value={design.brand}
            maxLength={24}
            onChange={(e) => change({ brand: cleanBrand(e.target.value) })}
            className="h-12 w-full rounded-sm border border-rule bg-card px-4 text-base"
          />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-rule px-4 text-sm font-medium focus-within:border-copper hover:border-ink">
              {logo ? "Change logo" : "Try your logo"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => void onLogo(e.target.files?.[0])}
              />
            </label>
            {logo && (
              <button
                type="button"
                className="min-h-11 text-sm text-graphite underline underline-offset-4"
                onClick={() => setLogo(null)}
              >
                Remove
              </button>
            )}
          </div>
          <p role="status" className="mt-2 text-sm text-graphite">
            {logoError ?? "Your logo stays on your device. It is not uploaded."}
          </p>
        </div>

        <div className="border-t border-rule pt-6">
          <div className="flex flex-wrap gap-3">
            <LinkButton href={quoteHref} size="lg">
              Get a quote for this box
            </LinkButton>
            <WhatsAppButton
              href={whatsappLink(whatsapp, request)}
              label="Send on WhatsApp"
              size="lg"
            />
          </div>
          <p className="mt-4 text-sm text-graphite">
            This preview is only an idea of the look. We confirm the size, board and finish in your
            quotation, and you approve a proof before we print.
          </p>
        </div>
      </div>
    </div>
  );
}
