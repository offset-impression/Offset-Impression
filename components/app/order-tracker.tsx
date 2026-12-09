import { TRACKER_STEPS, type TrackerStepKey } from "@/lib/status";
import { cn } from "@/lib/utils";

type StepInfo = { date?: string; message?: string };

/** Vertical progress line for customers. Shows only customer-facing information. */
export function OrderTracker({
  current,
  details = {},
}: {
  current: TrackerStepKey;
  details?: Partial<Record<TrackerStepKey, StepInfo>>;
}) {
  const currentIndex = TRACKER_STEPS.findIndex((s) => s.key === current);
  return (
    <ol className="relative space-y-0">
      {TRACKER_STEPS.map((step, i) => {
        const state = i < currentIndex ? "done" : i === currentIndex ? "current" : "upcoming";
        const info = details[step.key];
        return (
          <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0" aria-current={state === "current" ? "step" : undefined}>
            {i < TRACKER_STEPS.length - 1 && (
              <span aria-hidden className={cn("absolute top-5 left-[9px] h-full w-px", i < currentIndex ? "bg-ink" : "bg-rule")} />
            )}
            <span
              aria-hidden
              className={cn(
                "relative mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border",
                state === "done" && "border-ink bg-ink",
                state === "current" && "border-copper bg-copper ring-4 ring-copper/15",
                state === "upcoming" && "border-rule bg-card",
              )}
            >
              {state === "done" && (
                <svg viewBox="0 0 12 12" className="size-2.5 text-paper" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m2.5 6.2 2.2 2.2 4.8-4.8" />
                </svg>
              )}
            </span>
            <div className="min-w-0">
              <p className={cn("text-[0.95rem]", state === "upcoming" ? "text-muted" : "font-medium text-ink")}>
                {step.label}
                <span className="sr-only">{state === "done" ? " (done)" : state === "current" ? " (current step)" : ""}</span>
              </p>
              {info?.date && <p className="font-mono text-xs text-graphite">{info.date}</p>}
              {info?.message && <p className="mt-1 text-sm text-graphite">{info.message}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
