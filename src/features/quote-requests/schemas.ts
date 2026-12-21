import { z } from "zod";

/**
 * Website quote requests from visitors without an account (table public.quote_requests).
 * The same schema validates in the browser and again on the server; the database checks
 * the request type, lengths and formats a third time.
 *
 * The questions below only ask the customer to describe their job. They do not state
 * what OFFSET IMPRESSION can produce: no materials, finishes or sizes are offered as options
 * except the garment label types listed in docs/01 CAT-1.
 */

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
  {
    name: "size",
    label: "Box size",
    kind: "text",
    placeholder: "Length × width × height, e.g. 120 × 60 × 40 mm",
    hint: "Inside dimensions if you know them.",
  },
  {
    name: "material",
    label: "Material",
    kind: "text",
    placeholder: "Card type or thickness, or “not sure”",
  },
  { name: "printing", label: "Printing", kind: "text", placeholder: "e.g. full colour outside" },
  {
    name: "finishing",
    label: "Finishing",
    kind: "text",
    placeholder: "Describe any finish you have in mind",
  },
];

const genericFields: SpecField[] = [
  {
    name: "item",
    label: "What is the item?",
    kind: "text",
    placeholder: "e.g. brochure, letterhead, catalogue",
  },
  { name: "size", label: "Size", kind: "text", placeholder: "e.g. A4, or width × height" },
  {
    name: "material",
    label: "Paper / material",
    kind: "text",
    placeholder: "Describe it, or “not sure”",
  },
  { name: "printing", label: "Printing", kind: "text", placeholder: "Colours, one or both sides" },
];

export const OTHER_TYPE = "other";

/** Questions per request type (service category slug). Unknown categories get generic questions. */
const SPEC_FIELDS: Record<string, SpecField[]> = {
  "packaging-studio": boxFields,
  "medical-pharmaceutical-cartons": boxFields,
  "commercial-print-studio": genericFields,
  "panaflex-printing": [
    { name: "size", label: "Size", kind: "text", placeholder: "Width × height, e.g. 10 × 4 ft" },
    {
      name: "placement",
      label: "Where will it be used?",
      kind: "choice",
      options: ["Indoor", "Outdoor", "Not sure"],
    },
    {
      name: "details",
      label: "Other details",
      kind: "text",
      placeholder: "Anything we should know",
    },
  ],
  "garment-labels": [
    {
      name: "labelType",
      label: "Label type",
      kind: "choice",
      options: ["Woven", "Taffeta", "Printed", "Specialty", "Not sure"],
    },
    {
      name: "size",
      label: "Label size",
      kind: "text",
      placeholder: "Width × height, e.g. 50 × 20 mm",
    },
    {
      name: "colours",
      label: "Colours",
      kind: "text",
      placeholder: "Number of colours, or describe",
    },
  ],
  "sticker-product-labels": [
    { name: "size", label: "Size", kind: "text", placeholder: "Width × height, e.g. 60 × 40 mm" },
    { name: "shape", label: "Shape", kind: "text", placeholder: "e.g. round, rectangle, custom" },
    {
      name: "material",
      label: "Material",
      kind: "text",
      placeholder: "Describe it, or “not sure”",
    },
    {
      name: "finishing",
      label: "Finishing",
      kind: "text",
      placeholder: "Describe any finish you have in mind",
    },
  ],
  [OTHER_TYPE]: [
    {
      name: "description",
      label: "What do you need?",
      kind: "longtext",
      placeholder: "Describe the item, size, material and any printing.",
      required: true,
    },
  ],
};

export function specFieldsFor(requestType: string): SpecField[] {
  return SPEC_FIELDS[requestType] ?? genericFields;
}

export const ARTWORK_EXTENSIONS = [
  "pdf",
  "ai",
  "eps",
  "cdr",
  "psd",
  "svg",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "tif",
  "tiff",
  "zip",
];
/** Placeholder limits until the business answers open question Q8 (also set on the storage bucket). */
export const MAX_FILES = 3;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const FILES_BUCKET = "quote-request-files";

export function fileExtension(name: string) {
  const match = /\.([a-z0-9]{1,5})$/i.exec(name);
  return match ? match[1].toLowerCase() : "";
}

/** A storage-safe file name that keeps the extension, e.g. "My Logo (v2).ai" → "My-Logo-v2.ai". */
export function safeFileName(name: string) {
  const ext = fileExtension(name);
  const base =
    name
      .replace(/\.[^.]*$/, "")
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9-_ ]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "file";
  return ext ? `${base}.${ext}` : base;
}

