import { cn } from "@/lib/utils";

/**
 * Clearly labelled stand-in for a real photograph. We never use generated or
 * stock images of the factory, machinery or production.
 */
export function PhotoPlaceholder({
  label,
  ratio = "4/3",
  tone = "light",
  className,
}: {
  label: string;
  ratio?: "1/1" | "4/3" | "3/4" | "16/9" | "3/2";
  tone?: "light" | "dark";
  className?: string;
}) {
  const aspect = {
    "1/1": "aspect-square",
    "4/3": "aspect-[4/3]",
    "3/4": "aspect-[3/4]",
    "16/9": "aspect-video",
    "3/2": "aspect-[3/2]",
  }[ratio];
  return (
    <div
      role="img"
      aria-label={`Photo placeholder: ${label}`}
      className={cn(
        "relative flex items-end overflow-hidden rounded-sm",
        aspect,
        tone === "light" ? "bg-paper-2 text-graphite" : "bg-ink-2 text-paper/70",
        className,
      )}
    >
      <svg
        aria-hidden
        className="absolute inset-0 size-full opacity-[0.18]"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="0" x2="100%" y2="100%" stroke="currentColor" strokeWidth="1" />
        <line x1="100%" y1="0" x2="0" y2="100%" stroke="currentColor" strokeWidth="1" />
      </svg>
      <div className="relative m-3 font-mono text-[0.68rem] leading-snug tracking-wide uppercase">
        <span className="block opacity-70">Photo placeholder</span>
        <span className="block">{label}</span>
      </div>
    </div>
  );
}
