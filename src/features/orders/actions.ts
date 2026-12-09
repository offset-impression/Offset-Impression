"use server";

import { revalidatePath } from "next/cache";

import { checkArtworkFile } from "@/features/enquiries/schemas";
import { safeFileName } from "@/features/quote-requests/schemas";
import type { ActionState } from "@/lib/action";
import { requireAdmin, requireStaff, requireUser } from "@/lib/auth/session";
import { emailAccount } from "@/lib/email/customer";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import { ORDER_STATUS, type OrderStatus } from "./schemas";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function refresh(orderId: string) {
  revalidatePath(`/account/orders/${orderId}`, "layout");
  revalidatePath("/account/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}

// ---------------------------------------------------------------------------
// Artwork on order items: the browser uploads to private storage, then we record it.
// Staff uploads are proofs (what the customer approves); customer uploads are files.
// ---------------------------------------------------------------------------

export async function prepareOrderArtwork(
  artworkId: string,
  file: { name: string; size: number },
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  await requireUser();
  const problem = checkArtworkFile(file);
  if (problem) return { ok: false, message: problem };
  const supabase = await createClient();
  const { data: a } = await supabase
    .from("artworks")
    .select("id, account_id, order_item_id")
    .eq("id", artworkId)
    .maybeSingle();
  if (!a?.order_item_id) return { ok: false, message: "Artwork not found." };
  return {
    ok: true,
    path: `${a.account_id}/${a.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`,
  };
}

export async function registerOrderArtwork(input: {
  artworkId: string;
  orderId: string;
  path: string;
  fileName: string;
  note: string;
}): Promise<{ ok: boolean; message?: string }> {
  const viewer = await requireUser();
  const note = input.note.trim();
  if (note.length > 2000) return { ok: false, message: "Keep the note under 2,000 characters." };
  const supabase = await createClient();
  const { error } = await supabase.from("artwork_versions").insert({
    artwork_id: input.artworkId,
    kind: viewer.staffRole ? "proof" : "customer_upload",
    storage_path: input.path,
    file_name: input.fileName.slice(0, 255),
    note: note || null,
    version_no: 0, // replaced by a database trigger
  });
  if (error) return { ok: false, message: friendlyError(error) };
  if (viewer.staffRole) {
    const { data: o } = await supabase
      .from("orders")
      .select("account_id, order_number")
      .eq("id", input.orderId)
      .maybeSingle();
    if (o)
      emailAccount(supabase, o.account_id, {
        subject: `A proof is ready to check (${o.order_number})`,
        lines: [
          `We have uploaded a proof for order ${o.order_number}.`,
          "Please check it and approve it or ask for changes. We print exactly what you approve.",
        ],
        path: `/account/orders/${input.orderId}`,
      });
  }
  refresh(input.orderId);
  return { ok: true };
}

/** Customer (owner or approver) approves a proof or asks for changes. */
export async function decideArtwork(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireUser();
  const orderId = str(formData, "orderId");
  const decision = str(formData, "decision") === "approved" ? "approved" : "changes_requested";
  const comment = str(formData, "comment");
  if (decision === "changes_requested" && !comment) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { comment: "Please describe the changes you need." },
    };
  }
  const onBehalf = formData.get("onBehalf") === "1";
  if (onBehalf) await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_artwork", {
    p_version_id: str(formData, "versionId"),
    p_decision: decision,
    p_comment: comment || undefined,
    p_on_behalf: onBehalf,
  });
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(orderId);
  return {
    ok: true,
    message: decision === "approved" ? "Proof approved." : "Thanks, we will send a new proof.",
  };
}

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

export async function changeOrderStatus(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const orderId = str(formData, "orderId");
  const to = str(formData, "to") as OrderStatus;
  if (!(to in ORDER_STATUS)) return { ok: false, message: "Unknown status." };
  const note = str(formData, "note");
  if ((to === "on_hold" || to === "cancelled") && !note) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { note: "Tell the customer why (they see this note)." },
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("transition_order_status", {
    p_order_id: orderId,
    p_to: to,
    p_note: note || undefined,
  });
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(orderId);
  return { ok: true, message: `Order is now: ${ORDER_STATUS[to].label}.` };
}

/** A message on the customer's order timeline. */
export async function postOrderUpdate(_: ActionState, formData: FormData): Promise<ActionState> {
  const viewer = await requireStaff();
  const orderId = str(formData, "orderId");
  const message = str(formData, "message");
  if (!message || message.length > 2000) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      fieldErrors: { message: "Write a message (up to 2,000 characters)." },
    };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("order_events")
    .insert({ order_id: orderId, event_type: "note", message, actor_id: viewer.userId });
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(orderId);
  return { ok: true, message: "Update posted. The customer can see it." };
}

export async function setDispatchDate(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const orderId = str(formData, "orderId");
  const date = str(formData, "date");
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: "Choose a date." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ estimated_dispatch_date: date || null })
    .eq("id", orderId);
  if (error) return { ok: false, message: friendlyError(error) };
  refresh(orderId);
  return { ok: true, message: "Estimated dispatch date saved." };
}
