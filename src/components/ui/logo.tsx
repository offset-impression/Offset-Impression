import Link from "next/link";
import { cn } from "@/lib/utils";

import { LogoMark, type LogoMotion } from "./logo-mark";

/** The mark and the written name, linking home. The mark assembles itself when the page opens. */
export function Logo({
  className,
  href = "/",
  motion = "assemble",
}: {
  className?: string;
  href?: string;
  motion?: LogoMotion;
}) {
  return (
    <Link
      href={href}
      className={cn("logo-link group inline-flex items-center gap-2.5 text-ink", className)}
      aria-label="Offset Impression home"
    >
      <LogoMark motion={motion} className="h-9 w-auto shrink-0" />
      <span className="inline-flex items-baseline gap-1.5">
        <span className="font-display text-[1.15rem] font-semibold tracking-[-0.03em]">Offset</span>
        <span className="font-serif text-[1.3rem] leading-none text-copper italic">Impression</span>
      </span>
    </Link>
  );
}
