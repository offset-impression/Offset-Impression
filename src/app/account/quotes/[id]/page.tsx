import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Notice } from "@/components/ui/notice";
import { AcceptForm, DeclineForm } from "@/features/quotations/components/customer-forms";
import {
  QuoteFacts,
  QuoteLines,
  QuoteStatusBadge,
  QuoteTotals,
} from "@/features/quotations/components/view";
import { effectiveStatus } from "@/features/quotations/schemas";
import { canApprove, requireAccount } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quotation" };

/** Customer-safe columns only. Internal costs live in another table customers cannot read. */
const COLUMNS =
  "id, quotation_number, revision, status, currency, valid_until, subtotal, discount_amount, tax_amount, total, deposit_required_amount, estimated_turnaround_note, terms, customer_notes, issued_at, responded_at, response_note, enquiry_id, enquiries(id, enquiry_number, title), quotation_items(id, line_no, description, specifications, quantity, unit, unit_price, line_total, requires_artwork)";

export default function CustomerQuotePage({
  params,
  searchParams,
}: PageProps<"/account/quotes/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Detail({
  params,
  searchParams,
}: {
  params: PageProps<"/account/quotes/[id]">["params"];
  searchParams: PageProps<"/account/quotes/[id]">["searchParams"];
}) {
  const viewer = await requireAccount("/account/quotes");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("quotations")
    .select(COLUMNS)
    .eq("id", id)
    .eq("account_id", viewer.account.id)
    .neq("status", "draft")
    .maybeSingle();
  if (!q) notFound();

  const [{ data: history }, { data: addresses }, { data: order }] = await Promise.all([
    supabase
      .from("quotations")
      .select("id, revision, status, valid_until, issued_at")
      .eq("quotation_number", q.quotation_number)
      .neq("status", "draft")
      .order("revision", { ascending: false }),
    supabase
      .from("addresses")
      .select("id, label, recipient_name, city, is_default")
      .eq("account_id", viewer.account.id)
      .order("is_default", { ascending: false }),
    supabase.from("orders").select("id, order_number").eq("quotation_id", q.id).maybeSingle(),
  ]);

  const status = effectiveStatus(q);
  const approver = canApprove(viewer.account);
  const newer = history?.find((h) => h.revision > q.revision);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/account/quotes" className="text-graphite hover:text-ink">
          ← Quotations
        </Link>
      </p>
      <PageTitle
        title={`Quotation ${q.quotation_number}${q.revision > 1 ? ` rev ${q.revision}` : ""}`}
        intro={
          q.enquiries ? (
            <>
              For your enquiry{" "}
              <Link
                href={`/account/enquiries/${q.enquiries.id}`}
                className="text-copper hover:underline"
              >
                {q.enquiries.title}
              </Link>
            </>
          ) : undefined
        }
        actions={<QuoteStatusBadge quote={q} />}
      />

      {sp.accepted === "1" && order && (
        <Notice tone="ok" className="mb-6" title="Thank you, your order is confirmed.">
          Order number{" "}
          <Link href={`/account/orders/${order.id}`} className="font-mono underline">
            {order.order_number}
          </Link>
          . Next we prepare a proof of your artwork for you to approve.
        </Notice>
      )}
      {sp.accepted !== "1" && q.status === "accepted" && (
        <Notice tone="ok" className="mb-6" title="Accepted">
          {order ? (
            <>
              Order number{" "}
              <Link href={`/account/orders/${order.id}`} className="font-mono underline">
                {order.order_number}
              </Link>
              .
            </>
          ) : (
            "This quotation was accepted."
          )}
        </Notice>
      )}
      {q.status === "superseded" && newer && (
        <Notice tone="info" className="mb-6" title="There is a newer version.">
          <Link href={`/account/quotes/${newer.id}`} className="underline">
            See revision {newer.revision}
          </Link>
        </Notice>
      )}
      {status === "expired" && (
        <Notice tone="warn" className="mb-6" title="This quotation has expired.">
          It was valid until {formatDate(q.valid_until)}. Contact us and we will send an updated
          quotation.
        </Notice>
      )}
      {q.status === "declined" && (
        <Notice tone="info" className="mb-6" title="You declined this quotation.">
          {q.response_note ? `Your reason: ${q.response_note}` : "Thank you for letting us know."}
        </Notice>
      )}
      {q.status === "withdrawn" && (
        <Notice tone="info" className="mb-6" title="We withdrew this quotation.">
          Please contact us if you still need this work.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold">Items and prices</h2>
            <QuoteLines lines={q.quotation_items} currency={q.currency} />
            <div className="mt-6">
              <QuoteTotals q={q} />
            </div>
          </Card>
          {(q.customer_notes || q.terms) && (
            <Card>
              {q.customer_notes && (
                <>
                  <h2 className="mb-2 font-semibold">Note from us</h2>
                  <p className="mb-5 text-sm whitespace-pre-line">{q.customer_notes}</p>
                </>
              )}
              {q.terms && (
                <>
                  <h2 className="mb-2 font-semibold">Terms</h2>
                  <p className="text-sm whitespace-pre-line text-graphite">{q.terms}</p>
                </>
              )}
            </Card>
          )}
        </div>
        <div className="space-y-6">
          <Card>
            <QuoteFacts q={q} />
          </Card>
          {status === "issued" &&
            (approver ? (
              <>
                <Card>
                  <h2 className="mb-4 font-semibold">Accept</h2>
                  <AcceptForm
                    id={q.id}
                    total={formatAmount(q.total, q.currency)}
                    defaultAddressId={addresses?.[0]?.id ?? ""}
                    addresses={(addresses ?? []).map((a) => ({
                      id: a.id,
                      label: [a.label || a.recipient_name, a.city].filter(Boolean).join(", "),
                    }))}
                  />
                </Card>
                <Card>
                  <h2 className="mb-4 font-semibold">Not right for you?</h2>
                  <DeclineForm id={q.id} />
                </Card>
              </>
            ) : (
              <Card>
                <p className="text-sm text-graphite">
                  Only the account owner or an approver can accept or decline quotations. Please ask
                  them to review it.
                </p>
              </Card>
            ))}
          {history && history.length > 1 && (
            <Card>
              <h2 className="mb-3 font-semibold">Versions</h2>
              <ul className="space-y-2 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3">
                    {h.id === q.id ? (
                      <span className="font-medium">Revision {h.revision} (this one)</span>
                    ) : (
                      <Link
                        href={`/account/quotes/${h.id}`}
                        className="text-copper hover:underline"
                      >
                        Revision {h.revision}
                      </Link>
                    )}
                    <QuoteStatusBadge quote={h} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
