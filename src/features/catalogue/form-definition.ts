/**
 * Product enquiry forms (docs/03 §5).
 *
 * An admin builds a form for each product: a list of fields. The same definition is used to
 *   1. validate what the admin saved (formDefinitionSchema),
 *   2. draw the form for customers (components/enquiry-fields.tsx),
 *   3. validate what the customer sent (answersSchema), on the server.
 * The database checks the shape again on save (public._valid_enquiry_form).
 *
 * Safe for client and server: no server-only imports.
 */
import { z } from "zod";

export const FIELD_TYPES = [
  "text",
  "textarea",
  "number",
  "select",
  "multiselect",
  "dimensions",
  "date",
  "boolean",
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Short answer",
  textarea: "Long answer",
  number: "Number",
  select: "Choose one",
  multiselect: "Choose several",
  dimensions: "Size (width × height)",
  date: "Date",
  boolean: "Yes / no",
};

export const MAX_FIELDS = 30;
export const MAX_OPTIONS = 50;
export const DEFAULT_MAX_LENGTH = { text: 200, textarea: 2000 } as const;
export const UNITS = ["mm", "cm", "in", "ft", "m"] as const;

const keyRule = z
  .string()
  .regex(
    /^[a-z][a-z0-9_]{0,39}$/,
    "Keys use lowercase letters, numbers and _ and start with a letter.",
  );
const label = z
  .string()
  .trim()
  .min(1, "Every field needs a label.")
  .max(120, "Keep labels under 120 characters.");
const help = z.string().trim().max(300, "Keep help text under 300 characters.").optional();
const option = z
  .string()
  .trim()
  .min(1, "Options cannot be empty.")
  .max(120, "Keep options under 120 characters.");

const base = { key: keyRule, label, help, required: z.boolean().optional() };

const fieldSchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("text"),
    max_length: z.number().int().min(1).max(500).optional(),
  }),
  z.object({
    ...base,
    type: z.literal("textarea"),
    max_length: z.number().int().min(1).max(5000).optional(),
  }),
  z
    .object({
      ...base,
      type: z.literal("number"),
      min: z.number().finite().optional(),
      max: z.number().finite().optional(),
      step: z.number().positive().finite().optional(),
    })
    .refine((f) => f.min === undefined || f.max === undefined || f.min <= f.max, {
      message: "The lowest value must not be more than the highest.",
      path: ["max"],
    }),
  z.object({
    ...base,
    type: z.literal("select"),
    options: z.array(option).min(1, "Add at least one option.").max(MAX_OPTIONS),
  }),
  z.object({
    ...base,
    type: z.literal("multiselect"),
    options: z.array(option).min(1, "Add at least one option.").max(MAX_OPTIONS),
  }),
  z.object({
    ...base,
    type: z.literal("dimensions"),
    unit_options: z.array(z.enum(UNITS)).min(1, "Choose at least one unit.").max(UNITS.length),
    depth: z.boolean().optional(),
  }),
  z.object({ ...base, type: z.literal("date") }),
  z.object({ ...base, type: z.literal("boolean") }),
]);

export type FormField = z.infer<typeof fieldSchema>;
export type FormDefinition = FormField[];

export const formDefinitionSchema = z
  .array(fieldSchema)
  .max(MAX_FIELDS, `A form can have at most ${MAX_FIELDS} questions.`)
  .superRefine((fields, ctx) => {
    const seen = new Set<string>();
    fields.forEach((f, i) => {
      if (seen.has(f.key)) {
        ctx.addIssue({
          code: "custom",
          message: `Two questions use the key "${f.key}".`,
          path: [i, "key"],
        });
      }
      seen.add(f.key);
      if ("options" in f && new Set(f.options).size !== f.options.length) {
        ctx.addIssue({
          code: "custom",
          message: `"${f.label}" lists the same option twice.`,
          path: [i, "options"],
        });
      }
    });
  });

/** Readable message for the first problem in a definition, for the builder. */
export function describeDefinitionError(error: z.ZodError) {
  const issue = error.issues[0];
  if (!issue) return "The form could not be saved.";
  const index = typeof issue.path[0] === "number" ? issue.path[0] : null;
  return index === null ? issue.message : `Question ${index + 1}: ${issue.message}`;
}

/** A key made from a label: "Finished size" → "finished_size". */
export function keyFromLabel(text: string, taken: Iterable<string> = []) {
  let key = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[^a-z]+/, "")
    .slice(0, 36);
  if (!key) key = "question";
  const used = new Set(taken);
  if (!used.has(key)) return key;
  for (let n = 2; ; n++) if (!used.has(`${key}_${n}`)) return `${key}_${n}`;
}

// ---------------------------------------------------------------------------
// Customer answers
// ---------------------------------------------------------------------------

