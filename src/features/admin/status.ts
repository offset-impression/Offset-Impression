import type { BadgeTone } from "@/components/ui/badge";

export const QUOTE_REQUEST_STATUSES = ["new", "contacted", "converted", "closed", "spam"] as const;

export const QR_TONE: Record<string, BadgeTone> = {
  new: "accent",
  contacted: "info",
  converted: "ok",
  closed: "neutral",
  spam: "danger",
};
