"use server";

import { revalidatePath } from "next/cache";

import { safeFileName } from "@/features/quote-requests/schemas";
import {
  answerErrors,
  answersFromFormData,
  answersSchema,
  formDefinitionSchema,
  formatAnswer,
} from "@/features/catalogue/form-definition";
import { type ActionState, formValues, zodErrors } from "@/lib/action";
import { requireAccount, requireStaff, requireUser } from "@/lib/auth/session";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import {
  MAX_ENQUIRY_FILES,
  checkArtworkFile,
  customRequestSchema,
  enquiryCommonSchema,
} from "./schemas";

export type SubmitResult =
  | { ok: true; enquiryId: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

function common(formData: FormData) {
  const values = formValues(formData, ["requiredBy", "deliveryAddressId", "notes"]);
  return { values, parsed: enquiryCommonSchema.safeParse(values) };
}

const CHECK = "Please check the highlighted answers.";

/** A product enquiry: answers are checked against the product's own questions on the server. */
export async function submitProductEnquiry(formData: FormData): Promise<SubmitResult> {
  const viewer = await requireAccount("/account/enquiries/new");
  const account = viewer.account!;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id, name, enquiry_form, is_active")
    .eq("id", String(formData.get("productId") ?? ""))
    .maybeSingle();
  if (!product?.is_active)
    return { ok: false, message: "This product is not available for enquiries." };

  const definition = formDefinitionSchema.safeParse(product.enquiry_form);
  if (!definition.success)
    return { ok: false, message: "This product's form could not be read. Please contact us." };
  const answers = answersSchema(definition.data).safeParse(
    answersFromFormData(definition.data, formData),
  );
  const { parsed } = common(formData);
  const fieldErrors = {
    ...(answers.success
      ? {}
      : Object.fromEntries(
          Object.entries(answerErrors(answers.error)).map(([k, v]) => [`f.${k}`, v]),
        )),
    ...(parsed.success ? {} : zodErrors(parsed.error)),
  };
  if (!answers.success || !parsed.success) return { ok: false, message: CHECK, fieldErrors };

  const { data, error } = await supabase
    .from("enquiries")
    .insert({
      account_id: account.id,
      // enquiry_number is assigned by a database trigger.
      enquiry_number: undefined as unknown as string,
      enquiry_type: "product",
      product_id: product.id,
      title: product.name.replace(/^\[DEV SAMPLE\]\s*/, ""),
      specifications: answers.data,
      required_by: parsed.data.requiredBy || null,
      delivery_address_id: parsed.data.deliveryAddressId || null,
      customer_notes: parsed.data.notes || null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error) };
  revalidatePath("/account/enquiries");
  return { ok: true, enquiryId: data.id };
}

export type CheckResult =
  | { ok: true; summary: [string, string][] }
  | { ok: false; message: string; fieldErrors?: Record<string, string> };

/**
 * Checks a product form without sending it, for "Add to cart". The cart sends it later
 * through submitProductEnquiry, which checks it again.
 */
export async function checkProductAnswers(formData: FormData): Promise<CheckResult> {
  await requireAccount("/account/enquiries/new");
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("id, enquiry_form, is_active")
    .eq("id", String(formData.get("productId") ?? ""))
    .maybeSingle();
  if (!product?.is_active) return { ok: false, message: "This product is not available." };
  const definition = formDefinitionSchema.safeParse(product.enquiry_form);
  if (!definition.success)
    return { ok: false, message: "This product's form could not be read. Please contact us." };
  const answers = answersSchema(definition.data).safeParse(
    answersFromFormData(definition.data, formData),
  );
  const { parsed } = common(formData);
  if (!answers.success || !parsed.success) {
    return {
      ok: false,
      message: CHECK,
      fieldErrors: {
        ...(answers.success
          ? {}
          : Object.fromEntries(
              Object.entries(answerErrors(answers.error)).map(([k, v]) => [`f.${k}`, v]),
            )),
        ...(parsed.success ? {} : zodErrors(parsed.error)),
      },
    };
  }
  const values = answers.data as Record<string, unknown>;
  const summary = definition.data
    .filter((f) => values[f.key] !== undefined)
    .map((f): [string, string] => [f.label, formatAnswer(f, values[f.key])]);
  return { ok: true, summary };
}

/** A custom request: something not in the catalogue, described in the customer's words. */
export async function submitCustomRequest(formData: FormData): Promise<SubmitResult> {
  const viewer = await requireAccount("/account/enquiries/new?type=custom");
  const values = formValues(formData, ["title", "description", "quantity"]);
  const request = customRequestSchema.safeParse(values);
  const { parsed } = common(formData);
  if (!request.success || !parsed.success) {
    return {
      ok: false,
      message: CHECK,
      fieldErrors: {
        ...(request.success ? {} : zodErrors(request.error)),
        ...(parsed.success ? {} : zodErrors(parsed.error)),
      },
    };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enquiries")
    .insert({
      account_id: viewer.account!.id,
      enquiry_number: undefined as unknown as string,
      enquiry_type: "custom",
      title: request.data.title,
      specifications: { description: request.data.description, quantity: request.data.quantity },
      required_by: parsed.data.requiredBy || null,
      delivery_address_id: parsed.data.deliveryAddressId || null,
      customer_notes: parsed.data.notes || null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error) };
  revalidatePath("/account/enquiries");
  return { ok: true, enquiryId: data.id };
}

// ---------------------------------------------------------------------------
// Files. The browser uploads straight to the private "artwork" bucket; the database
// only accepts a file inside the artwork's own folder and checks it really exists.
// ---------------------------------------------------------------------------

export type UploadSlot = { artworkId: string; path: string; fileName: string };

/** Creates one artwork per file and returns where each file must be uploaded. */
export async function prepareEnquiryUploads(
  enquiryId: string,
  files: { name: string; size: number }[],
): Promise<{ ok: true; slots: UploadSlot[] } | { ok: false; message: string }> {
  await requireUser();
  for (const f of files) {
    const problem = checkArtworkFile(f);
    if (problem) return { ok: false, message: problem };
  }
  const supabase = await createClient();
  const { data: enquiry } = await supabase
    .from("enquiries")
    .select("id, account_id")
    .eq("id", enquiryId)
    .maybeSingle();
  if (!enquiry) return { ok: false, message: "Enquiry not found." };
  const { count } = await supabase
    .from("artworks")
    .select("id", { count: "exact", head: true })
    .eq("enquiry_id", enquiryId);
  if ((count ?? 0) + files.length > MAX_ENQUIRY_FILES) {
    return { ok: false, message: `An enquiry can have at most ${MAX_ENQUIRY_FILES} files.` };
  }
  const { data: rows, error } = await supabase
    .from("artworks")
    .insert(
      files.map((f) => ({
        account_id: enquiry.account_id,
        enquiry_id: enquiryId,
        title: f.name.slice(0, 200),
      })),
    )
    .select("id, title");
  if (error || !rows)
    return {
      ok: false,
      message: friendlyError(error, "Files can no longer be added to this enquiry."),
    };
  return {
    ok: true,
    slots: rows.map((r, i) => ({
      artworkId: r.id,
      fileName: files[i].name,
      path: `${enquiry.account_id}/${r.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(files[i].name)}`,
    })),
  };
}

/** Records uploaded files. Size and type are read from storage by the database, not trusted from here. */
export async function registerEnquiryUploads(enquiryId: string, uploaded: UploadSlot[]) {
  await requireUser();
  if (!uploaded.length) return { ok: true as const };
  const supabase = await createClient();
  const { error } = await supabase.from("artwork_versions").insert(
    uploaded.map((u) => ({
      artwork_id: u.artworkId,
      kind: "customer_upload" as const,
      version_no: 0, // replaced by a database trigger
      storage_path: u.path,
      file_name: u.fileName.slice(0, 255),
    })),
  );
  revalidatePath(`/account/enquiries/${enquiryId}`);
  revalidatePath(`/admin/enquiries/${enquiryId}`);
  if (error) return { ok: false as const, message: friendlyError(error) };
  return { ok: true as const };
}

/** A 5-minute download link. RLS decides whether this person may see the file at all. */
export async function artworkDownloadUrl(versionId: string) {
  await requireUser();
  const supabase = await createClient();
  const { data: v } = await supabase
    .from("artwork_versions")
    .select("storage_path, file_name")
    .eq("id", versionId)
    .maybeSingle();
  if (!v) return null;
  const { data } = await supabase.storage
    .from("artwork")
    .createSignedUrl(v.storage_path, 300, { download: v.file_name });
  return data?.signedUrl ?? null;
}

export async function cancelEnquiry(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase.rpc("cancel_enquiry", { p_enquiry_id: id });
  revalidatePath(`/account/enquiries/${id}`);
  revalidatePath("/account/enquiries");
}

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

export async function markUnderReview(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase
    .from("enquiries")
    .update({ status: "under_review" })
    .eq("id", id)
    .eq("status", "submitted");
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath("/admin/enquiries");
}

export async function closeEnquiry(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const id = String(formData.get("id"));
  const values = formValues(formData, ["reason"]);
  if (!values.reason)
    return { ok: false, fieldErrors: { reason: "Please tell the customer why." }, values };
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_enquiry", {
    p_enquiry_id: id,
    p_reason: values.reason,
  });
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath(`/admin/enquiries/${id}`);
  revalidatePath("/admin/enquiries");
  return { ok: true, message: "Enquiry closed. The customer can see the reason." };
}

export async function addInternalNote(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const entityType = String(formData.get("entityType"));
  const entityId = String(formData.get("entityId"));
  const values = formValues(formData, ["body"]);
  if (!values.body) return { ok: false, fieldErrors: { body: "Write a note first." }, values };
  if (values.body.length > 5000)
    return { ok: false, fieldErrors: { body: "Keep notes under 5,000 characters." }, values };
  const supabase = await createClient();
  const { error } = await supabase
    .from("internal_notes")
    .insert({ entity_type: entityType, entity_id: entityId, body: values.body });
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath(String(formData.get("path") ?? "/admin"));
  return { ok: true, message: "Note added." };
}
