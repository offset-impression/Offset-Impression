import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Notice } from "@/components/ui/notice";
import {
  deleteDraft,
  deleteLine,
  reviseQuotation,
  withdrawQuotation,
} from "@/features/quotations/actions";
import {
  AcceptOnBehalfForm,
  CostForm,
  HeaderForm,
  IssueForm,
  LineForm,
} from "@/features/quotations/components/admin-forms";
import {
  QuoteFacts,
  QuoteLines,
  QuoteStatusBadge,
  QuoteTotals,
} from "@/features/quotations/components/view";
import { detailsText, effectiveStatus, margin } from "@/features/quotations/schemas";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { formatAmount } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Quotation" };

export default function AdminQuotePage({ params }: PageProps<"/admin/quotes/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Editor params={params} />
    </Suspense>
  );
}

const plain = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

async function Editor({ params }: { params: PageProps<"/admin/quotes/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("quotations")
    .select(
      "*, customer_accounts(id, display_name), enquiries(id, enquiry_number, title), quotation_items(*, quotation_item_costs(*))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!q) notFound();

  const [{ data: history }, { data: partners }, { data: addresses }, { data: order }] =
    await Promise.all([
      supabase
        .from("quotations")
        .select("id, revision, status, valid_until, total, currency, created_at")
        .eq("quotation_number", q.quotation_number)
        .order("revision", { ascending: false }),
      supabase.from("production_partners").select("id, name").eq("is_active", true).order("name"),
      supabase
        .from("addresses")
        .select("id, label, recipient_name, city, is_default")
        .eq("account_id", q.account_id)
        .order("is_default", { ascending: false }),
      supabase.from("orders").select("id, order_number").eq("quotation_id", q.id).maybeSingle(),
    ]);

  const draft = q.status === "draft";
  const status = effectiveStatus(q);
  const lines = [...q.quotation_items].sort((a, b) => a.line_no - b.line_no);
  const canRevise = ["issued", "declined", "expired"].includes(q.status);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/quotes" className="text-graphite hover:text-ink">
          ← Quotations
        </Link>
      </p>
      <PageTitle
        title={`${q.quotation_number}${q.revision > 1 ? ` rev ${q.revision}` : ""}`}
        intro={
          <>
            For{" "}
            <Link href={`/admin/customers/${q.account_id}`} className="text-copper hover:underline">
              {q.customer_accounts?.display_name}
            </Link>
            {q.enquiries && (
              <>
                {" "}
                · from enquiry{" "}
                <Link
                  href={`/admin/enquiries/${q.enquiries.id}`}
                  className="font-mono text-copper hover:underline"
                >
                  {q.enquiries.enquiry_number}
                </Link>
              </>
            )}{" "}
            · created {formatDateTime(q.created_at)}
          </>
        }
        actions={<QuoteStatusBadge quote={q} staff />}
      />

      {draft && (
        <Notice tone="info" className="mb-6" title="Draft">
          The customer cannot see this yet. Set the prices and validity date, then send it.
        </Notice>
      )}
      {order && (
        <Notice tone="ok" className="mb-6" title="Accepted">
          Order{" "}
          <Link href={`/admin/orders/${order.id}`} className="font-mono underline">
            {order.order_number}
          </Link>{" "}
          was created from this quotation.
          {q.response_note && <span className="block">Note: {q.response_note}</span>}
        </Notice>
      )}
      {q.status === "declined" && (
        <Notice tone="warn" className="mb-6" title="The customer declined">
          {q.response_note || "No reason given."}
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold">Items</h2>
            {draft ? (
              <ol className="space-y-6">
                {lines.map((l) => (
                  <li key={l.id} className="rounded-md border border-rule p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-mono text-xs text-graphite">Line {l.line_no}</p>
                      <form action={deleteLine}>
                        <input type="hidden" name="quotationId" value={q.id} />
                        <input type="hidden" name="lineId" value={l.id} />
                        <ConfirmButton
                          confirm="Remove this line?"
                          className="text-xs text-danger hover:underline"
                        >
                          Remove line {l.line_no}
                        </ConfirmButton>
                      </form>
                    </div>
                    <LineForm
                      quotationId={q.id}
                      lineId={l.id}
                      initial={{
                        description: l.description,
                        details: detailsText(l.specifications),
                        quantity: plain(l.quantity),
                        unit: l.unit,
                        unitPrice: plain(l.unit_price),
                        requiresArtwork: l.requires_artwork,
                      }}
                    />
                  </li>
                ))}
                <li className="rounded-md border border-dashed border-rule p-4">
                  <p className="mb-3 text-sm font-medium">Add a line</p>
                  <LineForm quotationId={q.id} />
                </li>
              </ol>
            ) : (
              <QuoteLines lines={lines} currency={q.currency} />
            )}
            <div className="mt-6">
              <QuoteTotals q={q} />
            </div>
          </Card>

          {lines.length > 0 && (
            <Card className="border-copper/40 bg-copper/5">
              <h2 className="font-semibold">Internal costs (admin only)</h2>
              <p className="mb-4 text-sm text-graphite">
                Never shown to customers or production staff.
              </p>
              <ol className="space-y-6">
                {lines.map((l) => {
                  const c = l.quotation_item_costs;
                  const m = margin(l.quantity, l.unit_price, c?.unit_cost ?? null);
                  return (
                    <li key={l.id} className="border-t border-rule pt-4 first:border-0 first:pt-0">
                      <p className="mb-2 text-sm font-medium">
                        {l.line_no}. {l.description}
                      </p>
                      <CostForm
                        quotationId={q.id}
                        lineId={l.id}
                        editable
                        partners={partners ?? []}
                        initial={{
                          route: c?.production_route ?? "in_house",
                          partnerId: c?.partner_id ?? "",
                          unitCost: plain(c?.unit_cost),
                          notes: c?.notes ?? "",
                        }}
                      />
                      <p className="mt-2 text-sm" data-testid={`margin-${l.line_no}`}>
                        Margin:{" "}
                        {m
                          ? `${formatAmount(Number(m.amount.toFixed(2)), q.currency)}${m.percent === null ? "" : ` (${m.percent.toFixed(1)}%)`}`
                          : "enter a unit cost to see it"}
                      </p>
                    </li>
                  );
                })}
              </ol>
              {!partners?.length && (
                <p className="mt-4 text-xs text-graphite">
                  No production partners yet. They are managed in a later milestone.
                </p>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Details</h2>
            {draft ? (
              <HeaderForm
                id={q.id}
                initial={{
                  currency: q.currency,
                  validUntil: q.valid_until ?? "",
                  discount: plain(q.discount_amount),
                  tax: plain(q.tax_amount),
                  deposit: plain(q.deposit_required_amount),
                  turnaround: q.estimated_turnaround_note ?? "",
                  terms: q.terms ?? "",
                  customerNotes: q.customer_notes ?? "",
                }}
              />
            ) : (
              <>
                <QuoteFacts q={q} />
                {q.customer_notes && (
                  <p className="mt-4 text-sm whitespace-pre-line">{q.customer_notes}</p>
                )}
                {q.terms && (
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer">Terms</summary>
                    <p className="mt-2 whitespace-pre-line text-graphite">{q.terms}</p>
                  </details>
                )}
              </>
            )}
          </Card>

          {(draft || q.status === "issued" || canRevise) && (
            <Card>
              <h2 className="mb-4 font-semibold">Next step</h2>
              <div className="space-y-5">
                {draft && (
                  <>
                    <IssueForm id={q.id} />
                    <form action={deleteDraft} className="border-t border-rule pt-4">
                      <input type="hidden" name="id" value={q.id} />
                      <ConfirmButton
                        confirm="Delete this draft?"
                        className="text-sm text-danger hover:underline"
                      >
                        Delete draft
                      </ConfirmButton>
                    </form>
                  </>
                )}
                {canRevise && (
                  <form action={reviseQuotation}>
                    <input type="hidden" name="id" value={q.id} />
                    <button className="rounded-full border border-rule px-4 py-2 text-sm hover:border-ink">
                      Create a revision
                    </button>
                    <p className="mt-2 text-xs text-graphite">
                      Copies this quotation into a new draft. Sending it replaces this one.
                    </p>
                  </form>
                )}
                {q.status === "issued" && status !== "expired" && (
                  <div className="border-t border-rule pt-4">
                    <h3 className="mb-3 text-sm font-medium">
                      Customer agreed by phone or in person?
                    </h3>
                    <AcceptOnBehalfForm
                      id={q.id}
                      addresses={(addresses ?? []).map((a) => ({
                        id: a.id,
                        label: [a.label || a.recipient_name, a.city].filter(Boolean).join(", "),
                      }))}
                    />
                  </div>
                )}
                {q.status === "issued" && (
                  <form action={withdrawQuotation} className="border-t border-rule pt-4">
                    <input type="hidden" name="id" value={q.id} />
                    <ConfirmButton
                      confirm="Withdraw this quotation? The customer will no longer be able to accept it."
                      className="text-sm text-danger hover:underline"
                    >
                      Withdraw quotation
                    </ConfirmButton>
                  </form>
                )}
              </div>
            </Card>
          )}

          {history && history.length > 1 && (
            <Card>
              <h2 className="mb-3 font-semibold">Revisions</h2>
              <ul className="space-y-2 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3">
                    {h.id === q.id ? (
                      <span className="font-medium">Rev {h.revision} (this one)</span>
                    ) : (
                      <Link href={`/admin/quotes/${h.id}`} className="text-copper hover:underline">
                        Rev {h.revision}
                      </Link>
                    )}
                    <span className="text-graphite">{formatDate(h.created_at)}</span>
                    <QuoteStatusBadge quote={h} staff />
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
