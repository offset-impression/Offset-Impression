import { paymentSummary } from "@/features/payments/schemas";

import { artworkOpen } from "./schemas";

/** Order columns needed by orderStep(). */
export const NEXT_STEP_COLUMNS =
  "id, status, total, deposit_required_amount, artwork_approved_at, payment_authorized_at, order_items(requires_artwork, approved_artwork_version_id, artworks(artwork_versions(id, version_no, kind)), artwork_approvals(artwork_version_id)), payments(amount, status)";

type StepOrder = {
  status: string;
  total: number;
  deposit_required_amount: number;
  artwork_approved_at: string | null;
  payment_authorized_at: string | null;
  order_items: {
    requires_artwork: boolean;
    approved_artwork_version_id: string | null;
    artworks: { artwork_versions: { id: string; version_no: number; kind: string }[] } | null;
    artwork_approvals: { artwork_version_id: string }[];
  }[];
  payments: { amount: number; status: string }[];
};

export type OrderStep =
  "approve_proof" | "pay" | "payment_check" | "proof_preparing" | "waiting_production" | "none";

export const STEP_LABEL: Record<OrderStep, string> = {
  approve_proof: "Check and approve the proof",
  pay: "Payment",
  payment_check: "We are checking your payment",
  proof_preparing: "We are preparing your proof",
  waiting_production: "Waiting to start production",
  none: "—",
};

/** The latest file on the item is a proof nobody has decided on yet. */
function proofWaiting(item: StepOrder["order_items"][number]) {
  if (!item.requires_artwork) return false;
  const latest = [...(item.artworks?.artwork_versions ?? [])].sort(
    (a, b) => b.version_no - a.version_no,
  )[0];
  return (
    latest?.kind === "proof" &&
    !item.artwork_approvals.some((d) => d.artwork_version_id === latest.id)
  );
}

export const needsProofDecision = (o: StepOrder) =>
  artworkOpen(o.status) && o.order_items.some(proofWaiting);

/** What the customer still has to send before production: the deposit, or the total without one. */
export function paymentDue(o: StepOrder) {
  if (!artworkOpen(o.status) || o.payment_authorized_at) return 0;
  const s = paymentSummary(o, o.payments);
  const required = o.deposit_required_amount > 0 ? s.depositDue : s.balance;
  return Math.max(Math.round((required - s.pending) * 100) / 100, 0);
}

/** The one thing to show next to an order: the customer's own steps come first. */
export function orderStep(o: StepOrder): OrderStep {
  if (!artworkOpen(o.status)) return "none";
  if (needsProofDecision(o)) return "approve_proof";
  if (paymentDue(o) > 0) return "pay";
  if (!o.artwork_approved_at && o.order_items.some((i) => i.requires_artwork))
    return "proof_preparing";
  if (!o.payment_authorized_at) return "payment_check";
  return "waiting_production";
}
