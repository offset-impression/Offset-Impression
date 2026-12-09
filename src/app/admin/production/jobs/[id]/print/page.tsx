import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Loading } from "@/components/app/shell";
import { PrintButton } from "@/features/production/components/print-button";
import { JOB_COLUMNS, personName } from "@/features/production/queries";
import { JOB_STATUS, type JobStatus } from "@/features/production/schemas";
import { addressText } from "@/features/orders/queries";
import { detailsText } from "@/features/quotations/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Print job card" };

export default function PrintJobPage({ params }: PageProps<"/admin/production/jobs/[id]/print">) {
  return (
    <Suspense fallback={<Loading />}>
      <Sheet params={params} />
    </Suspense>
  );
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="border-b border-rule py-2">
    <dt className="text-xs text-graphite uppercase">{label}</dt>
    <dd className="mt-0.5 whitespace-pre-line">{children}</dd>
  </div>
);

async function Sheet({
  params,
}: {
  params: PageProps<"/admin/production/jobs/[id]/print">["params"];
}) {
  await requireStaff();
  const { id } = await params;
  const supabase = await createClient();
  const { data: j } = await supabase
    .from("production_jobs")
    .select(JOB_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (!j) notFound();
  const assignee = await personName(supabase, j.assigned_to);
  const item = j.order_items;

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3 print:hidden">
        <Link
          href={`/admin/production/jobs/${j.id}`}
          className="text-sm text-graphite hover:text-ink"
        >
          ← Back to job
        </Link>
        <PrintButton />
      </div>
      <article
        aria-label="Job card"
        className="mx-auto max-w-[190mm] bg-card p-8 text-sm text-ink print:max-w-none print:p-0"
      >
        <header className="mb-6 flex items-start justify-between border-b-2 border-ink pb-4">
          <div>
            <p className="font-mono text-xs tracking-widest uppercase">
              Offset Impression · Job card
            </p>
            <h1 className="mt-1 font-mono text-2xl font-semibold">{j.job_number}</h1>
          </div>
          <div className="text-right">
            <p className="font-mono">{j.orders?.order_number}</p>
            <p>{j.orders?.customer_accounts?.display_name}</p>
            <p className="text-graphite">{JOB_STATUS[j.status as JobStatus].label}</p>
          </div>
        </header>
        <dl className="grid grid-cols-2 gap-x-8">
          <Row label="Item">
            {item?.line_no}. {item?.description}
          </Row>
          <Row label="Quantity">
            {j.quantity
              ? Number(j.quantity).toLocaleString("en-PK")
              : `${Number(item?.quantity ?? 0).toLocaleString("en-PK")} ${item?.unit ?? ""}`}
          </Row>
          <Row label="Made by">
            {j.route === "partner"
              ? `${j.production_partners?.name ?? "Partner"}${j.production_partners?.phone ? ` · ${j.production_partners.phone}` : ""}`
              : "Our team"}
          </Row>
          <Row label="Assigned to">{assignee ?? "—"}</Row>
          <Row label="Planned start">{j.planned_start ? formatDate(j.planned_start) : "—"}</Row>
          <Row label="Due">{j.planned_due ? formatDate(j.planned_due) : "—"}</Row>
          <Row label="Artwork">
            {j.artwork_versions
              ? `v${j.artwork_versions.version_no} · ${j.artwork_versions.file_name}`
              : item?.requires_artwork
                ? "Approved proof (fixed when the job starts)"
                : "None"}
          </Row>
          <Row label="Dispatch by">
            {j.orders?.estimated_dispatch_date ? formatDate(j.orders.estimated_dispatch_date) : "—"}
          </Row>
        </dl>
        <dl className="mt-4">
          <Row label="Specifications">{detailsText(item?.specifications) || "—"}</Row>
          <Row label="Instructions">{j.instructions || "—"}</Row>
          <Row label="Deliver to">{addressText(j.orders?.delivery_address)}</Row>
        </dl>
        <section className="mt-6 grid grid-cols-3 gap-6">
          {["Printed by", "Checked by", "Date"].map((s) => (
            <div key={s} className="border-t border-ink pt-1 text-xs text-graphite">
              {s}
            </div>
          ))}
        </section>
        <p className="mt-6 text-xs text-graphite">
          Printed {formatDateTime(new Date().toISOString())}. No prices are shown on job cards.
        </p>
      </article>
    </>
  );
}