const fileMeta = z.object({
  name: z
    .string()
    .min(1)
    .max(255)
    .refine(
      (n) => ARTWORK_EXTENSIONS.includes(fileExtension(n)),
      "This file type is not accepted.",
    ),
  size: z.number().int().positive().max(MAX_FILE_BYTES, "Files must be 25 MB or smaller."),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .or(z.literal(""));

/** "How did you hear about us?" answers. Values match the database check constraint. */
export const LEAD_SOURCES = [
  ["google", "Google search"],
  ["google_maps", "Google Maps"],
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["whatsapp", "WhatsApp"],
  ["referral", "A friend or another business"],
  ["existing_customer", "I'm an existing customer"],
  ["other", "Other"],
] as const;

export const LEAD_SOURCE_LABEL: Record<string, string> = Object.fromEntries(LEAD_SOURCES);

export const quoteRequestSchema = z
  .object({
    requestType: z
      .string({ message: "Please choose what you need." })
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Please choose what you need.")
      .max(80),
    productSlug: z
      .string()
      .max(120)
      .regex(/^[a-z0-9-]*$/)
      .optional()
      .or(z.literal("")),
    specs: z.record(z.string(), z.string().trim().max(1000)).default({}),
    quantity: z
      .string()
      .trim()
      .regex(/^[0-9][0-9,\s]*$/, "Please enter a number, e.g. 5000.")
      .transform((v) => Number(v.replace(/[,\s]/g, "")))
      .refine((n) => n > 0 && n <= 100_000_000, "Please enter a realistic quantity."),
    requiredBy: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal("")),
    deliveryCity: optionalText(100),
    notes: optionalText(3000),
    contactName: z.string().trim().min(2, "Please enter your name.").max(200),
    companyName: optionalText(200),
    phone: z
      .string()
      .trim()
      .min(7, "Please enter a phone or WhatsApp number.")
      .max(40)
      .regex(/^\+?[0-9 ()-]+$/, "Use digits, spaces and + only."),
    email: z
      .email("Please enter a valid email address.")
      .trim()
      .toLowerCase()
      .max(320)
      .optional()
      .or(z.literal("")),
    city: optionalText(100),
    country: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .default("PK"),
    leadSource: z
      .enum(LEAD_SOURCES.map(([value]) => value) as [string, ...string[]])
      .optional()
      .or(z.literal("")),
    files: z.array(fileMeta).max(MAX_FILES, `You can attach up to ${MAX_FILES} files.`).default([]),
  })
  .superRefine((v, ctx) => {
    const fields = specFieldsFor(v.requestType);
    for (const key of Object.keys(v.specs)) {
      if (!fields.some((f) => f.name === key)) {
        ctx.addIssue({ code: "custom", path: ["specs", key], message: "Unknown question." });
      }
    }
    for (const f of fields) {
      const value = v.specs[f.name];
      if (f.required && !value) {
        ctx.addIssue({
          code: "custom",
          path: ["specs", f.name],
          message: "Please describe what you need.",
        });
      }
      if (value && f.kind === "choice" && !f.options?.includes(value)) {
        ctx.addIssue({
          code: "custom",
          path: ["specs", f.name],
          message: "Please choose an option.",
        });
      }
      if (value && f.kind !== "longtext" && value.length > 300) {
        ctx.addIssue({
          code: "custom",
          path: ["specs", f.name],
          message: "Please keep this shorter.",
        });
      }
    }
  });

export type QuoteRequestInput = z.input<typeof quoteRequestSchema>;
export type QuoteRequestData = z.output<typeof quoteRequestSchema>;

/** Flat error key for a Zod issue path: specs.size → "spec_size", phone → "phone". */
export function errorKey(path: readonly PropertyKey[]) {
  return path[0] === "specs" ? `spec_${String(path[1])}` : String(path[0]);
}

/** Answers keyed by the question label, which is how staff read them. */
export function labelledSpecs(data: Pick<QuoteRequestData, "requestType" | "specs">) {
  const out: Record<string, string> = {};
  for (const f of specFieldsFor(data.requestType)) {
    const value = data.specs[f.name];
    if (value) out[f.label] = value;
  }
  return out;
}

/** Which form step each field belongs to (to show errors on the right step). */
export function stepOfField(field: string): 1 | 2 | 3 {
  if (field === "requestType") return 1;
  if (
    ["contactName", "companyName", "phone", "email", "city", "country", "leadSource"].includes(
      field,
    )
  )
    return 3;
  return 2;
}

export const COUNTRIES = [
  ["PK", "Pakistan"],
  ["AE", "United Arab Emirates"],
  ["SA", "Saudi Arabia"],
  ["QA", "Qatar"],
  ["OM", "Oman"],
  ["GB", "United Kingdom"],
  ["US", "United States"],
  ["CA", "Canada"],
  ["KW", "Kuwait"],
  ["BH", "Bahrain"],
  ["AU", "Australia"],
  ["NZ", "New Zealand"],
  ["IE", "Ireland"],
  ["DE", "Germany"],
  ["NL", "Netherlands"],
  ["FR", "France"],
  ["IT", "Italy"],
  ["ES", "Spain"],
  ["SE", "Sweden"],
  ["TR", "Türkiye"],
  ["ZA", "South Africa"],
] as const;
