import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Badge } from "@/components/ui/badge";
import { quoteRequestFileUrl, setQuoteRequestStatus } from "@/features/admin/actions";
import { FileLink } from "@/features/admin/components/file-link";
import { QR_TONE } from "@/features/admin/status";
import { LEAD_SOURCE_LABEL } from "@/features/quote-requests/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, formatDateTime, humanize } from "@/lib/format";
import { whatsappLink } from "@/lib/site/whatsapp-link";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Website request" };

export default function QuoteRequestPage({ params }: PageProps<"/admin/quote-requests/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/quote-requests/[id]">["params"] }) {
  await requireStaff();
  const { id } = await params;
  const supabase = await createClient();
  const { data: r } = await supabase.from("quote_requests").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const [{ data: files }, { data: product }, { data: category }] = await Promise.all([
    supabase.storage.from("quote-request-files").list(r.id),
    r.product_id
      ? supabase.from("products").select("name").eq("id", r.product_id).maybeSingle()
      : Promise.resolve({ data: null }),
    r.category_id
      ? supabase.from("service_categories").select("name").eq("id", r.category_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const specs = Object.entries((r.specifications ?? {}) as Record<string, string>);
  const wa = whatsappLink(
    r.phone,
    `Hello ${r.contact_name}, this is Offset Impression about your request ${r.request_number}.`,
  );

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/quote-requests" className="text-graphite hover:text-ink">
          ← Website requests
        </Link>
      </p>
      <PageTitle
        title={<span className="font-mono">{r.request_number}</span>}
        intro={`Received ${formatDateTime(r.created_at)}`}
        actions={<Badge tone={QR_TONE[r.status]}>{humanize(r.status)}</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold">What they need</h2>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
              <dt className="text-graphite">Service</dt>
              <dd>{category?.name ?? "Something else"}</dd>
              {product && (
                <>
                  <dt className="text-graphite">Product</dt>
                  <dd>{product.name}</dd>
                </>
              )}
              <dt className="text-graphite">Quantity</dt>
              <dd className="font-mono">{r.quantity.toLocaleString("en-PK")}</dd>
              {specs.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-graphite">{k}</dt>
                  <dd className="whitespace-pre-line">{v}</dd>
                </div>
              ))}
              <dt className="text-graphite">Needed by</dt>
              <dd>{formatDate(r.required_by)}</dd>
              <dt className="text-graphite">Delivery city</dt>
              <dd>{r.delivery_city ?? "—"}</dd>
            </dl>
            {r.notes && (
              <div className="mt-5 border-t border-rule pt-4">
                <h3 className="text-sm font-medium">Notes</h3>
                <p className="mt-1 text-sm whitespace-pre-line text-ink-2">{r.notes}</p>
              </div>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Files</h2>
            {files?.length ? (
              <ul className="space-y-2 text-sm">
                {files.map((f) => {
                  const path = `${r.id}/${f.name}`;
                  return (
                    <li key={f.name}>
                      <FileLink
                        label={f.name.replace(/^[0-9a-f]{8}-/, "")}
                        getUrl={quoteRequestFileUrl.bind(null, path)}
                      />
                      <span className="ml-2 text-xs text-muted">
                        {Math.max(1, Math.round(Number(f.metadata?.size ?? 0) / 1024))} KB
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-graphite">No files attached.</p>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Contact</h2>
            <p className="font-medium">{r.contact_name}</p>
            {r.company_name && <p className="text-sm text-graphite">{r.company_name}</p>}
            <p className="mt-3 text-sm">
              <a href={`tel:${r.phone.replace(/\s/g, "")}`} className="text-copper hover:underline">
                {r.phone}
              </a>
              {wa && (
                <>
                  {" · "}
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-copper hover:underline"
                  >
                    WhatsApp
                  </a>
                </>
              )}
            </p>
            {r.email && (
              <p className="text-sm">
                <a href={`mailto:${r.email}`} className="text-copper hover:underline">
                  {r.email}
                </a>
              </p>
            )}
            <p className="mt-2 text-sm text-graphite">
              {[r.city, r.country_code].filter(Boolean).join(", ")}
            </p>
            {r.lead_source && (
              <p className="mt-2 text-sm">
                <span className="text-graphite">Heard about us: </span>
                {LEAD_SOURCE_LABEL[r.lead_source] ?? r.lead_source}
              </p>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Follow-up</h2>
            <div className="flex flex-wrap gap-2">
              {(["contacted", "converted", "closed", "spam", "new"] as const)
                .filter((s) => s !== r.status)
                .map((s) => (
                  <form key={s} action={setQuoteRequestStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className="rounded-full border border-rule px-3 py-1.5 text-sm hover:border-ink">
                      Mark {humanize(s).toLowerCase()}
                    </button>
                  </form>
                ))}
            </div>
            <p className="mt-4 text-xs text-graphite">
              &ldquo;Converted&rdquo; means the customer has an account and an enquiry or quotation.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
