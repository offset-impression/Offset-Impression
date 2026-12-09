import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, Loading, PageTitle, Table } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import {
  DELIVERY_METHOD,
  type DeliveryMethod,
  SHIPMENT_STATUS,
  type ShipmentStatus,
} from "@/features/dispatch/schemas";
import { addressText } from "@/features/orders/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dispatch" };

export default function DispatchPage() {
  return (
    <>
      <PageTitle
        title="Dispatch"
        intro="Orders that passed quality check, and shipments on their way. Open an order to add or update a shipment."
      />
      <Suspense fallback={<Loading />}>
        <Lists />
      </Suspense>
    </>
  );
}

async function Lists() {
  await requireStaff();
  const supabase = await createClient();
  const [{ data: ready }, { data: moving }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, order_number, estimated_dispatch_date, delivery_address, customer_accounts(display_name)",
      )
      .eq("status", "ready_for_dispatch")
      .order("estimated_dispatch_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("shipments")
      .select(
        "id, status, method, carrier_name, tracking_reference, dispatched_at, created_at, orders(id, order_number, customer_accounts(display_name))",
      )
      .in("status", ["preparing", "dispatched", "in_transit", "failed"])
      .order("created_at"),
  ]);

  return (
    <div className="space-y-8">
      <section aria-labelledby="ready">
        <h2 id="ready" className="mb-3 font-semibold">
          Ready to dispatch
        </h2>
        {ready?.length ? (
          <Table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Deliver to</th>
                <th>Dispatch by</th>
              </tr>
            </thead>
            <tbody>
              {ready.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link
                      href={`/admin/orders/${o.id}#dispatch`}
                      className="font-mono text-copper hover:underline"
                    >
                      {o.order_number}
                    </Link>
                  </td>
                  <td>{o.customer_accounts?.display_name}</td>
                  <td className="max-w-72">{addressText(o.delivery_address)}</td>
                  <td>{o.estimated_dispatch_date ? formatDate(o.estimated_dispatch_date) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <EmptyState>Nothing waiting to be dispatched.</EmptyState>
        )}
      </section>
      <section aria-labelledby="moving">
        <h2 id="moving" className="mb-3 font-semibold">
          Open shipments
        </h2>
        {moving?.length ? (
          <Table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Method</th>
                <th>Tracking</th>
                <th>Since</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {moving.map((s) => {
                const st = SHIPMENT_STATUS[s.status as ShipmentStatus];
                return (
                  <tr key={s.id}>
                    <td>
                      <Link
                        href={`/admin/orders/${s.orders?.id}#dispatch`}
                        className="font-mono text-copper hover:underline"
                      >
                        {s.orders?.order_number}
                      </Link>
                      <span className="block text-xs text-graphite">
                        {s.orders?.customer_accounts?.display_name}
                      </span>
                    </td>
                    <td>
                      {DELIVERY_METHOD[s.method as DeliveryMethod]}
                      {s.carrier_name && ` · ${s.carrier_name}`}
                    </td>
                    <td className="font-mono">{s.tracking_reference ?? "—"}</td>
                    <td>{formatDateTime(s.dispatched_at ?? s.created_at)}</td>
                    <td>
                      <Badge tone={st.tone}>{st.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <EmptyState>No open shipments.</EmptyState>
        )}
      </section>
    </div>
  );
}
