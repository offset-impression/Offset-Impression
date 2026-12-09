import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { METHOD_LABEL, PAYMENT_STATUS } from "@/features/payments/schemas";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Payments" };

const FILTERS = ["pending_verification", "verified", "rejected", "refunded", "all"] as const;

export default function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <>
      <PageTitle
        title="Payments"
        intro="Check each reported payment against the bank account before verifying it. A receipt alone is not proof of payment."
      />
      <Suspense fallback={<Loading />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/payments">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = FILTERS.find((f) => f === params.status) ?? "pending_verification";
  const supabase = await createClient();
  let query = supabase
    .from("payments")
    .select(
      "id, amount, currency, method, reference, status, created_at, orders(id, order_number), customer_accounts(display_name)",
    )
    .order("created_at", { ascending: status === "pending_verification" })
    .limit(200);
  if (status !== "all") query = query.eq("status", status);
  const { data: rows } = await query;
  return (
    <>
      <nav aria-label="Filter by status" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/payments?status=${f}`}
            aria-current={f === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${f === status ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}
          >
            {f === "all" ? "All" : PAYMENT_STATUS[f].staff}
          </Link>
        ))}
      </nav>
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Amount</th>
              <th>How</th>
              <th>Reported</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.orders && (
                    <Link
                      href={`/admin/orders/${r.orders.id}`}
                      className="font-mono text-copper hover:underline"
                    >
                      {r.orders.order_number}
                    </Link>
                  )}
                </td>
                <td>{r.customer_accounts?.display_name}</td>
                <td className="whitespace-nowrap">{formatAmount(r.amount, r.currency)}</td>
                <td>
                  {METHOD_LABEL[r.method]}
                  {r.reference && (
                    <span className="block text-xs text-graphite">{r.reference}</span>
                  )}
                </td>
                <td className="whitespace-nowrap">{formatDate(r.created_at)}</td>
                <td>
                  <Badge tone={PAYMENT_STATUS[r.status].tone}>
                    {PAYMENT_STATUS[r.status].staff}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState>Nothing here.</EmptyState>
      )}
    </>
  );
}
