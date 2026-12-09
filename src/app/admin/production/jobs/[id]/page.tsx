import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, Loading, PageTitle } from "@/components/app/shell";
import { LinkButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { FileLink } from "@/features/admin/components/file-link";
import { artworkDownloadUrl } from "@/features/enquiries/actions";
import { qcPhotoUrl } from "@/features/production/actions";
import { JobForm, MoveJobForm, QcForm } from "@/features/production/components/forms";
import { JobStatusBadge, QcBadge } from "@/features/production/components/view";
import { JOB_COLUMNS, jobOptions, personName } from "@/features/production/queries";
import type { JobStatus } from "@/features/production/schemas";
import { OrderStatusBadge } from "@/features/orders/components/view";
import { addressText } from "@/features/orders/queries";
import { detailsText } from "@/features/quotations/schemas";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Job card" };

export default function JobPage({
  params,
  searchParams,
}: PageProps<"/admin/production/jobs/[id]">) {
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
  params: PageProps<"/admin/production/jobs/[id]">["params"];
  searchParams: PageProps<"/admin/production/jobs/[id]">["searchParams"];
}) {
  await requireStaff();
  const { id } = await params;
  const { created } = await searchParams;
  const supabase = await createClient();
  const { data: j } = await supabase
    .from("production_jobs")
    .select(
      `${JOB_COLUMNS}, quality_checks(id, seq, result, checklist, quantity_inspected, quantity_rejected, notes, inspected_by, inspected_at, quality_check_photos(id, storage_path))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!j) notFound();
  const [options, assignee] = await Promise.all([
    jobOptions(supabase),
    personName(supabase, j.assigned_to),
  ]);
  const status = j.status as JobStatus;
  const checks = [...j.quality_checks].sort((a, b) => b.seq - a.seq);
  const lastChecklist = checks[0]
    ? (checks[0].checklist as { item?: string }[]).map((c) => c.item ?? "").join("\n")
    : "";
  const item = j.order_items;
  const order = j.orders;
  const people =
    j.assigned_to && assignee && !options.people.some((p) => p.id === j.assigned_to)
      ? [...options.people, { id: j.assigned_to, label: assignee }]
      : options.people;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/admin/production" className="text-graphite hover:text-ink">
          ← Production
        </Link>
      </p>
      <PageTitle
        title={j.job_number}
        intro={
          <>
            Order{" "}
            <Link
              href={`/admin/orders/${j.order_id}`}
              className="font-mono text-copper hover:underline"
            >
              {order?.order_number}
            </Link>{" "}
            · {order?.customer_accounts?.display_name}
          </>
        }
        actions={
          <>
            <JobStatusBadge status={j.status} />
            <LinkButton href={`/admin/production/jobs/${j.id}/print`} variant="secondary" size="sm">
              Print job card
            </LinkButton>
          </>
        }
      />
      {created && (
        <Notice tone="ok" className="mb-6">
          Job card created.
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold">What to make</h2>
            <p className="font-medium">
              {item?.line_no}. {item?.description}
            </p>
            {detailsText(item?.specifications) && (
              <p className="mt-1 text-sm whitespace-pre-line text-graphite">
                {detailsText(item?.specifications)}
              </p>
            )}
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-graphite">Ordered</dt>
                <dd>
                  {Number(item?.quantity ?? 0).toLocaleString("en-PK")} {item?.unit}
                </dd>
              </div>
              <div>
                <dt className="text-graphite">This job</dt>
                <dd>{j.quantity ? Number(j.quantity).toLocaleString("en-PK") : "Full quantity"}</dd>
              </div>
              <div>
                <dt className="text-graphite">Artwork to print</dt>
                <dd>
                  {j.artwork_versions ? (
                    <FileLink
                      label={`v${j.artwork_versions.version_no} · ${j.artwork_versions.file_name}`}
                      getUrl={artworkDownloadUrl.bind(null, j.artwork_versions.id)}
                    />
                  ) : item?.requires_artwork ? (
                    "Fixed when the job starts (the approved proof)"
                  ) : (
                    "No artwork needed"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-graphite">Order status</dt>
                <dd>{order && <OrderStatusBadge status={order.status} />}</dd>
              </div>
            </dl>
            {j.instructions && (
              <div className="mt-4 border-t border-rule pt-4 text-sm">
                <p className="text-graphite">Instructions</p>
                <p className="whitespace-pre-line">{j.instructions}</p>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold">Quality checks</h2>
            {checks.length ? (
              <ol className="space-y-4" aria-label="Quality check history">
                {checks.map((c) => (
                  <li
                    key={c.id}
                    className="rounded-md border border-rule p-4 text-sm"
                    data-testid="qc-row"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <QcBadge result={c.result} />
                      <span className="text-xs text-graphite">
                        {formatDateTime(c.inspected_at)}
                      </span>
                    </div>
                    {(c.quantity_inspected !== null || c.quantity_rejected !== null) && (
                      <p className="mt-2">
                        Inspected {c.quantity_inspected ?? "—"} · rejected{" "}
                        {c.quantity_rejected ?? "—"}
                      </p>
                    )}
                    {(c.checklist as { item?: string }[]).length > 0 && (
                      <ul className="mt-2 list-inside list-disc text-graphite">
                        {(c.checklist as { item?: string }[]).map((x, i) => (
                          <li key={i}>{x.item}</li>
                        ))}
                      </ul>
                    )}
                    {c.notes && <p className="mt-2 whitespace-pre-line">{c.notes}</p>}
                    {c.quality_check_photos.length > 0 && (
                      <p className="mt-2 flex flex-wrap gap-3">
                        {c.quality_check_photos.map((p, i) => (
                          <FileLink
                            key={p.id}
                            label={`Photo ${i + 1}`}
                            getUrl={qcPhotoUrl.bind(null, p.id)}
                          />
                        ))}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-graphite">No checks yet.</p>
            )}
            <div className="mt-5 border-t border-rule pt-5">
              {status === "completed" ? (
                <QcForm jobId={j.id} checklist={lastChecklist} />
              ) : (
                <p className="text-sm text-graphite">
                  Quality checks are recorded once the job is marked completed.
                </p>
              )}
            </div>
            {checks[0] && checks[0].result !== "pass" && status === "completed" && (
              <Notice tone="warn" className="mt-4">
                The last check did not pass. To rework: move the order back to “In production” on
                the order page, then reopen this job.
              </Notice>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold">Status</h2>
            <MoveJobForm jobId={j.id} status={status} />
            <dl className="mt-4 space-y-2 text-sm">
              {j.started_at && (
                <div>
                  <dt className="inline text-graphite">Started: </dt>
                  <dd className="inline">{formatDateTime(j.started_at)}</dd>
                </div>
              )}
              {j.completed_at && (
                <div>
                  <dt className="inline text-graphite">Completed: </dt>
                  <dd className="inline">{formatDateTime(j.completed_at)}</dd>
                </div>
              )}
              {order?.estimated_dispatch_date && (
                <div>
                  <dt className="inline text-graphite">Order dispatch by: </dt>
                  <dd className="inline">{formatDate(order.estimated_dispatch_date)}</dd>
                </div>
              )}
              <div>
                <dt className="inline text-graphite">Deliver to: </dt>
                <dd className="inline">{addressText(order?.delivery_address)}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Job card</h2>
            {j.route === "partner" && j.production_partners && (
              <p className="mb-4 text-sm">
                Partner: <span className="font-medium">{j.production_partners.name}</span>
                {j.production_partners.phone && ` · ${j.production_partners.phone}`}
              </p>
            )}
            {status === "cancelled" ? (
              <p className="text-sm text-graphite">This job was cancelled.</p>
            ) : (
              <JobForm
                jobId={j.id}
                prefix="edit"
                partners={options.partners}
                people={people}
                initial={{
                  quantity: j.quantity ? String(j.quantity) : "",
                  route: j.route as "in_house" | "partner",
                  partnerId: j.partner_id ?? "",
                  instructions: j.instructions ?? "",
                  plannedStart: j.planned_start ?? "",
                  plannedDue: j.planned_due ?? "",
                  assignedTo: j.assigned_to ?? "",
                }}
              />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
