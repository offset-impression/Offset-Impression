import {
  formDefinitionSchema,
  formatAnswer,
  type FormField,
} from "@/features/catalogue/form-definition";

/**
 * Enquiry answers as [question, answer] pairs, labelled with the questions as they were when
 * the enquiry was sent (form_snapshot), so later changes to a product's questions do not
 * change old enquiries.
 */
export function answerRows(type: string, snapshot: unknown, specifications: unknown) {
  const spec = (specifications ?? {}) as Record<string, unknown>;
  if (type === "product") {
    const parsed = formDefinitionSchema.safeParse(snapshot ?? []);
    const fields: FormField[] = parsed.success ? parsed.data : [];
    const known = new Set(fields.map((f) => f.key));
    return [
      ...fields.map((f): [string, string] => [f.label, formatAnswer(f, spec[f.key])]),
      ...Object.entries(spec)
        .filter(([k]) => !known.has(k))
        .map(([k, v]): [string, string] => [k, formatAnswer(undefined, v)]),
    ];
  }
  return [
    ["Quantity", formatAnswer({ key: "q", label: "q", type: "number" }, spec.quantity)],
    ["Description", formatAnswer(undefined, spec.description)],
    ...Object.entries(spec)
      .filter(([k]) => !["quantity", "description"].includes(k))
      .map(([k, v]): [string, string] => [k, formatAnswer(undefined, v)]),
  ] as [string, string][];
}
