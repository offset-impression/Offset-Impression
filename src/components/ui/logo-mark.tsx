import { cn } from "@/lib/utils";

/**
 * The Offset Impression mark, redrawn as a vector from the logo on our Instagram page.
 * Each colour is its own layer so it can move:
 *   "assemble" — the halves swing in from the centre line, like sheets going through the press
 *   "breathe"  — the colour rings swell and settle gently, out of step (for large decorative use)
 *   "showcase" — assembles, then keeps breathing
 *   "still"    — no motion
 * Hovering a link that contains the mark spreads the layers apart a little.
 * Everything is still when the device is set to reduce motion.
 */
export type LogoMotion = "assemble" | "breathe" | "showcase" | "still";

export const BRAND = {
  yellow: "#fff100",
  red: "#e80018",
  lilac: "#a194af",
  plum: "#560d5f",
  blue: "#1075de",
  ink: "#141414",
} as const;

export function LogoMark({
  className,
  motion = "still",
  title,
}: {
  className?: string;
  motion?: LogoMotion;
  /** Accessible name; leave out when the mark sits next to the written name. */
  title?: string;
}) {
  return (
    <svg
      viewBox="132 66 820 880"
      className={cn("logo-mark overflow-visible", `logo-${motion}`, className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <g stroke={BRAND.ink} strokeWidth={9} strokeLinejoin="round">
        <path
          className="lm-r lm-1"
          d="M484 75 A433 433 0 0 1 484 941 Z"
          fill={BRAND.blue}
          stroke="none"
        />
        <path
          className="lm-l lm-1"
          d="M484 142 A316 328 0 0 0 484 798 Z"
          fill={BRAND.yellow}
          stroke="none"
        />
        <path className="lm-r lm-2" d="M484 102 A328 328 0 0 1 484 758 Z" fill={BRAND.plum} />
        <path className="lm-r lm-3" d="M484 127 A224 224 0 0 1 484 575 Z" fill={BRAND.lilac} />
        <g className="lm-core">
          <path d="M484 159 A221 221 0 0 0 484 601 Z" fill={BRAND.red} />
          <path d="M484 261 A141 141 0 0 1 484 543 Z" fill={BRAND.red} stroke="none" />
          <path d="M484 261 A141 141 0 0 1 484 543" fill="none" />
          <rect x="470" y="266" width="20" height="272" fill={BRAND.red} stroke="none" />
          <circle className="lm-eye" cx="484" cy="402" r="100" fill="#fff" />
        </g>
        <path className="lm-seam" d="M484 102 V261 M484 543 V798" fill="none" />
      </g>
    </svg>
  );
}
