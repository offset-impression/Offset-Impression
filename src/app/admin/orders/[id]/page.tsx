import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { NoteForm } from "@/features/admin/components/notes";
import { NotesList } from "@/features/admin/components/notes-list";
import { StaffShipments, SHIPMENT_COLUMNS } from "@/features/dispatch/components/shipments";
import { OrderProduction } from "@/features/production/components/order-production";
import { StaffPayments } from "@/features/payments/components/panels";
import { ArtworkPanel } from "@/features/orders/components/artwork-panel";
import { DispatchDateForm, StatusForm, UpdateForm } from "@/features/orders/components/forms";
import { Gates, OrderStatusBadge, Timeline, Tracker } from "@/features/orders/components/view";
import { ORDER_COLUMNS, addressText } from "@/features/orders/queries";
import { nextStatuses, type OrderStatus } from "@/features/orders/schemas";
import { QuoteLines, QuoteTotals } from "@/features/quotations/components/view";
import { requireStaff } from "@/lib/auth/session";
import { formatDateTime, humanize } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Order" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const viewer = await requireStaff();
  const isAdmin = viewer.staffRole === "admin";
  const { id } = await params;
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("orders")
    .select(
      `${ORDER_COLUMNS}, shipments(${SHIPMENT_COLUMNS}), customer_accounts(id, display_name, phone, billing_email, credit_terms_approved)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!o) notFound();
  const status = o.status as OrderStatus;
  const moves = nextStatuses(status, o.status_before_hold as OrderStatus | null).filter(
    (m) => m !== "cancelled" || isAdmin,
  );

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/orders" className="text-graphite hover:text-ink">
          ← Orders
        </Link>
      </p>
      <PageTitle
        title={o.order_number}
        intro={
          <>
            For{" "}
            <Link href={`/admin/customers/${o.account_id}`} className="text-copper hover:underline">
              {o.customer_accounts?.display_name}
            </Link>{" "}
            · placed {formatDateTime(o.created_at)}
            {o.quotations && (
              <>
                {" "}
                · quotation{" "}
                {isAdmin ? (
                  <Link
                    href={`/admin/quotes/${o.quotations.id}`}
                    className="font-mono text-copper hover:underline"
                  >
                    {o.quotations.quotation_number}
                  </Link>
                ) : (
                  <span className="font-mono">{o.quotations.quotation_number}</span>
                )}
              </>
            )}
          </>
        }
        actions={<OrderStatusBadge status={o.status} />}
      />
      <Card className="mb-6">
        <Tracker status={status} beforeHold={o.status_before_hold as OrderStatus | null} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-5 font-semibold">Artwork and proofs</h2>
            <ArtworkPanel
              orderId={o.id}
              orderStatus={o.status}
              items={o.order_items}
              mode="staff"
              canDecide={isAdmin}
            />
          </Card>
          {["ready_for_dispatch", "dispatched", "delivered", "completed"].includes(o.status) && (
            <section id="dispatch" className="scroll-mt-6">
              <Card>
                <h2 className="mb-4 font-semibold">Dispatch</h2>
                <StaffShipments
                  orderId={o.id}
                  orderStatus={o.status}
                  shipments={[...o.shipments].sort((a, b) =>
                    a.created_at.localeCompare(b.created_at),
                  )}
                />
              </Card>
            </section>
          )}
          <section id="production" className="scroll-mt-6">
            <Card>
              <h2 className="mb-4 font-semibold">Production</h2>
              <OrderProduction
                supabase={supabase}
                orderId={o.id}
                orderStatus={o.status}
                items={o.order_items}
              />
            </Card>
          </section>
          <Card>
            <h2 className="mb-4 font-semibold">Payments</h2>
            <StaffPayments
              order={o}
              isAdmin={isAdmin}
              creditTerms={Boolean(o.customer_accounts?.credit_terms_approved)}
            />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Items</h2>
            <QuoteLines lines={o.order_items} currency={o.currency} />
            <div className="mt-6">
              <QuoteTotals q={o} />
            </div>
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Internal notes</h2>
            <NotesList entityType="order" entityId={o.id} />
            <div className="mt-5 border-t border-rule pt-5">
              <NoteForm entityType="order" entityId={o.id} path={`/admin/orders/${o.id}`} />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Production gates</h2>
            <Gates
              artworkApprovedAt={o.artwork_approved_at}
              paymentAuthorizedAt={o.payment_authorized_at}
              needsArtwork={o.order_items.some((i) => i.requires_artwork)}
            />
            {o.payment_authorization_basis && (
              <p className="mt-3 text-xs text-graphite">
                Payment basis: {humanize(o.payment_authorization_basis)}
              </p>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Status</h2>
            <StatusForm
              key={o.status}
              orderId={o.id}
              moves={moves}
              resumeTo={status === "on_hold" ? (o.status_before_hold as OrderStatus | null) : null}
            />
          </Card>
          <Card>
            <dl className="mb-5 space-y-3 text-sm">
              <div>
                <dt className="text-graphite">Deliver to</dt>
                <dd>{addressText(o.delivery_address)}</dd>
              </div>
              {o.customer_po_reference && (
                <div>
                  <dt className="text-graphite">Customer PO</dt>
                  <dd>{o.customer_po_reference}</dd>
                </div>
              )}
              <div>
                <dt className="text-graphite">Customer contact</dt>
                <dd>
                  {[o.customer_accounts?.phone, o.customer_accounts?.billing_email]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </dd>
              </div>
            </dl>
            <DispatchDateForm orderId={o.id} initial={o.estimated_dispatch_date ?? ""} />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Customer timeline</h2>
            <Timeline events={o.order_events} />
            <div className="mt-5 border-t border-rule pt-5">
              <UpdateForm orderId={o.id} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
