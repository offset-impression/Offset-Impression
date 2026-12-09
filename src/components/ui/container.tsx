import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Centred page width with generous side margins. */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[1320px] px-5 sm:px-8 lg:px-12", className)}
      {...props}
    />
  );
}

/** Small uppercase label above headings ("eyebrow"). */
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "font-mono text-[0.72rem] font-medium tracking-[0.14em] text-graphite uppercase",
        className,
      )}
      {...props}
    />
  );
}
