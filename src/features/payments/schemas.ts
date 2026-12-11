import { z } from "zod";

import type { BadgeTone } from "@/components/ui/badge";
import { todayInKarachi } from "@/lib/format";

export const PAYMENT_STATUS: Record<string, { label: string; staff: string; tone: BadgeTone }> = {
  pending_verification: { label: "Being checked", staff: "To verify", tone: "accent" },
  verified: { label: "Received", staff: "Verified", tone: "ok" },
  rejected: { label: "Not received", staff: "Rejected", tone: "danger" },
  refunded: { label: "Refunded", staff: "Refunded", tone: "neutral" },
};

export const METHOD_LABEL: Record<string, string> = {
  bank_transfer: "JazzCash / bank transfer",
  cash: "Cash",
  cheque: "Cheque",
  card: "Card",
  online_gateway: "Online payment",
  other: "Other",
};

/** What customers may report. Card and online payments are confirmed by staff only. */
export const CUSTOMER_METHODS = ["bank_transfer", "cash", "cheque", "other"] as const;
export const STAFF_METHODS = [...CUSTOMER_METHODS, "card", "online_gateway"] as const;

export const PROOF_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
export const MAX_PROOF_BYTES = 10 * 1024 * 1024;
export const PROOF_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

export function checkProofFile(f: { name: string; size: number; type?: string }) {
  if (f.size > MAX_PROOF_BYTES) return "The receipt must be 10 MB or smaller.";
  if (!/\.(pdf|jpe?g|png|webp)$/i.test(f.name)) return "Use a PDF or a photo (JPG, PNG or WebP).";
  return null;
}

const amount = z
  .string()
  .trim()
  .transform((v) => v.replace(/,/g, ""))
  .refine((v) => /^\d{1,10}(\.\d{1,2})?$/.test(v) && Number(v) > 0, {
    message: "Enter the amount paid, e.g. 25000.",
  });

export const paymentSchema = (methods: readonly string[]) =>
  z.object({
    amount,
    method: z.string().refine((m) => methods.includes(m), { message: "Choose how you paid." }),
    reference: z.string().trim().max(120, "Keep the reference under 120 characters."),
    paidOn: z
      .string()
      .trim()
      .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v <= todayInKarachi()), {
        message: "Choose a date that is not in the future.",
      }),
    note: z.string().trim().max(2000, "Keep the note under 2,000 characters."),
  });

export const bankSchema = z.object({
  bankName: z.string().trim().max(200),
  accountTitle: z.string().trim().max(200),
  accountNumber: z.string().trim().max(64),
  iban: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-Z]{2}[0-9]{2}[A-Z0-9 ]{10,40}$/.test(v), {
      message: "That does not look like an IBAN (e.g. PK36SCBL0000001123456702).",
    }),
  instructions: z.string().trim().max(2000),
});

/** Sum of verified payments, and what is still to pay. Amounts in the order currency. */
export function paymentSummary(
  order: { total: number; deposit_required_amount: number },
  payments: { amount: number; status: string }[],
) {
  const paid = payments.filter((p) => p.status === "verified").reduce((n, p) => n + p.amount, 0);
  const pending = payments
    .filter((p) => p.status === "pending_verification")
    .reduce((n, p) => n + p.amount, 0);
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    paid: round(paid),
    pending: round(pending),
    balance: round(Math.max(order.total - paid, 0)),
    depositDue: round(Math.max(order.deposit_required_amount - paid, 0)),
  };
}