export type Dimensions = { width: number; height: number; depth?: number; unit: string };
export type Answer = string | number | boolean | string[] | Dimensions;
export type Answers = Record<string, Answer>;

const positive = (label: string) =>
  z
    .number({ message: `${label}: enter a number.` })
    .positive(`${label}: must be more than 0.`)
    .max(100000);

function answerSchema(f: FormField): z.ZodType<Answer | undefined> {
  const need = `Please answer "${f.label}".`;
  let schema: z.ZodType<Answer>;
  switch (f.type) {
    case "text":
    case "textarea": {
      const max = f.max_length ?? DEFAULT_MAX_LENGTH[f.type];
      schema = z
        .string()
        .trim()
        .min(1, need)
        .max(max, `"${f.label}": keep it under ${max} characters.`);
      break;
    }
    case "number": {
      let n = z.number({ message: `"${f.label}": enter a number.` }).finite();
      if (f.min !== undefined) n = n.min(f.min, `"${f.label}": at least ${f.min}.`);
      if (f.max !== undefined) n = n.max(f.max, `"${f.label}": at most ${f.max}.`);
      schema = n;
      break;
    }
    case "select":
      schema = z.enum(f.options as [string, ...string[]], { message: need });
      break;
    case "multiselect": {
      const arr = z.array(z.enum(f.options as [string, ...string[]]));
      schema = f.required ? arr.min(1, need) : arr;
      break;
    }
    case "dimensions":
      schema = z.object({
        width: positive("Width"),
        height: positive("Height"),
        ...(f.depth ? { depth: positive("Depth") } : {}),
        unit: z.enum(f.unit_options as [string, ...string[]], { message: "Choose a unit." }),
      }) as z.ZodType<Answer>;
      break;
    case "date":
      schema = z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, need)
        .refine((d) => !Number.isNaN(Date.parse(d)), `"${f.label}": enter a real date.`);
      break;
    case "boolean":
      schema = f.required ? z.literal(true, { message: need }) : z.boolean();
      break;
  }
  return f.required ? schema : schema.optional();
}

/** Zod schema for a customer's answers to this form. Unknown keys are dropped. */
export function answersSchema(definition: FormDefinition) {
  return z.object(
    Object.fromEntries(definition.map((f) => [f.key, answerSchema(f)])),
  ) as unknown as z.ZodType<Answers>;
}

/** The form input name for a field (and part, for sizes). */
export const inputName = (key: string, part?: string) => (part ? `f.${key}.${part}` : `f.${key}`);

/**
 * Raw answers from a submitted form, before validation. Empty boxes become "not answered";
 * numbers are parsed (a box with letters becomes NaN, which the schema reports).
 */
export function answersFromFormData(definition: FormDefinition, formData: FormData) {
  const out: Record<string, unknown> = {};
  const num = (v: FormDataEntryValue | null) => {
    const s = typeof v === "string" ? v.trim().replace(/,/g, "") : "";
    return s === "" ? undefined : Number(s);
  };
  for (const f of definition) {
    const raw = formData.get(inputName(f.key));
    const text = typeof raw === "string" ? raw.trim() : "";
    switch (f.type) {
      case "number":
        if (num(raw) !== undefined) out[f.key] = num(raw);
        break;
      case "multiselect": {
        const all = formData
          .getAll(inputName(f.key))
          .filter((v): v is string => typeof v === "string" && v !== "");
        if (all.length) out[f.key] = all;
        break;
      }
      case "dimensions": {
        const width = num(formData.get(inputName(f.key, "width")));
        const height = num(formData.get(inputName(f.key, "height")));
        const depth = f.depth ? num(formData.get(inputName(f.key, "depth"))) : undefined;
        if (width !== undefined || height !== undefined || depth !== undefined) {
          out[f.key] = {
            width,
            height,
            ...(f.depth ? { depth } : {}),
            unit: String(formData.get(inputName(f.key, "unit")) ?? ""),
          };
        }
        break;
      }
      case "boolean":
        if (raw === "yes") out[f.key] = true;
        else if (!f.required) out[f.key] = false;
        break;
      default:
        if (text) out[f.key] = text;
    }
  }
  return out;
}

/** Errors keyed by field key, for showing next to each question. */
export function answerErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !errors[key])
      errors[key] = issue.message.startsWith("Invalid")
        ? "Please check this answer."
        : issue.message;
  }
  return errors;
}

/** An answer as plain text, for staff screens and emails. */
export function formatAnswer(field: FormField | undefined, value: unknown): string {
  if (value === undefined || value === null || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") {
    const d = value as Dimensions;
    return [d.width, d.height, d.depth].filter((n) => n !== undefined).join(" × ") + ` ${d.unit}`;
  }
  if (field?.type === "number" && typeof value === "number") return value.toLocaleString("en-PK");
  return String(value);
}
