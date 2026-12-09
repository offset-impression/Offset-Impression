"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { safeFileName } from "@/features/quote-requests/schemas";
import { type ActionState, formValues, invalid } from "@/lib/action";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import {
  JOB_STATUS,
  type JobStatus,
  checklistFromText,
  jobSchema,
  partnerSchema,
  qcSchema,
} from "./schemas";

const BY_TRIGGER = undefined as unknown as string;
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const orNull = (v: string) => (v === "" ? null : v);

function refresh(jobId: string | null, orderId: string | null) {
  if (jobId) revalidatePath(`/admin/production/jobs/${jobId}`, "layout");
  if (orderId) revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/production");
}

// ---------------------------------------------------------------------------
// Partners (admin)
// ---------------------------------------------------------------------------

const PARTNER_FIELDS = ["name", "contactName", "phone", "email", "capabilities"] as const;

export async function savePartner(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(formData, "id");
  const values = formValues(formData, PARTNER_FIELDS);
  const parsed = partnerSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const row = {
    name: d.name,
    contact_name: orNull(d.contactName),
    phone: orNull(d.phone),
    email: orNull(d.email),
    capabilities_note: orNull(d.capabilities),
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("production_partners").update(row).eq("id", id)
    : await supabase.from("production_partners").insert(row);
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath("/admin/partners");
  return { ok: true, message: id ? "Partner saved." : "Partner added." };
}

export async function setPartnerActive(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  await supabase
    .from("production_partners")
    .update({ is_active: str(formData, "active") === "true" })
    .eq("id", str(formData, "id"));
  revalidatePath("/admin/partners");
}

// ---------------------------------------------------------------------------
// Job cards (staff)
// ---------------------------------------------------------------------------

const JOB_FIELDS = [
  "quantity",
  "route",
  "partnerId",
  "instructions",
  "plannedStart",
  "plannedDue",
  "assignedTo",
] as const;

function jobRow(d: ReturnType<typeof jobSchema.parse>) {
  return {
    quantity: d.quantity === "" ? null : Number(d.quantity),
    route: d.route,
    partner_id: d.route === "partner" ? d.partnerId : null,
    instructions: orNull(d.instructions),
    planned_start: orNull(d.plannedStart),
    planned_due: orNull(d.plannedDue),
    assigned_to: orNull(d.assignedTo),
  };
}

export async function createJob(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const orderId = str(formData, "orderId");
  const values = formValues(formData, JOB_FIELDS);
  const parsed = jobSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("production_jobs")
    .insert({
      ...jobRow(parsed.data),
      job_number: BY_TRIGGER,
      order_id: orderId,
      order_item_id: str(formData, "orderItemId"),
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error), values };
  refresh(data.id, orderId);
  redirect(`/admin/production/jobs/${data.id}?created=1`);
}

export async function updateJob(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const jobId = str(formData, "jobId");
  const values = formValues(formData, JOB_FIELDS);
  const parsed = jobSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("production_jobs")
    .update(jobRow(parsed.data))
    .eq("id", jobId)
    .select("order_id")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error), values };
  refresh(jobId, data.order_id);
  return { ok: true, message: "Job card saved." };
}

export async function moveJob(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const jobId = str(formData, "jobId");
  const to = str(formData, "to") as JobStatus;
  if (!(to in JOB_STATUS)) return { ok: false, message: "Unknown status." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("production_jobs")
    .update({ status: to })
    .eq("id", jobId)
    .select("order_id")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error) };
  refresh(jobId, data.order_id);
  return { ok: true, message: `Job is now: ${JOB_STATUS[to].label}.` };
}

// ---------------------------------------------------------------------------
// Quality checks: photos go straight to the private "qc-photos" bucket first.
// ---------------------------------------------------------------------------

export async function prepareQcPhotos(
  jobId: string,
  files: { name: string; size: number }[],
): Promise<{ ok: true; paths: string[] } | { ok: false; message: string }> {
  await requireStaff();
  if (files.length > 10) return { ok: false, message: "Add at most 10 photos." };
  for (const f of files) {
    if (f.size > 10 * 1024 * 1024) return { ok: false, message: `${f.name} is over 10 MB.` };
    if (!/\.(jpe?g|png|webp)$/i.test(f.name))
      return { ok: false, message: `${f.name}: use JPG, PNG or WebP photos.` };
  }
  return {
    ok: true,
    paths: files.map((f) => `${jobId}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(f.name)}`),
  };
}

const QC_FIELDS = ["result", "checklist", "inspected", "rejected", "notes"] as const;

export async function recordQc(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const jobId = str(formData, "jobId");
  const values = formValues(formData, QC_FIELDS);
  const parsed = qcSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const supabase = await createClient();
  const { data: qc, error } = await supabase
    .from("quality_checks")
    .insert({
      production_job_id: jobId,
      result: d.result,
      checklist: checklistFromText(d.checklist),
      quantity_inspected: d.inspected === "" ? null : Number(d.inspected),
      quantity_rejected: d.rejected === "" ? null : Number(d.rejected),
      notes: orNull(d.notes),
    })
    .select("id")
    .single();
  if (error || !qc) return { ok: false, message: friendlyError(error), values };
  const photos = formData.getAll("photoPath").map(String).filter(Boolean);
  if (photos.length) {
    const { error: photoError } = await supabase
      .from("quality_check_photos")
      .insert(photos.map((p) => ({ quality_check_id: qc.id, storage_path: p })));
    if (photoError) {
      refresh(jobId, null);
      return { ok: false, message: "The check was saved, but the photos could not be attached." };
    }
  }
  refresh(jobId, null);
  return { ok: true, message: "Quality check recorded." };
}

export async function qcPhotoUrl(photoId: string) {
  await requireStaff();
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("quality_check_photos")
    .select("storage_path")
    .eq("id", photoId)
    .maybeSingle();
  if (!p) return null;
  const { data } = await supabase.storage.from("qc-photos").createSignedUrl(p.storage_path, 300);
  return data?.signedUrl ?? null;
}
