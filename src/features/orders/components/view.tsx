import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";

import { ORDER_STATUS, TRACK, type OrderStatus } from "../schemas";

export function OrderStatusBadge({ status }: { status: string }) {
  const s = ORDER_STATUS[status as OrderStatus] ?? { label: status, tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

/** Where the order is on the normal path. On hold shows the step it paused at. */
export function Tracker({
  status,
  beforeHold,
}: {
  status: OrderStatus;
  beforeHold: OrderStatus | null;
}) {
  if (status === "cancelled") return null;
  const at = TRACK.indexOf(status === "on_hold" ? (beforeHold ?? "confirmed") : status);
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Order progress">
      {TRACK.map((s, i) => (
        <li key={s} className="min-w-0">
          <div className={`h-1.5 rounded-full ${i <= at ? "bg-copper" : "bg-rule"}`} />
          <p
            className={`mt-1.5 hidden text-xs sm:block ${i === at ? "font-medium text-ink" : "text-graphite"}`}
            aria-current={i === at ? "step" : undefined}
          >
            {ORDER_STATUS[s].label}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function Timeline({
  events,
}: {
  events: { id: number; event_type: string; message: string | null; created_at: string }[];
}) {
  if (!events.length) return <p className="text-sm text-graphite">Nothing yet.</p>;
  return (
    <ol className="space-y-4 border-l border-rule pl-4">
      {[...events]
        .sort((a, b) => b.id - a.id)
        .map((e) => (
          <li key={e.id} className="relative text-sm">
            <span className="absolute top-1.5 -left-[1.3rem] size-2 rounded-full bg-copper" />
            <p className="whitespace-pre-line">{e.message}</p>
            <p className="mt-0.5 text-xs text-graphite">{formatDateTime(e.created_at)}</p>
          </li>
        ))}
    </ol>
  );
}

/** The two things that must be true before production starts. */
export function Gates({
  artworkApprovedAt,
  paymentAuthorizedAt,
  needsArtwork,
}: {
  artworkApprovedAt: string | null;
  paymentAuthorizedAt: string | null;
  needsArtwork: boolean;
}) {
  const row = (ok: boolean, label: string, waiting: string) => (
    <li className="flex items-start gap-2">
      <span
        aria-hidden
        className={`mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full text-xs ${ok ? "bg-ok-soft text-ok" : "bg-paper-2 text-graphite"}`}
      >
        {ok ? "✓" : "…"}
      </span>
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-graphite">{ok ? "Done" : waiting}</span>
      </span>
    </li>
  );
  return (
    <ul className="space-y-3 text-sm">
      {row(
        Boolean(artworkApprovedAt),
        "Artwork approved",
        needsArtwork ? "Waiting for proof approval" : "Not needed",
      )}
      {row(Boolean(paymentAuthorizedAt), "Payment confirmed", "Waiting for payment")}
    </ul>
  );
}
