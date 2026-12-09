import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Notice } from "@/components/ui/notice";
import { ReorderForm } from "@/features/dispatch/components/forms";
import { CustomerShipments, SHIPMENT_COLUMNS } from "@/features/dispatch/components/shipments";
import { CustomerPayments } from "@/features/payments/components/panels";
import { ArtworkPanel } from "@/features/orders/components/artwork-panel";
import { Gates, OrderStatusBadge, Timeline, Tracker } from "@/features/orders/components/view";
import { ORDER_COLUMNS, addressText } from "@/features/orders/queries";
import type { OrderStatus } from "@/features/orders/schemas";
import { QuoteLines, QuoteTotals } from "@/features/quotations/components/view";
import { canApprove, requireAccount } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Order" };

export default function CustomerOrderPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/account/orders/[id]">["params"] }) {
  const viewer = await requireAccount("/account/orders");
  const { id } = await params;
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("orders")
    .select(`${ORDER_COLUMNS}, shipments(${SHIPMENT_COLUMNS})`)
    .eq("id", id)
    .eq("account_id", viewer.account.id)
    .maybeSingle();
  if (!o) notFound();
  const status = o.status as OrderStatus;
  const lastHold = [...o.order_events]
    .filter((e) => e.event_type === "status_changed")
    .sort((a, b) => b.id - a.id)[0];

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/account/orders" className="text-graphite hover:text-ink">
          ← Orders
        </Link>
      </p>
      <PageTitle
        title={`Order ${o.order_number}`}
        intro={
          <>
            Placed {formatDateTime(o.created_at)}
            {o.quotations && (
              <>
                {" "}
                · from quotation{" "}
                <Link
                  href={`/account/quotes/${o.quotations.id}`}
                  className="text-copper hover:underline"
                >
                  {o.quotations.quotation_number}
                  {o.quotations.revision > 1 && ` rev ${o.quotations.revision}`}
                </Link>
              </>
            )}
          </>
        }
        actions={<OrderStatusBadge status={o.status} />}
      />
      {status === "on_hold" && (
        <Notice tone="warn" className="mb-6" title="This order is on hold.">
          {lastHold?.message ?? "We will contact you."}
        </Notice>
      )}
      {status === "cancelled" && (
        <Notice tone="info" className="mb-6" title="This order was cancelled.">
          {lastHold?.message ?? "Please contact us if you have questions."}
        </Notice>
      )}
      <Card className="mb-6">
        <Tracker status={status} beforeHold={o.status_before_hold as OrderStatus | null} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {(status === "delivered" || status === "completed") && (
            <Card>
              <h2 className="mb-1 font-semibold">Need this again?</h2>
              <p className="mb-4 text-sm text-graphite">
                Send us a reorder request with the same items and we will send a new quotation.
              </p>
              <ReorderForm orderId={o.id} />
            </Card>
          )}
          {o.shipments.length > 0 && (
            <Card>
              <h2 className="mb-4 font-semibold">Delivery</h2>
              <CustomerShipments
                shipments={[...o.shipments].sort((a, b) =>
                  a.created_at.localeCompare(b.created_at),
                )}
              />
            </Card>
          )}
          <Card>
            <h2 className="mb-1 font-semibold">Artwork and proofs</h2>
            <p className="mb-5 text-sm text-graphite">
              We prepare a proof for each printed item. Production starts after you approve every
              proof and payment is confirmed.
            </p>
            <ArtworkPanel
              orderId={o.id}
              orderStatus={o.status}
              items={o.order_items}
              mode="customer"
              canDecide={canApprove(viewer.account)}
            />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Payment</h2>
            <CustomerPayments order={o} />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Items</h2>
            <QuoteLines lines={o.order_items} currency={o.currency} />
            <div className="mt-6">
              <QuoteTotals q={o} />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Before production</h2>
            <Gates
              artworkApprovedAt={o.artwork_approved_at}
              paymentAuthorizedAt={o.payment_authorized_at}
              needsArtwork={o.order_items.some((i) => i.requires_artwork)}
            />
          </Card>
          <Card>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-graphite">Deliver to</dt>
                <dd>{addressText(o.delivery_address)}</dd>
              </div>
              {o.customer_po_reference && (
                <div>
                  <dt className="text-graphite">Your PO reference</dt>
                  <dd>{o.customer_po_reference}</dd>
                </div>
              )}
              <div>
                <dt className="text-graphite">Estimated dispatch</dt>
                <dd>
                  {o.estimated_dispatch_date
                    ? formatDate(o.estimated_dispatch_date)
                    : "We will confirm this"}
                </dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Updates</h2>
            <Timeline events={o.order_events} />
          </Card>
        </div>
      </div>
    </>
  );
}
