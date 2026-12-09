import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { OrderStatusBadge } from "@/features/orders/components/view";
import { ORDER_STATUS, type OrderStatus } from "@/features/orders/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Orders" };

const FILTERS = ["active", ...(Object.keys(ORDER_STATUS) as OrderStatus[]), "all"] as const;
type Filter = (typeof FILTERS)[number];
const label = (f: Filter) =>
  f === "active" ? "Active" : f === "all" ? "All" : ORDER_STATUS[f as OrderStatus].label;

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageTitle title="Orders" intro="Created when a customer accepts a quotation." />
      <Suspense fallback={<Loading />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const mark = (ok: boolean) => (
  <span className={ok ? "text-ok" : "text-graphite"} aria-label={ok ? "done" : "waiting"}>
    {ok ? "✓" : "✗"}
  </span>
);

async function List({
  searchParams,
}: {
  searchParams: PageProps<"/admin/orders">["searchParams"];
}) {
  await requireStaff();
  const params = await searchParams;
  const status = FILTERS.find((f) => f === params.status) ?? "active";
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "id, order_number, status, total, currency, created_at, estimated_dispatch_date, artwork_approved_at, payment_authorized_at, customer_accounts(display_name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (status === "active") query = query.not("status", "in", "(completed,cancelled)");
  else if (status !== "all") query = query.eq("status", status);
  const { data: rows } = await query;

  return (
    <>
      <nav aria-label="Filter by status" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/admin/orders?status=${f}`}
            aria-current={f === status ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${f === status ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}
          >
            {label(f)}
          </Link>
        ))}
      </nav>
      {rows?.length ? (
        <Table>
          <thead>
            <tr>
              <th>Number</th>
              <th>Customer</th>
              <th>Total</th>
              <th>Artwork</th>
              <th>Payment</th>
              <th>Dispatch by</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link
                    href={`/admin/orders/${r.id}`}
                    className="font-mono text-copper hover:underline"
                  >
                    {r.order_number}
                  </Link>
                </td>
                <td>{r.customer_accounts?.display_name}</td>
                <td className="whitespace-nowrap">{formatAmount(r.total, r.currency)}</td>
                <td>{mark(Boolean(r.artwork_approved_at))}</td>
                <td>{mark(Boolean(r.payment_authorized_at))}</td>
                <td className="whitespace-nowrap">{formatDate(r.estimated_dispatch_date)}</td>
                <td>
                  <OrderStatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <EmptyState>No orders here.</EmptyState>
      )}
    </>
  );
}
