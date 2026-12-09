import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Notice } from "@/components/ui/notice";
import { cancelEnquiry } from "@/features/enquiries/actions";
import { AddFiles } from "@/features/enquiries/components/add-files";
import { QuoteStatusBadge } from "@/features/quotations/components/view";
import { Answers, EnquiryStatusBadge, FilesList } from "@/features/enquiries/components/details";
import { MAX_ENQUIRY_FILES, isOpen } from "@/features/enquiries/schemas";
import { requireAccount } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Enquiry" };

export default function EnquiryPage(props: PageProps<"/account/enquiries/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Detail {...props} />
    </Suspense>
  );
}

async function Detail({ params, searchParams }: PageProps<"/account/enquiries/[id]">) {
  await requireAccount("/account/enquiries");
  const { id } = await params;
  const { sent, files } = await searchParams;
  const supabase = await createClient();
  // RLS returns nothing for an enquiry of another account, which shows as not found.
  const { data: e } = await supabase
    .from("enquiries")
    .select(
      "id, enquiry_number, title, status, enquiry_type, specifications, form_snapshot, required_by, customer_notes, closed_reason, created_at, addresses(label, recipient_name, line1, city), artworks(id, title, artwork_versions(id, version_no, file_name, size_bytes, created_at))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!e) notFound();
  const { data: quotes } = await supabase
    .from("quotations")
    .select("id, quotation_number, revision, status, valid_until")
    .eq("enquiry_id", e.id)
    .neq("status", "draft")
    .order("created_at", { ascending: false });
  const open = isOpen(e.status);

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/account/enquiries" className="text-graphite hover:text-ink">
          ← Enquiries
        </Link>
      </p>
      <PageTitle
        title={e.title}
        intro={
          <>
            <span className="font-mono">{e.enquiry_number}</span> · sent{" "}
            {formatDateTime(e.created_at)}
          </>
        }
        actions={<EnquiryStatusBadge status={e.status} />}
      />
      {sent === "1" && (
        <Notice tone="ok" className="mb-6" title="Enquiry sent.">
          We will review it and reply with a quotation. You can follow it here.
        </Notice>
      )}
      {files === "partial" && (
        <Notice tone="warn" className="mb-6" title="Some files did not upload.">
          Your enquiry was sent. Please add the missing files below.
        </Notice>
      )}
      {e.status === "closed" && e.closed_reason && (
        <Notice tone="info" className="mb-6" title="We closed this enquiry.">
          {e.closed_reason}
        </Notice>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold">Your answers</h2>
            <Answers
              type={e.enquiry_type}
              snapshot={e.form_snapshot}
              specifications={e.specifications}
            />
            {e.customer_notes && (
              <div className="mt-5 border-t border-rule pt-4">
                <h3 className="text-sm font-medium">Notes</h3>
                <p className="mt-1 text-sm whitespace-pre-line text-ink-2">{e.customer_notes}</p>
              </div>
            )}
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Files</h2>
            <FilesList artworks={e.artworks} />
            {open && (
              <div className="mt-5 border-t border-rule pt-5">
                <h3 className="mb-3 text-sm font-medium">Add files</h3>
                <AddFiles enquiryId={e.id} room={MAX_ENQUIRY_FILES - e.artworks.length} />
              </div>
            )}
          </Card>
        </div>
        <div className="space-y-6">
          {quotes && quotes.length > 0 && (
            <Card>
              <h2 className="mb-3 font-semibold">Quotations</h2>
              <ul className="space-y-2 text-sm">
                {quotes.map((qt) => (
                  <li key={qt.id} className="flex items-center justify-between gap-3">
                    <Link
                      href={`/account/quotes/${qt.id}`}
                      className="font-mono text-copper hover:underline"
                    >
                      {qt.quotation_number}
                      {qt.revision > 1 && ` rev ${qt.revision}`}
                    </Link>
                    <QuoteStatusBadge quote={qt} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <h2 className="mb-4 font-semibold">Delivery and timing</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-graphite">Needed by</dt>
                <dd>{formatDate(e.required_by)}</dd>
              </div>
              <div>
                <dt className="text-graphite">Deliver to</dt>
                <dd>
                  {e.addresses
                    ? [
                        e.addresses.label || e.addresses.recipient_name,
                        e.addresses.line1,
                        e.addresses.city,
                      ]
                        .filter(Boolean)
                        .join(", ")
                    : "To be decided"}
                </dd>
              </div>
            </dl>
          </Card>
          {open && (
            <Card>
              <h2 className="mb-2 font-semibold">Changed your mind?</h2>
              <p className="mb-4 text-sm text-graphite">
                You can cancel until we send a quotation.
              </p>
              <form action={cancelEnquiry}>
                <input type="hidden" name="id" value={e.id} />
                <ConfirmButton
                  confirm="Cancel this enquiry? This cannot be undone."
                  className="rounded-full border border-danger/60 px-4 py-2 text-sm text-danger hover:bg-danger-soft"
                >
                  Cancel enquiry
                </ConfirmButton>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
