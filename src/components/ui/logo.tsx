import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Temporary typographic wordmark. Replace with the official logo file once
 * provided (see docs/BUSINESS-INFO-NEEDED.md).
 */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-baseline gap-1.5 text-ink", className)}
      aria-label="Offset Impression home"
    >
      <span className="font-display text-[1.15rem] font-semibold tracking-[-0.03em]">Offset</span>
      <span className="font-serif text-[1.3rem] leading-none text-copper italic">Impression</span>
    </Link>
  );
}
