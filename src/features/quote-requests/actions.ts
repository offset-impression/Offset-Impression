"use server";

import { headers } from "next/headers";

import { getCatalogue } from "@/features/catalogue/queries";
import { publicEnv } from "@/lib/env/public";
import { serverEnv } from "@/lib/env/server";
import { getCompanyProfile } from "@/lib/site/company";
import { sendEmail } from "@/lib/site/email";
import { verifyTurnstile } from "@/lib/site/turnstile";
import { createClient } from "@/lib/supabase/server";

import {
  LEAD_SOURCE_LABEL,
  OTHER_TYPE,
  errorKey,
  labelledSpecs,
  quoteRequestSchema,
  type QuoteRequestData,
  type QuoteRequestInput,
} from "./schemas";

const MIN_FILL_MS = 3000; // people need more than 3 seconds to fill the form in

export type SubmitQuoteRequestResult =
  | { ok: true; id: string | null; requestNumber: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Sends a visitor's quote request. Runs with the visitor's own (anonymous or signed-in)
 * Supabase session: the database function submit_quote_request() validates and stores it.
 * The browser then uploads any files straight to storage, into the request's own folder.
 */
export async function submitQuoteRequest(
  input: QuoteRequestInput & { website?: string; startedAt?: number; turnstileToken?: string },
): Promise<SubmitQuoteRequestResult> {
  // Spam traps: hidden field filled in, or sent impossibly fast. Pretend success, store nothing.
  if (input.website) return { ok: true, id: null, requestNumber: "RECEIVED" };
  if (!input.startedAt || Date.now() - input.startedAt < MIN_FILL_MS) {
    return { ok: false, error: "Please take a moment to check your details, then send again." };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await verifyTurnstile(input.turnstileToken, ip))) {
    return { ok: false, error: "We could not verify that you are not a robot. Please try again." };
  }

  const parsed = quoteRequestSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[errorKey(issue.path)] ??= issue.message;
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;
  const specs = labelledSpecs(data);

  const supabase = await createClient();
  const { data: rows, error } = await supabase.rpc("submit_quote_request", {
    p_request_type: data.requestType,
    p_quantity: data.quantity,
    p_contact_name: data.contactName,
    p_phone: data.phone,
    p_specifications: specs,
    p_product_slug: data.productSlug || undefined,
    p_required_by: data.requiredBy || undefined,
    p_delivery_city: data.deliveryCity || undefined,
    p_notes: data.notes || undefined,
    p_company_name: data.companyName || undefined,
    p_email: data.email || undefined,
    p_city: data.city || undefined,
    p_country_code: data.country,
    p_lead_source: data.leadSource || undefined,
  });
  const row = rows?.[0];

  if (error || !row) {
    if (error?.message.includes("too many requests")) {
      return {
        ok: false,
        error: "We have received several requests from this number. Please try again later.",
      };
    }
    if (error?.message.includes("in the past")) {
      return {
        ok: false,
        error: "Please check the highlighted fields.",
        fieldErrors: { requiredBy: "Please choose a date from today onwards." },
      };
    }
    console.error("submit_quote_request failed", error);
    return {
      ok: false,
      error: "Sorry, we could not send your request. Please try again or contact us on WhatsApp.",
    };
  }

  await notifyByEmail(row.request_number, data, specs);
  return { ok: true, id: row.id, requestNumber: row.request_number };
}

async function notifyByEmail(
  requestNumber: string,
  data: QuoteRequestData,
  specs: Record<string, string>,
) {
  const [company, catalogue] = await Promise.all([getCompanyProfile(), getCatalogue()]);
  const typeName =
    data.requestType === OTHER_TYPE
      ? "Something else"
      : (catalogue.categories.find((c) => c.slug === data.requestType)?.name ?? data.requestType);
  const product = data.productSlug
    ? catalogue.products.find((p) => p.slug === data.productSlug)?.name
    : undefined;

  const summary = [
    `Reference: ${requestNumber}`,
    `Service: ${typeName}${product ? ` (${product})` : ""}`,
    `Quantity: ${data.quantity.toLocaleString("en-PK")}`,
    ...Object.entries(specs).map(([k, v]) => `${k}: ${v}`),
    data.requiredBy ? `Needed by: ${data.requiredBy}` : null,
    data.deliveryCity ? `Delivery city: ${data.deliveryCity}` : null,
    data.files.length ? `Files: ${data.files.length} attached` : null,
    data.notes ? `\nNotes:\n${data.notes}` : null,
  ].filter((line): line is string => line !== null);

  const tasks: Promise<unknown>[] = [];
  const staffTo = serverEnv.ENQUIRY_NOTIFY_EMAIL ?? company.email;
  if (staffTo) {
    tasks.push(
      sendEmail({
        to: staffTo,
        subject: `New quote request ${requestNumber}: ${typeName}`,
        replyTo: data.email || undefined,
        text: [
          "New quote request from the website.",
          "",
          `Name: ${data.contactName}`,
          data.companyName ? `Company: ${data.companyName}` : null,
          `Phone/WhatsApp: ${data.phone}`,
          data.email ? `Email: ${data.email}` : null,
          `City: ${[data.city, data.country].filter(Boolean).join(", ")}`,
          data.leadSource ? `Heard about us: ${LEAD_SOURCE_LABEL[data.leadSource]}` : null,
          "",
          ...summary,
        ]
          .filter((line) => line !== null)
          .join("\n"),
      }),
    );
  }
  if (data.email) {
    tasks.push(
      sendEmail({
        to: data.email,
        subject: `We received your request ${requestNumber}`,
        replyTo: company.email ?? undefined,
        text: [
          `Dear ${data.contactName},`,
          "",
          `Thank you for contacting ${company.businessName}. We have received your quote request.`,
          "",
          ...summary,
          "",
          "We will review the details and contact you with a quotation or any questions.",
          `Please quote ${requestNumber} if you get in touch.`,
          "",
          company.businessName,
          publicEnv.NEXT_PUBLIC_SITE_URL,
        ].join("\n"),
      }),
    );
  }
  await Promise.allSettled(tasks);
}
