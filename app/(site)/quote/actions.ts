"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import { verifyTurnstile } from "@/lib/security/turnstile";
import { sendEmail } from "@/lib/email/send";
import { getCompanyProfile } from "@/lib/site/company";
import { ENQUIRY_TYPE_LABELS } from "@/lib/catalogue/data";
import { fieldErrors, type FieldErrors } from "@/lib/validation/auth";
import { quoteSchema, safeFileName, SPEC_FIELDS, ARTWORK_EXTENSIONS, fileExtension, type QuoteInput } from "@/lib/validation/quote";

const BUCKET = "enquiry-files";
const MIN_FILL_MS = 3000; // humans need more than 3 seconds to fill the form

export type SubmitQuoteResult =
  | { ok: true; reference: string; preview?: boolean; enquiryId?: string; uploads?: { path: string; token: string; index: number }[] }
  | { ok: false; message?: string; errors?: FieldErrors };

export async function submitQuote(
  input: QuoteInput & { website?: string; startedAt?: number; turnstileToken?: string },
): Promise<SubmitQuoteResult> {
  // Spam traps: hidden field filled, or submitted impossibly fast. Pretend success, save nothing.
  if (input.website) return { ok: true, reference: "RECEIVED" };
  if (!input.startedAt || Date.now() - input.startedAt < MIN_FILL_MS) {
    return { ok: false, message: "Please take a moment to check your details, then send again." };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await verifyTurnstile(input.turnstileToken, ip))) {
    return { ok: false, message: "We could not verify that you are not a robot. Please try again." };
  }

  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const data = parsed.data;

  // Keep only the questions that belong to the chosen product type.
  const specs: Record<string, string> = {};
  for (const f of SPEC_FIELDS[data.productType]) {
    const v = data.specs[f.name];
    if (v) specs[f.label] = v;
  }

  if (!isSupabaseConfigured()) {
    return { ok: true, reference: "PREVIEW", preview: true };
  }

  const user = await getCurrentUser();
  const customerId = user?.kind === "customer" ? user.customerId : null;
  const admin = createAdminClient();

  let productId: string | null = null;
  if (data.productSlug) {
    const { data: product } = await admin.from("products").select("id").eq("slug", data.productSlug).eq("is_visible", true).maybeSingle();
    productId = product?.id ?? null;
  }

  // Trusted insert after validation; the database assigns the reference number.
  const { data: enquiry, error } = await admin
    .from("enquiries")
    .insert({
      customer_id: customerId,
      submitted_by: user?.id ?? null,
      contact_name: data.contactName,
      company_name: data.companyName || null,
      email: data.email || null,
      phone: data.phone,
      city: data.city || null,
      country_code: data.country,
      product_type: data.productType,
      product_id: productId,
      quantity: data.quantity,
      specs,
      deadline: data.deadline || null,
      delivery_city: data.deliveryCity || null,
      notes: data.notes || null,
      source: customerId ? "portal" : "website",
    })
    .select("id, reference")
    .single();

  if (error || !enquiry) {
    console.error("Enquiry insert failed", error);
    return { ok: false, message: "Sorry, we could not send your request. Please try again or contact us on WhatsApp." };
  }

  // Signed upload slots for the declared files (uploaded directly by the browser).
  const uploads: { path: string; token: string; index: number }[] = [];
  for (const [index, f] of data.files.entries()) {
    const path = `${enquiry.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(f.name)}`;
    const { data: slot } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (slot) uploads.push({ path, token: slot.token, index });
  }

  await notifyByEmail(enquiry.reference, data, specs);
  return { ok: true, reference: enquiry.reference, enquiryId: enquiry.id, uploads };
}

