import type { BadgeTone } from "@/components/ui/badge";

/**
 * Customer-facing progress steps, from first enquiry to completion.
 * Steps 1–3 come from the enquiry/quotation; the rest from the order status.
 */
export const TRACKER_STEPS = [
  { key: "enquiry_received", label: "Enquiry received" },
  { key: "quotation_prepared", label: "Quotation prepared" },
  { key: "awaiting_approval", label: "Awaiting your approval" },
  { key: "awaiting_advance", label: "Awaiting advance payment" },
  { key: "confirmed", label: "Order confirmed" },
  { key: "artwork_approval", label: "Artwork approval" },
  { key: "in_production", label: "Production started" },
  { key: "quality_check", label: "Quality check" },
  { key: "ready_for_dispatch", label: "Ready for dispatch" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
  { key: "completed", label: "Completed" },
] as const;

export type TrackerStepKey = (typeof TRACKER_STEPS)[number]["key"];

export const ORDER_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  awaiting_advance: { label: "Awaiting advance", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "info" },
  artwork_approval: { label: "Artwork approval", tone: "warn" },
  in_production: { label: "In production", tone: "accent" },
  quality_check: { label: "Quality check", tone: "accent" },
  ready_for_dispatch: { label: "Ready for dispatch", tone: "info" },
  dispatched: { label: "Dispatched", tone: "info" },
  delivered: { label: "Delivered", tone: "ok" },
  completed: { label: "Completed", tone: "ok" },
  on_hold: { label: "On hold", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const QUOTATION_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending_approval: { label: "Needs approval", tone: "warn" },
  sent: { label: "Sent", tone: "info" },
  accepted: { label: "Accepted", tone: "ok" },
  rejected: { label: "Declined", tone: "danger" },
  expired: { label: "Expired", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const PAYMENT_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  submitted: { label: "Awaiting verification", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "ok" },
  rejected: { label: "Not accepted", tone: "danger" },
};
