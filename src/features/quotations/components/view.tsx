import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";

import { QUOTE_STATUS, detailsText, effectiveStatus, type QuoteStatus } from "../schemas";

type Q = { status: string; valid_until: string | null };

export function QuoteStatusBadge({ quote, staff }: { quote: Q; staff?: boolean }) {
  const s =
    QUOTE_STATUS[effectiveStatus(quote as { status: QuoteStatus; valid_until: string | null })];
  return <Badge tone={s.tone}>{staff ? s.staff : s.label}</Badge>;
}

export type Line = {
  id: string;
  line_no: number;
  description: string;
  specifications: unknown;
  quantity: number;
  unit: string;
  unit_price: number;
  line_total: number | null;
  requires_artwork: boolean;
};

const qty = (n: number) => n.toLocaleString("en-PK", { maximumFractionDigits: 3 });

/** The priced lines, as the customer sees them. No internal costs here, ever. */
export function QuoteLines({ lines, currency }: { lines: Line[]; currency: string }) {
  if (!lines.length) return <p className="text-sm text-graphite">No items yet.</p>;
  return (
    <ol className="divide-y divide-rule border-y border-rule">
      {[...lines]
        .sort((a, b) => a.line_no - b.line_no)
        .map((l) => (
          <li key={l.id} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto] sm:gap-6">
            <div className="min-w-0">
              <p className="font-medium">
                <span className="mr-2 font-mono text-xs text-graphite">{l.line_no}.</span>
                {l.description}
              </p>
              {detailsText(l.specifications) && (
                <p className="mt-1 text-sm whitespace-pre-line text-graphite">
                  {detailsText(l.specifications)}
                </p>
              )}
            </div>
            <div className="text-sm sm:text-right">
              <p>
                {qty(l.quantity)} {l.unit} × {formatAmount(l.unit_price, currency)}
              </p>
              <p className="font-semibold">{formatAmount(l.line_total ?? 0, currency)}</p>
            </div>
          </li>
        ))}
    </ol>
  );
}

export function QuoteTotals({
  q,
}: {
  q: {
    currency: string;
    subtotal: number;
    discount_amount: number;
    tax_amount: number;
    total: number;
    deposit_required_amount: number;
  };
}) {
  const row = (label: string, value: number, strong = false) => (
    <div className={`flex justify-between gap-6 ${strong ? "text-base font-semibold" : ""}`}>
      <dt className={strong ? "" : "text-graphite"}>{label}</dt>
      <dd>{formatAmount(value, q.currency)}</dd>
    </div>
  );
  return (
    <dl className="ml-auto max-w-xs space-y-2 text-sm">
      {row("Subtotal", q.subtotal)}
      {q.discount_amount > 0 && row("Discount", -q.discount_amount)}
      {q.tax_amount > 0 && row("Tax", q.tax_amount)}
      <div className="border-t border-rule pt-2">{row("Total", q.total, true)}</div>
      {q.deposit_required_amount > 0 && row("Deposit before production", q.deposit_required_amount)}
    </dl>
  );
}

export function QuoteFacts({
  q,
}: {
  q: {
    valid_until: string | null;
    estimated_turnaround_note: string | null;
    issued_at: string | null;
  };
}) {
  return (
    <dl className="space-y-3 text-sm">
      <div>
        <dt className="text-graphite">Valid until</dt>
        <dd>{formatDate(q.valid_until)}</dd>
      </div>
      {q.issued_at && (
        <div>
          <dt className="text-graphite">Sent</dt>
          <dd>{formatDate(q.issued_at)}</dd>
        </div>
      )}
      {q.estimated_turnaround_note && (
        <div>
          <dt className="text-graphite">Estimated turnaround</dt>
          <dd className="whitespace-pre-line">{q.estimated_turnaround_note}</dd>
        </div>
      )}
    </dl>
  );
}
