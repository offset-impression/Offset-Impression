"use server";

import { revalidatePath } from "next/cache";

import { safeFileName } from "@/features/quote-requests/schemas";
import { type ActionState, formValues, invalid } from "@/lib/action";
import { requireAdmin, requireUser } from "@/lib/auth/session";
import { emailAccount } from "@/lib/email/customer";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import {
  CUSTOMER_METHODS,
  STAFF_METHODS,
  bankSchema,
  checkProofFile,
  paymentSchema,
} from "./schemas";

/** Set by database triggers; the generated insert types still ask for them. */
const BY_TRIGGER = undefined as unknown as string;
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function refresh(orderId: string) {
  revalidatePath(`/account/orders/${orderId}`);
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
}

export async function prepareProof(
  orderId: string,
  file: { name: string; size: number },
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  await requireUser();
  const problem = checkProofFile(file);
  if (problem) return { ok: false, message: problem };
  const supabase = await createClient();
  const { data: o } = await supabase
    .from("orders")
    .select("id, account_id")
    .eq("id", orderId)
    .maybeSingle();
  if (!o) return { ok: false, message: "Order not found." };
  return {
    ok: true,
    path: `${o.account_id}/${o.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`,
  };
}

const FIELDS = ["amount", "method", "reference", "paidOn", "note"] as const;

/**
 * Customer reports a payment (always "being checked" until an admin verifies it), or an
 * admin records one they have already confirmed. A receipt is evidence, not confirmation.
 */
export async function reportPayment(_: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireUser();
  const byAdmin = viewer.staffRole === "admin";
  const orderId = str(formData, "orderId");
  const values = formValues(formData, FIELDS);
  const parsed = paymentSchema(byAdmin ? STAFF_METHODS : CUSTOMER_METHODS).safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const proofPath = str(formData, "proofPath");
  const supabase = await createClient();
  const { error } = await supabase.from("payments").insert({
    order_id: orderId,
    account_id: BY_TRIGGER,
    currency: BY_TRIGGER,
    amount: Number(d.amount),
    method: d.method as (typeof STAFF_METHODS)[number],
    reference: d.reference || null,
    paid_on: d.paidOn || null,
    customer_note: d.note || null,
    proof_storage_path: proofPath || null,
    status: byAdmin ? "verified" : "pending_verification",
  });
  if (error) return { ok: false, message: friendlyError(error), values };
  refresh(orderId);
  return {
    ok: true,
    message: byAdmin
      ? "Payment recorded as received."
      : `Thank you. We will check your payment of ${Number(d.amount).toLocaleString("en-PK")} and confirm it here.`,
  };
}

export async function proofUrl(paymentId: string) {
  await requireUser();
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("payments")
    .select("proof_storage_path")
    .eq("id", paymentId)
    .maybeSingle();
  if (!p?.proof_storage_path) return null;
  const { data } = await supabase.storage
    .from("payment-proofs")
    .createSignedUrl(p.proof_storage_path, 300);
  return data?.signedUrl ?? null;
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export async function verifyPayment(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { data: p, error } = await supabase
    .from("payments")
    .update({ status: "verified" })
    .eq("id", str(formData, "paymentId"))
    .eq("status", "pending_verification")
    .select("account_id, orders(order_number)")
    .maybeSingle();
  if (error) throw new Error(friendlyError(error));
  if (p)
    emailAccount(supabase, p.account_id, {
      subject: `Payment received (${p.orders?.order_number ?? "your order"})`,
      lines: [`We have checked and received your payment for order ${p.orders?.order_number}.`],
      path: `/account/orders/${str(formData, "orderId")}`,
    });
  refresh(str(formData, "orderId"));
}

export async function rejectPayment(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const reason = str(formData, "reason");
  if (!reason || reason.length > 2000) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { reason: "Tell the customer why (they see this)." },
    };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("payments")
    .update({ status: "rejected", rejection_reason: reason })
    .eq("id", str(formData, "paymentId"))
    .eq("status", "pending_verification");
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(str(formData, "orderId"));
  return { ok: true, message: "Payment marked as not received." };
}

export async function refundPayment(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase
    .from("payments")
    .update({ status: "refunded" })
    .eq("id", str(formData, "paymentId"))
    .eq("status", "verified");
  if (error) throw new Error(friendlyError(error));
  refresh(str(formData, "orderId"));
}

export async function authorizePayment(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const orderId = str(formData, "orderId");
  const basis = str(formData, "basis");
  if (!["deposit_received", "paid_in_full", "credit_terms"].includes(basis)) {
    return { ok: false, message: "Choose what the confirmation is based on." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("authorize_order_payment", {
    p_order_id: orderId,
    p_basis: basis as "deposit_received" | "paid_in_full" | "credit_terms",
    p_note: str(formData, "note") || undefined,
  });
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(orderId);
  return { ok: true, message: "Payment confirmed for production." };
}

export async function revokeAuthorization(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const orderId = str(formData, "orderId");
  const reason = str(formData, "reason");
  if (!reason) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { reason: "A reason is required (the customer sees it)." },
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_payment_authorization", {
    p_order_id: orderId,
    p_reason: reason,
  });
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(orderId);
  return { ok: true, message: "Payment confirmation withdrawn." };
}

const BANK_FIELDS = ["bankName", "accountTitle", "accountNumber", "iban", "instructions"] as const;

export async function savePaymentSettings(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const values = formValues(formData, BANK_FIELDS);
  const parsed = bankSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("payment_settings")
    .update({
      bank_name: d.bankName || null,
      account_title: d.accountTitle || null,
      account_number: d.accountNumber || null,
      iban: d.iban || null,
      instructions: d.instructions || null,
    })
    .eq("id", true);
  if (error) return { ok: false, message: friendlyError(error), values };
  revalidatePath("/admin/settings");
  revalidatePath("/account/orders", "layout");
  return { ok: true, message: "Bank details saved." };
}
