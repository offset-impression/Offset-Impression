import { z } from "zod";

import type { BadgeTone } from "@/components/ui/badge";
import { todayInKarachi } from "@/lib/format";

export type QuoteStatus =
  "draft" | "issued" | "accepted" | "declined" | "expired" | "superseded" | "withdrawn";

/** What customers and staff see. "Issued" past its validity date shows as expired. */
export const QUOTE_STATUS: Record<QuoteStatus, { label: string; staff: string; tone: BadgeTone }> =
  {
    draft: { label: "Draft", staff: "Draft (customer cannot see it)", tone: "neutral" },
    issued: {
      label: "Waiting for your reply",
      staff: "Sent, waiting for the customer",
      tone: "accent",
    },
    accepted: { label: "Accepted", staff: "Accepted", tone: "ok" },
    declined: { label: "Declined", staff: "Declined", tone: "neutral" },
    expired: { label: "Expired", staff: "Expired", tone: "warn" },
    superseded: {
      label: "Replaced by a newer version",
      staff: "Replaced by a revision",
      tone: "neutral",
    },
    withdrawn: { label: "Withdrawn", staff: "Withdrawn", tone: "neutral" },
  };

export function effectiveStatus(q: {
  status: QuoteStatus;
  valid_until: string | null;
}): QuoteStatus {
  if (q.status === "issued" && q.valid_until && q.valid_until < todayInKarachi()) return "expired";
  return q.status;
}

/** Placeholder until the business confirms its currency (open question Q1). */
export const SUGGESTED_CURRENCY = "PKR";

const amount = (label: string, decimals: number) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/,/g, ""))
    .refine((v) => v === "" || new RegExp(`^\\d{1,10}(\\.\\d{1,${decimals}})?$`).test(v), {
      message: `Enter ${label} as a number, up to ${decimals} decimal places.`,
    });

const money = (label: string) => amount(label, 2).transform((v) => v || "0");

export const headerSchema = z
  .object({
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. PKR."),
    validUntil: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Choose a date."),
    discount: money("the discount"),
    tax: money("the tax"),
    deposit: money("the deposit"),
    turnaround: z.string().trim().max(500, "Keep this under 500 characters."),
    terms: z.string().trim().max(10000, "Keep the terms under 10,000 characters."),
    customerNotes: z.string().trim().max(5000, "Keep this under 5,000 characters."),
  })
  .strict();

export const lineSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Describe the item.")
    .max(1000, "Keep this under 1,000 characters."),
  details: z.string().trim().max(4000, "Keep the details under 4,000 characters."),
  quantity: amount("the quantity", 3).refine((v) => v !== "" && Number(v) > 0, {
    message: "Enter a quantity above zero.",
  }),
  unit: z.string().trim().min(1, "Enter a unit, e.g. pcs.").max(20, "Keep the unit short."),
  unitPrice: amount("the unit price", 4).refine((v) => v !== "", {
    message: "Enter a unit price.",
  }),
  requiresArtwork: z.boolean(),
});

export const costSchema = z
  .object({
    route: z.enum(["in_house", "partner"]),
    partnerId: z.string().trim(),
    unitCost: amount("the unit cost", 4),
    notes: z.string().trim().max(4000, "Keep the notes under 4,000 characters."),
  })
  .refine((c) => c.route === "partner" || c.partnerId === "", {
    path: ["partnerId"],
    message: "Only partner work has a partner.",
  });

/** Line details are stored as {"details": "..."}; enquiry answers become readable lines. */
export function detailsText(specifications: unknown): string {
  if (!specifications || typeof specifications !== "object") return "";
  const s = specifications as Record<string, unknown>;
  if (typeof s.details === "string") return s.details;
  return "";
}

/** Plain arithmetic for admin-only margin display (not used for any stored amount). */
export function margin(quantity: number, unitPrice: number, unitCost: number | null) {
  if (unitCost === null) return null;
  const revenue = quantity * unitPrice;
  const cost = quantity * unitCost;
  return {
    amount: revenue - cost,
    percent: revenue > 0 ? ((revenue - cost) / revenue) * 100 : null,
  };
}
