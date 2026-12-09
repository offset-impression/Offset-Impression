"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { emailAccount } from "@/lib/email/customer";
import { answerRows, reorderItems } from "@/features/enquiries/answers";
import { type ActionState, formValues, invalid } from "@/lib/action";
import { requireAccount, requireAdmin } from "@/lib/auth/session";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import { SUGGESTED_CURRENCY, costSchema, headerSchema, lineSchema } from "./schemas";

/** Set by database triggers; the generated insert types still ask for them. */
const BY_TRIGGER = undefined as unknown as string;
const BY_TRIGGER_NO = undefined as unknown as number;

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const orNull = (v: string) => (v === "" ? null : v);

function refresh(id: string) {
  revalidatePath(`/admin/quotes/${id}`);
  revalidatePath("/admin/quotes");
  revalidatePath("/account/quotes", "layout");
}

// ---------------------------------------------------------------------------
// Staff (admin only)
// ---------------------------------------------------------------------------

/** New draft, from an enquiry (first line filled from the answers) or for a customer. */
export async function createQuotation(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const enquiryId = str(formData, "enquiryId");
  let accountId = str(formData, "accountId");
  let lines: {
    description: string;
    details: string;
    quantity: number;
    unit: string;
    productId: string | null;
  }[] = [];

  if (enquiryId) {
    const { data: e } = await supabase
      .from("enquiries")
      .select("account_id, title, enquiry_type, product_id, specifications, form_snapshot, status")
      .eq("id", enquiryId)
      .maybeSingle();
    if (!e) redirect("/admin/enquiries");
    accountId = e.account_id;
    const spec = (e.specifications ?? {}) as Record<string, unknown>;
    const qty = Number(spec.quantity);
    lines =
      e.enquiry_type === "reorder"
        ? reorderItems(spec).map((i) => ({
            description: i.description,
            details: i.details,
            quantity: i.quantity,
            unit: i.unit,
            productId: i.productId,
          }))
        : [
            {
              description: e.title,
              details: answerRows(e.enquiry_type, e.form_snapshot, e.specifications)
                .filter(([label]) => !/^quantity/i.test(label))
                .map(([label, value]) => `${label}: ${value}`)
                .join("\n"),
              quantity: Number.isFinite(qty) && qty > 0 ? qty : 1,
              unit: "pcs",
              productId: e.product_id,
            },
          ];
  }
  if (!accountId) redirect("/admin/quotes");

  const { data: q, error } = await supabase
    .from("quotations")
    .insert({
      quotation_number: BY_TRIGGER,
      account_id: accountId,
      enquiry_id: enquiryId || null,
      currency: SUGGESTED_CURRENCY,
    })
    .select("id")
    .single();
  if (error || !q) throw new Error(friendlyError(error));

  if (lines.length) {
    await supabase.from("quotation_items").insert(
      lines.slice(0, 50).map((l, i) => ({
        quotation_id: q.id,
        line_no: i + 1,
        product_id: l.productId,
        description: l.description.slice(0, 1000),
        specifications: { details: l.details.slice(0, 4000) },
        quantity: l.quantity,
        unit: l.unit.slice(0, 20) || "pcs",
        unit_price: 0,
      })),
    );
  }
  refresh(q.id);
  redirect(`/admin/quotes/${q.id}`);
}

const HEADER_FIELDS = [
  "currency",
  "validUntil",
  "discount",
  "tax",
  "deposit",
  "turnaround",
  "terms",
  "customerNotes",
] as const;

export async function saveQuotationHeader(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const id = str(formData, "id");
  const values = formValues(formData, HEADER_FIELDS);
  const parsed = headerSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("quotations")
    .update({
      currency: d.currency,
      valid_until: orNull(d.validUntil),
      discount_amount: Number(d.discount),
      tax_amount: Number(d.tax),
      deposit_required_amount: Number(d.deposit),
      estimated_turnaround_note: orNull(d.turnaround),
      terms: orNull(d.terms),
      customer_notes: orNull(d.customerNotes),
    })
    .eq("id", id);
  if (error) return { ok: false, message: friendlyError(error), values };
  refresh(id);
  return { ok: true, message: "Details saved." };
}

