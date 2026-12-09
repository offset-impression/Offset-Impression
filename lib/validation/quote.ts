import { z } from "zod";
import type { EnquiryType } from "@/lib/catalogue/types";

export const ENQUIRY_TYPES = ["garment_labels", "hang_tags", "packaging_box", "perfume_packaging", "pharma_packaging", "other"] as const satisfies readonly EnquiryType[];

export const PRODUCT_TYPE_OPTIONS: { value: EnquiryType; label: string; hint: string }[] = [
  { value: "garment_labels", label: "Garment labels", hint: "Woven or printed labels" },
  { value: "hang_tags", label: "Hang tags & clothing tags", hint: "Card tags for garments" },
  { value: "packaging_box", label: "Packaging box", hint: "Product or custom boxes" },
  { value: "perfume_packaging", label: "Perfume packaging", hint: "Boxes for fragrances" },
  { value: "pharma_packaging", label: "Medical / pharma packaging", hint: "Cartons and boxes" },
  { value: "other", label: "Something else", hint: "Other printing or packaging" },
];

export type SpecField = {
  name: string;
  label: string;
  kind: "text" | "choice" | "longtext";
  options?: string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
};

const boxFields: SpecField[] = [
  { name: "boxSize", label: "Box size", kind: "text", placeholder: "Length × width × height, e.g. 120 × 60 × 40 mm", hint: "Inside dimensions if you know them." },
  { name: "material", label: "Material", kind: "text", placeholder: "e.g. card type or thickness, or “not sure”" },
  { name: "printing", label: "Printing", kind: "text", placeholder: "e.g. full colour outside, one colour inside" },
  { name: "finishing", label: "Finishing", kind: "text", placeholder: "e.g. matt lamination, foil, window" },
];

/** The questions asked for each product type. Shared by the form and the server. */
export const SPEC_FIELDS: Record<EnquiryType, SpecField[]> = {
  garment_labels: [
    { name: "labelType", label: "Label type", kind: "choice", options: ["Woven", "Printed", "Not sure"] },
    { name: "labelSize", label: "Label size", kind: "text", placeholder: "Width × height, e.g. 50 × 20 mm" },
    { name: "material", label: "Material", kind: "text", placeholder: "e.g. satin, cotton, or “not sure”" },
    { name: "colours", label: "Colours", kind: "text", placeholder: "Number of colours, or describe" },
  ],
  hang_tags: [
    { name: "tagSize", label: "Tag size", kind: "text", placeholder: "Width × height, e.g. 50 × 90 mm" },
    { name: "material", label: "Card / paper", kind: "text", placeholder: "e.g. thick card, kraft, or “not sure”" },
    { name: "printSides", label: "Printed on", kind: "choice", options: ["One side", "Both sides", "Not sure"] },
    { name: "finishing", label: "Finishing", kind: "text", placeholder: "e.g. lamination, string, eyelet, foil" },
  ],
  packaging_box: boxFields,
  perfume_packaging: boxFields,
  pharma_packaging: boxFields,
  other: [
    { name: "description", label: "What do you need?", kind: "longtext", placeholder: "Describe the item, size, material and any printing.", required: true },
  ],
};

export const ARTWORK_EXTENSIONS = ["pdf", "ai", "eps", "cdr", "psd", "svg", "png", "jpg", "jpeg", "webp", "tif", "tiff", "zip"];
export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

export function fileExtension(name: string) {
  const m = /\.([a-z0-9]{1,5})$/i.exec(name);
  return m ? m[1].toLowerCase() : "";
}

export function safeFileName(name: string) {
  const ext = fileExtension(name);
  const base = name.replace(/\.[^.]*$/, "").normalize("NFKD").replace(/[^a-zA-Z0-9-_ ]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "file";
  return ext ? `${base}.${ext}` : base;
}

const fileMeta = z.object({
  name: z.string().min(1).max(255).refine((n) => ARTWORK_EXTENSIONS.includes(fileExtension(n)), "This file type is not accepted."),
  size: z.number().int().positive().max(MAX_FILE_BYTES, "Files must be 25 MB or smaller."),
  type: z.string().max(120),
});
export type FileMeta = z.infer<typeof fileMeta>;

const optionalText = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`).optional().or(z.literal(""));

export const quoteSchema = z
  .object({
    productType: z.enum(ENQUIRY_TYPES, { message: "Please choose what you need." }),
    productSlug: z.string().max(120).regex(/^[a-z0-9-]*$/).optional().or(z.literal("")),
    specs: z.record(z.string(), z.string().trim().max(1000)).default({}),
    quantity: z
      .string()
      .trim()
      .regex(/^[0-9][0-9,\s]*$/, "Please enter a number, e.g. 5000.")
      .transform((v) => Number(v.replace(/[,\s]/g, "")))
      .refine((n) => n > 0 && n <= 100_000_000, "Please enter a realistic quantity."),
    deadline: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
    deliveryCity: optionalText(100),
    notes: optionalText(3000),
    contactName: z.string().trim().min(2, "Please enter your name.").max(200),
    companyName: optionalText(200),
    phone: z.string().trim().min(7, "Please enter a phone or WhatsApp number.").max(40).regex(/^[+0-9 ()-]+$/, "Use digits, spaces and + only."),
    email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(320).optional().or(z.literal("")),
    city: optionalText(100),
    country: z.string().length(2).default("PK"),
    files: z.array(fileMeta).max(MAX_FILES, `You can attach up to ${MAX_FILES} files.`).default([]),
  })
  .superRefine((v, ctx) => {
    const fields = SPEC_FIELDS[v.productType];
    for (const f of fields) {
      const value = v.specs[f.name];
      if (f.required && !value) ctx.addIssue({ code: "custom", path: [`spec_${f.name}`], message: "Please describe what you need." });
      if (value && f.kind === "choice" && !f.options?.includes(value)) ctx.addIssue({ code: "custom", path: [`spec_${f.name}`], message: "Please choose an option." });
      if (value && f.kind !== "longtext" && value.length > 300) ctx.addIssue({ code: "custom", path: [`spec_${f.name}`], message: "Please keep this shorter." });
    }
  });

export type QuoteInput = z.input<typeof quoteSchema>;
export type QuoteData = z.output<typeof quoteSchema>;

/** Which form step each field belongs to (to show errors on the right step). */
export const STEP_OF_FIELD = (field: string): 1 | 2 | 3 => {
  if (field === "productType") return 1;
  if (["contactName", "companyName", "phone", "email", "city", "country"].includes(field)) return 3;
  return 2;
};

export const COUNTRIES = [
  ["PK", "Pakistan"], ["AE", "United Arab Emirates"], ["SA", "Saudi Arabia"], ["QA", "Qatar"], ["OM", "Oman"],
  ["GB", "United Kingdom"], ["US", "United States"], ["CA", "Canada"], ["ZZ", "Other"],
] as const;
