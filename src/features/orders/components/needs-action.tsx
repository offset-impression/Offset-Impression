import Link from "next/link";

import { Card } from "@/components/app/shell";
import { effectiveStatus } from "@/features/quotations/schemas";
import { canApprove, type ViewerAccount } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

import {
  NEXT_STEP_COLUMNS,
  STEP_LABEL,
  needsProofDecision,
  orderStep,
  paymentDue,
} from "../next-step";
import type { OrderStatus } from "../schemas";
import { OrderStatusBadge } from "./view";

const ACTIVE: OrderStatus[] = [
  "confirmed",
  "on_hold",
  "in_production",
  "quality_check",
  "ready_for_dispatch",
  "dispatched",
];

/** Top of the account page: what waits for this customer, then the orders under way. */
export async function NeedsAction({ account }: { account: ViewerAccount }) {
  const supabase = await createClient();
  const [quotes, orders] = await Promise.all([
    supabase
      .from("quotations")
      .select("id, quotation_number, revision, status, valid_until, total, currency")
      .eq("account_id", account.id)
      .eq("status", "issued")
      .order("issued_at"),
    supabase
      .from("orders")
      .select(`order_number, currency, ${NEXT_STEP_COLUMNS}`)
      .eq("account_id", account.id)
      .in("status", ACTIVE)
      .order("created_at"),
  ]);
  if (quotes.error || orders.error) {
    console.error("Account overview query failed", quotes.error ?? orders.error);
    return (
      <Card className="mb-10">
        <p className="text-sm text-graphite">
          We could not load your quotations and orders just now. Please open them from the menu.
        </p>
      </Card>
    );
  }

  const approver = canApprove(account);
  const actions: { key: string; href: string; title: string; detail: string }[] = [];
  if (approver) {
    for (const q of quotes.data) {
      if (effectiveStatus(q) !== "issued") continue;
      actions.push({
        key: `quote-${q.id}`,
        href: `/account/quotes/${q.id}`,
        title: `Review quotation ${q.quotation_number}${q.revision > 1 ? ` rev ${q.revision}` : ""}`,
        detail:
          formatAmount(q.total, q.currency) +
          (q.valid_until ? ` · valid until ${formatDate(q.valid_until)}` : ""),
      });
    }
  }
  for (const o of orders.data) {
    const href = `/account/orders/${o.id}`;
    if (approver && needsProofDecision(o))
      actions.push({
        key: `proof-${o.id}`,
        href,
        title: `Approve the proof for ${o.order_number}`,
        detail: "Production starts after you approve it.",
      });
    const due = paymentDue(o);
    if (due > 0)
      actions.push({
        key: `pay-${o.id}`,
        href,
        title: `Pay for ${o.order_number}`,
        detail: `${formatAmount(due, o.currency)} needed before production`,
      });
  }
  if (!actions.length && !orders.data.length) return null;

  return (
    <div className="mb-10 grid gap-5 lg:grid-cols-2">
      {actions.length > 0 && (
        <Card>
          <section aria-labelledby="needs-action">
            <h2 id="needs-action" className="font-semibold">
              Needs your action
            </h2>
            <ul className="mt-3 divide-y divide-rule text-sm">
              {actions.map((a) => (
                <li key={a.key} className="py-3">
                  <Link href={a.href} className="font-medium text-copper hover:underline">
                    {a.title} →
                  </Link>
                  <p className="mt-0.5 text-graphite">{a.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </Card>
      )}
      {orders.data.length > 0 && (
        <Card>
          <section aria-labelledby="active-orders">
            <h2 id="active-orders" className="font-semibold">
              Orders under way
            </h2>
            <ul className="mt-3 divide-y divide-rule text-sm">
              {orders.data.map((o) => {
                const step = orderStep(o);
                return (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <Link
                        href={`/account/orders/${o.id}`}
                        className="font-mono text-copper hover:underline"
                      >
                        {o.order_number}
                      </Link>
                      {step !== "none" && (
                        <p className="mt-0.5 text-graphite">{STEP_LABEL[step]}</p>
                      )}
                    </div>
                    <OrderStatusBadge status={o.status} />
                  </li>
                );
              })}
            </ul>
          </section>
        </Card>
      )}
    </div>
  );
}