const LINE_FIELDS = ["description", "details", "quantity", "unit", "unitPrice"] as const;

export async function saveLine(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const quotationId = str(formData, "quotationId");
  const lineId = str(formData, "lineId");
  const values = formValues(formData, LINE_FIELDS);
  const parsed = lineSchema.safeParse({
    ...values,
    requiresArtwork: formData.get("requiresArtwork") === "on",
  });
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const row = {
    description: d.description,
    specifications: d.details ? { details: d.details } : {},
    quantity: Number(d.quantity),
    unit: d.unit,
    unit_price: Number(d.unitPrice),
    requires_artwork: d.requiresArtwork,
  };
  const supabase = await createClient();
  let error;
  if (lineId) {
    ({ error } = await supabase
      .from("quotation_items")
      .update(row)
      .eq("id", lineId)
      .eq("quotation_id", quotationId));
  } else {
    const { data: last } = await supabase
      .from("quotation_items")
      .select("line_no")
      .eq("quotation_id", quotationId)
      .order("line_no", { ascending: false })
      .limit(1)
      .maybeSingle();
    ({ error } = await supabase
      .from("quotation_items")
      .insert({ ...row, quotation_id: quotationId, line_no: (last?.line_no ?? 0) + 1 }));
  }
  if (error) return { ok: false, message: friendlyError(error), values };
  refresh(quotationId);
  return { ok: true, message: lineId ? "Line saved." : "Line added." };
}

export async function deleteLine(formData: FormData) {
  await requireAdmin();
  const quotationId = str(formData, "quotationId");
  const supabase = await createClient();
  const { error } = await supabase
    .from("quotation_items")
    .delete()
    .eq("id", str(formData, "lineId"))
    .eq("quotation_id", quotationId);
  if (error) throw new Error(friendlyError(error));
  refresh(quotationId);
}

const COST_FIELDS = ["route", "partnerId", "unitCost", "notes"] as const;

/** Internal costs: admin only, never shown to customers (RLS allows admins only). */
export async function saveLineCost(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const quotationId = str(formData, "quotationId");
  const lineId = str(formData, "lineId");
  const values = formValues(formData, COST_FIELDS);
  const parsed = costSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("quotation_item_costs").upsert({
    quotation_item_id: lineId,
    production_route: d.route,
    partner_id: orNull(d.partnerId),
    unit_cost: d.unitCost === "" ? null : Number(d.unitCost),
    notes: orNull(d.notes),
  });
  if (error) return { ok: false, message: friendlyError(error), values };
  refresh(quotationId);
  return { ok: true, message: "Internal cost saved." };
}

export async function issueQuotation(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(formData, "id");
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("quotations")
    .select("total, account_id, quotation_number, quotation_items(unit_price)")
    .eq("id", id)
    .maybeSingle();
  if (!q) return { ok: false, message: "Quotation not found." };
  if (q.quotation_items.length && Number(q.total) <= 0) {
    return { ok: false, message: "The total is zero. Add prices before sending." };
  }
  const { error } = await supabase.from("quotations").update({ status: "issued" }).eq("id", id);
  if (error) return { ok: false, message: friendlyError(error) };
  emailAccount(supabase, q.account_id, {
    subject: `Your quotation ${q.quotation_number} is ready`,
    lines: [
      `Your quotation ${q.quotation_number} is ready. Please review it and accept or decline.`,
    ],
    path: `/account/quotes/${id}`,
  });
  refresh(id);
  return { ok: true, message: "Quotation sent to the customer." };
}

export async function deleteDraft(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("quotations").delete().eq("id", str(formData, "id"));
  if (error) throw new Error(friendlyError(error));
  revalidatePath("/admin/quotes");
  redirect("/admin/quotes?deleted=1");
}

