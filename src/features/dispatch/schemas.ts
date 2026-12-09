import { z } from "zod";

import type { BadgeTone } from "@/components/ui/badge";

export type ShipmentStatus =
  "preparing" | "dispatched" | "in_transit" | "delivered" | "failed" | "returned";

export const SHIPMENT_STATUS: Record<ShipmentStatus, { label: string; tone: BadgeTone }> = {
  preparing: { label: "Being packed", tone: "neutral" },
  dispatched: { label: "Dispatched", tone: "info" },
  in_transit: { label: "On the way", tone: "info" },
  delivered: { label: "Delivered", tone: "ok" },
  failed: { label: "Delivery failed", tone: "danger" },
  returned: { label: "Returned", tone: "warn" },
};

/** Next steps a shipment can take (the database checks them again). */
export const SHIPMENT_MOVES: Record<ShipmentStatus, ShipmentStatus[]> = {
  preparing: ["dispatched", "failed"],
  dispatched: ["in_transit", "delivered", "failed", "returned"],
  in_transit: ["delivered", "failed", "returned"],
  failed: ["dispatched"],
  delivered: [],
  returned: [],
};

export const MOVE_TEXT: Record<ShipmentStatus, string> = {
  preparing: "Being packed",
  dispatched: "Mark dispatched",
  in_transit: "Mark on the way",
  delivered: "Mark delivered",
  failed: "Delivery failed",
  returned: "Returned to us",
};

export const DELIVERY_METHOD = {
  courier: "Courier",
  company_vehicle: "Our vehicle",
  customer_pickup: "Collected by the customer",
  other: "Other",
} as const;
export type DeliveryMethod = keyof typeof DELIVERY_METHOD;

export const shipmentSchema = z.object({
  method: z.enum(Object.keys(DELIVERY_METHOD) as [DeliveryMethod, ...DeliveryMethod[]]),
  carrier: z.string().trim().max(120, "Keep this under 120 characters."),
  trackingRef: z.string().trim().max(120, "Keep this under 120 characters."),
  trackingUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Enter a link starting with https://"),
  note: z.string().trim().max(2000, "Keep the note under 2,000 characters."),
});

export const DELIVERY_PROOF_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

export function checkDeliveryProof(file: { name: string; size: number }) {
  if (file.size > 10 * 1024 * 1024) return `${file.name} is over 10 MB.`;
  if (!/\.(pdf|jpe?g|png|webp)$/i.test(file.name)) return "Use a PDF, JPG, PNG or WebP file.";
  return null;
}