/** After the browser has uploaded files, record them against the enquiry. */
export async function confirmQuoteFiles(enquiryId: string, paths: string[]): Promise<{ saved: number }> {
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/.test(enquiryId) || paths.length === 0) return { saved: 0 };
  const admin = createAdminClient();

  // Only for a brand-new enquiry, only once, only paths inside that enquiry's folder.
  const { data: enquiry } = await admin.from("enquiries").select("id, customer_id, created_at").eq("id", enquiryId).maybeSingle();
  if (!enquiry || Date.now() - new Date(enquiry.created_at).getTime() > 30 * 60 * 1000) return { saved: 0 };
  const { count } = await admin.from("attachments").select("id", { count: "exact", head: true }).eq("enquiry_id", enquiryId);
  if (count) return { saved: 0 };

  const rows = [];
  for (const path of paths.slice(0, 3)) {
    if (!path.startsWith(`${enquiryId}/`) || path.includes("..") || !ARTWORK_EXTENSIONS.includes(fileExtension(path))) continue;
    const { data: info } = await admin.storage.from(BUCKET).info(path);
    if (!info) continue;
    rows.push({
      enquiry_id: enquiryId,
      customer_id: enquiry.customer_id,
      bucket: BUCKET,
      storage_path: path,
      file_name: path.split("/").pop()!.replace(/^[0-9a-f]{8}-/, ""),
      mime_type: (info.contentType ?? "application/octet-stream").slice(0, 120),
      size_bytes: Math.max(1, Number(info.size ?? 1)),
      visibility: "customer" as const,
      uploaded_by: null,
    });
  }
  if (rows.length === 0) return { saved: 0 };
  const { error } = await admin.from("attachments").insert(rows);
  if (error) console.error("Attachment insert failed", error);
  return { saved: error ? 0 : rows.length };
}

async function notifyByEmail(reference: string, data: ReturnType<typeof quoteSchema.parse>, specs: Record<string, string>) {
  const company = await getCompanyProfile();
  const lines = [
    `Reference: ${reference}`,
    `Product: ${ENQUIRY_TYPE_LABELS[data.productType]}${data.productSlug ? ` (${data.productSlug})` : ""}`,
    `Quantity: ${data.quantity.toLocaleString("en-PK")}`,
    ...Object.entries(specs).map(([k, v]) => `${k}: ${v}`),
    data.deadline ? `Needed by: ${data.deadline}` : null,
    data.deliveryCity ? `Delivery city: ${data.deliveryCity}` : null,
    data.files.length ? `Files: ${data.files.length} attached` : null,
    data.notes ? `\nNotes:\n${data.notes}` : null,
  ].filter(Boolean);

  const staffTo = process.env.ENQUIRY_NOTIFY_EMAIL || company.email;
  const tasks: Promise<unknown>[] = [];
  if (staffTo) {
    tasks.push(sendEmail({
      to: staffTo,
      subject: `New enquiry ${reference}: ${ENQUIRY_TYPE_LABELS[data.productType]}`,
      replyTo: data.email || undefined,
      text: [
        `New quote request from the website.`,
        ``,
        `Name: ${data.contactName}`,
        data.companyName ? `Company: ${data.companyName}` : null,
        `Phone/WhatsApp: ${data.phone}`,
        data.email ? `Email: ${data.email}` : null,
        `City: ${[data.city, data.country].filter(Boolean).join(", ")}`,
        ``,
        ...lines,
        ``,
        `Open in dashboard: ${siteUrl()}/admin/enquiries`,
      ].filter((l) => l !== null).join("\n"),
    }));
  }
  if (data.email) {
    tasks.push(sendEmail({
      to: data.email,
      subject: `We received your request ${reference}`,
      replyTo: company.email ?? undefined,
      text: [
        `Dear ${data.contactName},`,
        ``,
        `Thank you for contacting ${company.businessName}. We have received your quote request.`,
        ``,
        ...lines,
        ``,
        `We will review the details and contact you with a quotation or any questions.`,
        `Please quote ${reference} if you get in touch.`,
        ``,
        company.businessName,
        siteUrl(),
      ].join("\n"),
    }));
  }
  await Promise.allSettled(tasks);
}