export async function withdrawQuotation(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase
    .from("quotations")
    .update({ status: "withdrawn" })
    .eq("id", id)
    .eq("status", "issued");
  if (error) throw new Error(friendlyError(error));
  refresh(id);
}

/** A new draft revision copying the header, lines and internal costs. */
export async function reviseQuotation(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const supabase = await createClient();
  const { data: old } = await supabase
    .from("quotations")
    .select("*, quotation_items(*, quotation_item_costs(*))")
    .eq("id", id)
    .maybeSingle();
  if (!old) redirect("/admin/quotes");

  const { data: next, error } = await supabase
    .from("quotations")
    .insert({
      quotation_number: BY_TRIGGER,
      revision: BY_TRIGGER_NO,
      account_id: old.account_id,
      enquiry_id: old.enquiry_id,
      supersedes_id: old.id,
      currency: old.currency,
      discount_amount: old.discount_amount,
      tax_amount: old.tax_amount,
      deposit_required_amount: old.deposit_required_amount,
      estimated_turnaround_note: old.estimated_turnaround_note,
      terms: old.terms,
      customer_notes: old.customer_notes,
    })
    .select("id")
    .single();
  if (error || !next) throw new Error(friendlyError(error));

  for (const it of [...old.quotation_items].sort((a, b) => a.line_no - b.line_no)) {
    const { data: line, error: lineError } = await supabase
      .from("quotation_items")
      .insert({
        quotation_id: next.id,
        line_no: it.line_no,
        product_id: it.product_id,
        description: it.description,
        specifications: it.specifications,
        quantity: it.quantity,
        unit: it.unit,
        unit_price: it.unit_price,
        requires_artwork: it.requires_artwork,
      })
      .select("id")
      .single();
    if (lineError || !line) throw new Error(friendlyError(lineError));
    const c = it.quotation_item_costs;
    if (c) {
      await supabase.from("quotation_item_costs").insert({
        quotation_item_id: line.id,
        production_route: c.production_route,
        partner_id: c.partner_id,
        unit_cost: c.unit_cost,
        cost_breakdown: c.cost_breakdown,
        notes: c.notes,
      });
    }
  }
  refresh(id);
  redirect(`/admin/quotes/${next.id}`);
}

/** Admin accepts for a customer who agreed by phone or in person; a note is required. */
export async function acceptOnBehalf(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(formData, "id");
  const note = str(formData, "note");
  if (!note) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { note: "Say how the customer accepted (e.g. by phone, who, when)." },
    };
  }
  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("accept_quotation", {
    p_quotation_id: id,
    p_delivery_address_id: orNull(str(formData, "addressId")) ?? undefined,
    p_customer_po_reference: orNull(str(formData, "poReference")) ?? undefined,
    p_note: note,
  });
  if (error || !orderId) return { ok: false, message: friendlyError(error) };
  refresh(id);
  return { ok: true, message: "Accepted on the customer's behalf. The order has been created." };
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

export async function acceptQuotation(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAccount();
  const id = str(formData, "id");
  const poReference = str(formData, "poReference");
  if (poReference.length > 100) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { poReference: "Keep the reference under 100 characters." },
    };
  }
  if (formData.get("agree") !== "on") {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { agree: "Please confirm you accept the prices and terms." },
    };
  }
  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("accept_quotation", {
    p_quotation_id: id,
    p_delivery_address_id: orNull(str(formData, "addressId")) ?? undefined,
    p_customer_po_reference: orNull(poReference) ?? undefined,
  });
  if (error || !orderId) return { ok: false, message: friendlyError(error) };
  refresh(id);
  redirect(`/account/quotes/${id}?accepted=1`);
}

export async function declineQuotation(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAccount();
  const id = str(formData, "id");
  const reason = str(formData, "reason");
  if (reason.length > 2000) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { reason: "Keep this under 2,000 characters." },
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("decline_quotation", {
    p_quotation_id: id,
    p_reason: orNull(reason) ?? undefined,
  });
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(id);
  return { ok: true, message: "You declined this quotation. Thank you for letting us know." };
}
