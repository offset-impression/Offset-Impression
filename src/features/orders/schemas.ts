import type { BadgeTone } from "@/components/ui/badge";

export type OrderStatus =
  | "confirmed"
  | "in_production"
  | "quality_check"
  | "ready_for_dispatch"
  | "dispatched"
  | "delivered"
  | "completed"
  | "on_hold"
  | "cancelled";

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  confirmed: { label: "Confirmed", tone: "accent" },
  in_production: { label: "In production", tone: "info" },
  quality_check: { label: "Quality check", tone: "info" },
  ready_for_dispatch: { label: "Ready to dispatch", tone: "info" },
  dispatched: { label: "Dispatched", tone: "info" },
  delivered: { label: "Delivered", tone: "ok" },
  completed: { label: "Completed", tone: "ok" },
  on_hold: { label: "On hold", tone: "warn" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** The normal path, for the progress tracker. */
export const TRACK: OrderStatus[] = [
  "confirmed",
  "in_production",
  "quality_check",
  "ready_for_dispatch",
  "dispatched",
  "delivered",
  "completed",
];

/** Moves staff may try from each status. The database checks them again, with the gates. */
export function nextStatuses(status: OrderStatus, beforeHold: OrderStatus | null): OrderStatus[] {
  switch (status) {
    case "confirmed":
      return ["in_production", "on_hold", "cancelled"];
    case "in_production":
      return ["quality_check", "on_hold", "cancelled"];
    case "quality_check":
      return ["ready_for_dispatch", "in_production", "on_hold", "cancelled"];
    case "ready_for_dispatch":
      return ["dispatched", "on_hold", "cancelled"];
    case "dispatched":
      return ["delivered"];
    case "delivered":
      return ["completed"];
    case "on_hold":
      return beforeHold ? [beforeHold, "cancelled"] : ["cancelled"];
    default:
      return [];
  }
}

export const MOVE_LABEL: Partial<Record<OrderStatus, string>> = {
  in_production: "Start production",
  quality_check: "Send to quality check",
  ready_for_dispatch: "Mark ready to dispatch",
  dispatched: "Mark dispatched",
  delivered: "Mark delivered",
  completed: "Mark completed",
  on_hold: "Put on hold",
  cancelled: "Cancel order",
};

/** Artwork decisions are open while the order has not started production. */
export const artworkOpen = (status: string) => status === "confirmed" || status === "on_hold";
