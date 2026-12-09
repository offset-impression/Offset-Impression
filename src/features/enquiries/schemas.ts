import { z } from "zod";

import { ARTWORK_EXTENSIONS, fileExtension } from "@/features/quote-requests/schemas";

/** Placeholder limits until the business answers open question Q8 (bucket limit is 50 MB too). */
export const MAX_ENQUIRY_FILES = 10;
export const MAX_ENQUIRY_FILE_BYTES = 50 * 1024 * 1024;
export const ARTWORK_ACCEPT = ARTWORK_EXTENSIONS.map((e) => `.${e}`).join(",");
export const FILE_RULES_TEXT = `PDF, AI, EPS, CDR, PSD, SVG, PNG, JPG, WebP, TIFF or ZIP, up to 50 MB each, ${MAX_ENQUIRY_FILES} files at most.`;

export function checkArtworkFile(file: { name: string; size: number }) {
  if (!ARTWORK_EXTENSIONS.includes(fileExtension(file.name))) {
    return `"${file.name}" is not an accepted file type.`;
  }
  if (file.size <= 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_ENQUIRY_FILE_BYTES) return `"${file.name}" is larger than 50 MB.`;
  return null;
}

const today = () => new Date().toISOString().slice(0, 10);

/** Boxes every enquiry has, whatever the product. */
export const enquiryCommonSchema = z.object({
  requiredBy: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= today()),
      "Choose today or a later date.",
    )
    .optional(),
  deliveryAddressId: z.union([z.uuid(), z.literal("")]).optional(),
  notes: z.string().trim().max(5000, "Please keep notes under 5,000 characters.").optional(),
});

export const customRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give your request a short title.")
    .max(200, "Keep the title under 200 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Please describe what you need (at least a sentence).")
    .max(5000, "Please keep this under 5,000 characters."),
  quantity: z
    .string()
    .trim()
    .transform((v) => v.replace(/,/g, ""))
    .pipe(
      z.coerce
        .number<string>({ message: "Enter a quantity, e.g. 1000." })
        .int("Enter a whole number.")
        .positive("Enter a quantity, e.g. 1000.")
        .max(100_000_000, "Please check the quantity."),
    ),
});

export const ENQUIRY_STATUS = {
  submitted: { label: "Received", tone: "accent" },
  under_review: { label: "Being reviewed", tone: "info" },
  quoted: { label: "Quotation sent", tone: "ok" },
  closed: { label: "Closed", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
} as const;

export type EnquiryStatus = keyof typeof ENQUIRY_STATUS;

export const isOpen = (status: string) => status === "submitted" || status === "under_review";

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
