"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { safeFileName } from "@/features/quote-requests/schemas";
import { type ActionState, formValues, invalid } from "@/lib/action";
import { requireAccount, requireStaff, requireUser } from "@/lib/auth/session";
import { emailAccount } from "@/lib/email/customer";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";

import {
  SHIPMENT_STATUS,
  type ShipmentStatus,
  checkDeliveryProof,
  shipmentSchema,
} from "./schemas";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const orNull = (v: string) => (v === "" ? null : v);

function refresh(orderId: string) {
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin/dispatch");
  revalidatePath(`/account/orders/${orderId}`, "layout");
  revalidatePath("/account/orders");
}

const FIELDS = ["method", "carrier", "trackingRef", "trackingUrl", "note"] as const;

function shipmentRow(d: ReturnType<typeof shipmentSchema.parse>) {
  return {
    method: d.method,
    carrier_name: orNull(d.carrier),
    tracking_reference: orNull(d.trackingRef),
    tracking_url: orNull(d.trackingUrl),
    customer_note: orNull(d.note),
  };
}

export async function createShipment(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const orderId = str(formData, "orderId");
  const values = formValues(formData, FIELDS);
  const parsed = shipmentSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { error } = await supabase
    .from("shipments")
    .insert({ ...shipmentRow(parsed.data), order_id: orderId });
  if (error) return { ok: false, message: friendlyError(error), values };
  refresh(orderId);
  return { ok: true, message: "Shipment added." };
}

export async function saveShipment(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const id = str(formData, "shipmentId");
  const values = formValues(formData, FIELDS);
  const parsed = shipmentSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shipments")
    .update(shipmentRow(parsed.data))
    .eq("id", id)
    .select("order_id")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error), values };
  refresh(data.order_id);
  return { ok: true, message: "Shipment details saved." };
}

/** Delivery proofs live in the private "delivery-proofs" bucket under {account}/{shipment}/. */
export async function prepareDeliveryProof(
  shipmentId: string,
  file: { name: string; size: number },
): Promise<{ ok: true; path: string } | { ok: false; message: string }> {
  await requireStaff();
  const problem = checkDeliveryProof(file);
  if (problem) return { ok: false, message: problem };
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("shipments")
    .select("id, orders(account_id)")
    .eq("id", shipmentId)
    .maybeSingle();
  if (!s?.orders) return { ok: false, message: "Shipment not found." };
  return {
    ok: true,
    path: `${s.orders.account_id}/${s.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`,
  };
}

/**
 * Moves a shipment on. When the first shipment is dispatched the order moves to "Dispatched",
 * and when every shipment is delivered the order moves to "Delivered" (the database checks).
 */
export async function moveShipment(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff();
  const id = str(formData, "shipmentId");
  const to = str(formData, "to") as ShipmentStatus;
  if (!(to in SHIPMENT_STATUS)) return { ok: false, message: "Choose what happened." };
  const receivedBy = str(formData, "receivedBy").slice(0, 200);
  const proofPath = str(formData, "proofPath");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shipments")
    .update({
      status: to,
      ...(to === "delivered"
        ? { received_by_name: orNull(receivedBy), proof_storage_path: orNull(proofPath) }
        : {}),
    })
    .eq("id", id)
    .select("order_id, tracking_reference, carrier_name, orders(status, account_id, order_number)")
    .single();
  if (error || !data) return { ok: false, message: friendlyError(error) };

  let extra = "";
  const orderStatus = data.orders?.status;
  if (
    ["dispatched", "in_transit", "delivered"].includes(to) &&
    orderStatus === "ready_for_dispatch"
  ) {
    const { error: e } = await supabase.rpc("transition_order_status", {
      p_order_id: data.order_id,
      p_to: "dispatched",
    });
    if (!e) extra = " The order is now dispatched.";
  }
  if (to === "delivered") {
    const { error: e } = await supabase.rpc("transition_order_status", {
      p_order_id: data.order_id,
      p_to: "delivered",
    });
    if (!e) extra = " The order is now delivered.";
  }
  if (to === "dispatched" && data.orders)
    emailAccount(supabase, data.orders.account_id, {
      subject: `Your order ${data.orders.order_number} is on its way`,
      lines: [
        `Your order ${data.orders.order_number} has been dispatched.`,
        ...(data.tracking_reference
          ? [`Tracking: ${[data.carrier_name, data.tracking_reference].filter(Boolean).join(" ")}`]
          : []),
      ],
      path: `/account/orders/${data.order_id}`,
    });
  refresh(data.order_id);
  return { ok: true, message: `Shipment: ${SHIPMENT_STATUS[to].label}.${extra}` };
}

/** Signed link to a delivery proof, for staff or members of the customer's account (RLS). */
export async function deliveryProofUrl(shipmentId: string) {
  await requireUser();
  const supabase = await createClient();
  const { data: s } = await supabase
    .from("shipments")
    .select("proof_storage_path")
    .eq("id", shipmentId)
    .maybeSingle();
  if (!s?.proof_storage_path) return null;
  const { data } = await supabase.storage
    .from("delivery-proofs")
    .createSignedUrl(s.proof_storage_path, 300);
  return data?.signedUrl ?? null;
}

/** Customer: start a new enquiry with the same items as a delivered order. */
export async function reorder(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAccount("/account/orders");
  const orderId = str(formData, "orderId");
  const notes = str(formData, "notes").slice(0, 4000);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_reorder_enquiry", {
    p_order_id: orderId,
    p_notes: notes || undefined,
  });
  if (error || !data) return { ok: false, message: friendlyError(error) };
  revalidatePath("/account/enquiries");
  revalidatePath("/admin/enquiries");
  redirect(`/account/enquiries/${data}?sent=1`);
}
