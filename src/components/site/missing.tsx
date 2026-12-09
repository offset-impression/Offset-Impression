import { cn } from "@/lib/utils";

/**
 * Visible marker for information the owner has not provided yet.
 * Search the code for <Missing to find every gap.
 */
export function Missing({
  what,
  className,
  tone = "light",
}: {
  what: string;
  className?: string;
  tone?: "light" | "dark";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border border-dashed px-1.5 py-0.5 font-mono text-[0.72em] leading-tight tracking-wide",
        tone === "light" ? "border-graphite/40 text-graphite" : "border-paper/40 text-paper/70",
        className,
      )}
    >
      To be added: {what}
    </span>
  );
}
