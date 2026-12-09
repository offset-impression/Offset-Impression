import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { OrderStatusBadge } from "@/features/orders/components/view";
import { nextAction } from "@/features/orders/queries";
import { requireAccount } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <>
      <PageTitle title="Orders" intro="Orders placed by accepting a quotation." />
      <Suspense fallback={<Loading />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const viewer = await requireAccount("/account/orders");
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("orders")
    .select(
      "id, order_number, status, total, currency, created_at, artwork_approved_at, payment_authorized_at",
    )
    .eq("account_id", viewer.account.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (!rows?.length)
    return (
      <EmptyState>
        No orders yet. Accept a{" "}
        <Link href="/account/quotes" className="text-copper hover:underline">
          quotation
        </Link>{" "}
        to place one.
      </EmptyState>
    );
  return (
    <Table>
      <thead>
        <tr>
          <th>Number</th>
          <th>Placed</th>
          <th>Total</th>
          <th>Status</th>
          <th>Next</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>
              <Link
                href={`/account/orders/${r.id}`}
                className="font-mono text-copper hover:underline"
              >
                {r.order_number}
              </Link>
            </td>
            <td className="whitespace-nowrap">{formatDate(r.created_at)}</td>
            <td className="whitespace-nowrap">{formatAmount(r.total, r.currency)}</td>
            <td>
              <OrderStatusBadge status={r.status} />
            </td>
            <td className="text-sm">{nextAction(r)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
