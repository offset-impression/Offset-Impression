import { describe, expect, it } from "vitest";

import {
  answerErrors,
  answersFromFormData,
  answersSchema,
  formDefinitionSchema,
  formatAnswer,
  keyFromLabel,
  type FormDefinition,
} from "@/features/catalogue/form-definition";

const FORM: FormDefinition = [
  {
    key: "quantity",
    label: "Quantity required",
    type: "number",
    required: true,
    min: 100,
    max: 100000,
  },
  { key: "size", label: "Finished size", type: "dimensions", unit_options: ["mm", "cm"] },
  {
    key: "material",
    label: "Material",
    type: "select",
    options: ["Art card", "Kraft"],
    required: true,
  },
  { key: "finishes", label: "Finishes", type: "multiselect", options: ["Gloss", "Matt", "Foil"] },
  { key: "brand", label: "Brand name", type: "text", max_length: 20 },
  { key: "description", label: "Describe it", type: "textarea", required: true },
  { key: "needed_by", label: "Needed by", type: "date" },
  { key: "agree", label: "Artwork is final", type: "boolean", required: true },
];

function form(entries: [string, string][]) {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
}

describe("form definition (what admins save)", () => {
  it("accepts the documented example and every field type", () => {
    expect(formDefinitionSchema.safeParse(FORM).success).toBe(true);
    expect(formDefinitionSchema.safeParse([]).success).toBe(true);
  });

  it("rejects duplicate keys, bad keys, empty labels and unknown types", () => {
    const dup = formDefinitionSchema.safeParse([
      { key: "a", label: "A", type: "text" },
      { key: "a", label: "B", type: "text" },
    ]);
    expect(dup.success).toBe(false);
    expect(dup.error?.issues[0]?.message).toContain('"a"');
    expect(
      formDefinitionSchema.safeParse([{ key: "Bad Key", label: "A", type: "text" }]).success,
    ).toBe(false);
    expect(formDefinitionSchema.safeParse([{ key: "a", label: " ", type: "text" }]).success).toBe(
      false,
    );
    expect(formDefinitionSchema.safeParse([{ key: "a", label: "A", type: "colour" }]).success).toBe(
      false,
    );
  });

  it("requires options for choices and units for sizes", () => {
    expect(
      formDefinitionSchema.safeParse([{ key: "a", label: "A", type: "select", options: [] }])
        .success,
    ).toBe(false);
    expect(
      formDefinitionSchema.safeParse([
        { key: "a", label: "A", type: "select", options: ["X", "X"] },
      ]).success,
    ).toBe(false);
    expect(
      formDefinitionSchema.safeParse([
        { key: "a", label: "A", type: "dimensions", unit_options: [] },
      ]).success,
    ).toBe(false);
  });

  it("rejects a number range where min is above max", () => {
    expect(
      formDefinitionSchema.safeParse([{ key: "a", label: "A", type: "number", min: 5, max: 1 }])
        .success,
    ).toBe(false);
  });

  it("makes keys from labels", () => {
    expect(keyFromLabel("Finished size (mm)")).toBe("finished_size_mm");
    expect(keyFromLabel("123 Colours")).toBe("colours");
    expect(keyFromLabel("!!!")).toBe("question");
    expect(keyFromLabel("Size", ["size", "size_2"])).toBe("size_3");
  });
});

describe("customer answers", () => {
  const schema = answersSchema(FORM);
  const good: [string, string][] = [
    ["f.quantity", "5,000"],
    ["f.size.width", "90"],
    ["f.size.height", "55"],
    ["f.size.unit", "mm"],
    ["f.material", "Kraft"],
    ["f.finishes", "Gloss"],
    ["f.finishes", "Foil"],
    ["f.description", "  Folding cartons  "],
    ["f.needed_by", "2027-01-15"],
    ["f.agree", "yes"],
  ];

  it("accepts a complete, valid set of answers", () => {
    const r = schema.safeParse(answersFromFormData(FORM, form(good)));
    expect(r.success).toBe(true);
    expect(r.data).toEqual({
      quantity: 5000,
      size: { width: 90, height: 55, unit: "mm" },
      material: "Kraft",
      finishes: ["Gloss", "Foil"],
      description: "Folding cartons",
      needed_by: "2027-01-15",
      agree: true,
    });
  });

  it("reports each missing required answer by its key", () => {
    const r = schema.safeParse(answersFromFormData(FORM, form([])));
    expect(r.success).toBe(false);
    const errors = answerErrors(r.error!);
    expect(Object.keys(errors).sort()).toEqual(["agree", "description", "material", "quantity"]);
  });

  it("enforces number bounds, allowed options, units and lengths", () => {
    const bad = (entries: [string, string][]) =>
      schema.safeParse(
        answersFromFormData(
          FORM,
          form([...good.filter(([k]) => !entries.some(([e]) => e === k)), ...entries]),
        ),
      );
    expect(bad([["f.quantity", "50"]]).success).toBe(false);
    expect(bad([["f.quantity", "lots"]]).success).toBe(false);
    expect(bad([["f.material", "Gold leaf"]]).success).toBe(false);
    expect(bad([["f.size.unit", "km"]]).success).toBe(false);
    expect(bad([["f.size.width", "-3"]]).success).toBe(false);
    expect(bad([["f.brand", "x".repeat(21)]]).success).toBe(false);
    expect(bad([["f.needed_by", "15/01/2027"]]).success).toBe(false);
  });

  it("ignores questions that are not on the form", () => {
    const r = schema.safeParse({ ...answersFromFormData(FORM, form(good)), price: 1 });
    expect(r.success).toBe(true);
    expect(r.data).not.toHaveProperty("price");
  });

  it("formats answers for staff", () => {
    expect(formatAnswer(FORM[1], { width: 90, height: 55, unit: "mm" })).toBe("90 × 55 mm");
    expect(formatAnswer(FORM[3], ["Gloss", "Foil"])).toBe("Gloss, Foil");
    expect(formatAnswer(FORM[7], true)).toBe("Yes");
    expect(formatAnswer(FORM[4], undefined)).toBe("—");
  });
});
