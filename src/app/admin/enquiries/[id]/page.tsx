import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { Notice } from "@/components/ui/notice";
import { CloseEnquiryForm, NoteForm } from "@/features/admin/components/notes";
import { NotesList } from "@/features/admin/components/notes-list";
import { markUnderReview } from "@/features/enquiries/actions";
import { Answers, EnquiryStatusBadge, FilesList } from "@/features/enquiries/components/details";
import { isOpen } from "@/features/enquiries/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Enquiry" };

export default function AdminEnquiryPage({ params }: PageProps<"/admin/enquiries/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/enquiries/[id]">["params"] }) {
  await requireStaff();
  const { id } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase
    .from("enquiries")
    .select(
      "*, customer_accounts(id, display_name, account_type, phone, billing_email), products(name, slug), addresses(*), artworks(id, title, artwork_versions(id, version_no, file_name, size_bytes, created_at))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!e) notFound();
  const { data: sender } = e.submitted_by
    ? await supabase
        .from("profiles")
        .select("full_name, email, phone")
        .eq("id", e.submitted_by)
        .maybeSingle()
    : { data: null };
  const account = e.customer_accounts;
  const a = e.addresses;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/enquiries" className="text-graphite hover:text-ink">
          ← Enquiries
        </Link>
      </p>
      <PageTitle
        title={e.title}
        intro={
          <>
            <span className="font-mono">{e.enquiry_number}</span> · received{" "}
            {formatDateTime(e.created_at)}
            {e.enquiry_type === "custom" && " · custom request"}
          </>
        }
        actions={<EnquiryStatusBadge status={e.status} />}
      />
      {e.status === "closed" && e.closed_reason && (
        <Notice tone="info" className="mb-6" title="Closed">
          {e.closed_reason}
        </Notice>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-1 font-semibold">Answers</h2>
            {e.products && <p className="mb-4 text-sm text-graphite">Product: {e.products.name}</p>}
            <Answers
              type={e.enquiry_type}
              snapshot={e.form_snapshot}
              specifications={e.specifications}
            />
            {e.customer_notes && (
              <div className="mt-5 border-t border-rule pt-4">
                <h3 className="text-sm font-medium">Customer notes</h3>
                <p className="mt-1 text-sm whitespace-pre-line text-ink-2">{e.customer_notes}</p>
              </div>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Files</h2>
            <FilesList artworks={e.artworks} />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Internal notes</h2>
            <NotesList entityType="enquiry" entityId={e.id} />
            <div className="mt-5 border-t border-rule pt-5">
              <NoteForm entityType="enquiry" entityId={e.id} path={`/admin/enquiries/${e.id}`} />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Customer</h2>
            {account && (
              <Link
                href={`/admin/customers/${account.id}`}
                className="font-medium text-copper hover:underline"
              >
                {account.display_name}
              </Link>
            )}
            {sender && (
              <p className="mt-2 text-sm">
                Sent by {sender.full_name || sender.email}
                <span className="block text-graphite">
                  {[sender.phone, sender.email].filter(Boolean).join(" · ")}
                </span>
              </p>
            )}
            <dl className="mt-4 space-y-3 border-t border-rule pt-4 text-sm">
              <div>
                <dt className="text-graphite">Needed by</dt>
                <dd>{formatDate(e.required_by)}</dd>
              </div>
              <div>
                <dt className="text-graphite">Deliver to</dt>
                <dd>
                  {a
                    ? [a.recipient_name, a.line1, a.line2, a.city, a.region, a.country]
                        .filter(Boolean)
                        .join(", ")
                    : "To be decided"}
                </dd>
              </div>
            </dl>
          </Card>
          {isOpen(e.status) && (
            <Card>
              <h2 className="mb-4 font-semibold">Next step</h2>
              {e.status === "submitted" && (
                <form action={markUnderReview} className="mb-5">
                  <input type="hidden" name="id" value={e.id} />
                  <button className="rounded-full border border-rule px-4 py-2 text-sm hover:border-ink">
                    Mark as being reviewed
                  </button>
                  <p className="mt-2 text-xs text-graphite">
                    Lets the customer see someone is working on it.
                  </p>
                </form>
              )}
              <p className="mb-5 text-sm text-graphite">
                Quotations are created from here once the quotations module is added (Milestone 5).
              </p>
              <div className="border-t border-rule pt-5">
                <CloseEnquiryForm id={e.id} />
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
