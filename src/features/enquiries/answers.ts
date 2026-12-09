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
  if (type === "reorder")
    return reorderItems(spec).map((i, n): [string, string] => [
      `Item ${n + 1}`,
      [i.description, i.previousQuantity && `Last time: ${i.previousQuantity}`, i.details]
        .filter(Boolean)
        .join("\n"),
    ]);
  return [
    ["Quantity", formatAnswer({ key: "q", label: "q", type: "number" }, spec.quantity)],
    ["Description", formatAnswer(undefined, spec.description)],
    ...Object.entries(spec)
      .filter(([k]) => !["quantity", "description"].includes(k))
      .map(([k, v]): [string, string] => [k, formatAnswer(undefined, v)]),
  ] as [string, string][];
}

export type ReorderItem = {
  productId: string | null;
  description: string;
  details: string;
  quantity: number;
  unit: string;
  previousQuantity: string;
  artworkVersionId: string | null;
};

/** The items a reorder enquiry copied from the earlier order (create_reorder_enquiry). */
export function reorderItems(spec: Record<string, unknown>): ReorderItem[] {
  const items = Array.isArray(spec.items) ? spec.items : [];
  return items
    .filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object")
    .map((x) => {
      const quantity = Number(x.previous_quantity);
      const unit = typeof x.unit === "string" ? x.unit : "pcs";
      const details = x.specifications as Record<string, unknown> | null;
      return {
        productId: typeof x.product_id === "string" ? x.product_id : null,
        description: String(x.description ?? "Item"),
        details:
          details && typeof details.details === "string"
            ? details.details
            : details && typeof details === "object"
              ? Object.entries(details)
                  .map(([k, v]) => `${k}: ${formatAnswer(undefined, v)}`)
                  .join("\n")
              : "",
        quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
        unit,
        previousQuantity:
          Number.isFinite(quantity) && quantity > 0
            ? `${quantity.toLocaleString("en-PK")} ${unit}`
            : "",
        artworkVersionId:
          typeof x.approved_artwork_version_id === "string" ? x.approved_artwork_version_id : null,
      };
    });
}
