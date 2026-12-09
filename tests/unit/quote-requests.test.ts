import { describe, expect, it } from "vitest";

import {
  OTHER_TYPE,
  errorKey,
  labelledSpecs,
  quoteRequestSchema,
  safeFileName,
  specFieldsFor,
  stepOfField,
} from "@/features/quote-requests/schemas";

const valid = {
  requestType: "garment-labels",
  specs: { labelType: "Woven", size: "50 × 20 mm" },
  quantity: "5,000",
  contactName: "Ayesha Khan",
  phone: "0300 1234567",
  email: "Buyer@Example.com",
  country: "PK",
};

describe("quote request schema", () => {
  it("accepts a complete request and cleans it up", () => {
    const result = quoteRequestSchema.parse(valid);
    expect(result.quantity).toBe(5000);
    expect(result.email).toBe("buyer@example.com");
    expect(result.files).toEqual([]);
  });

  it("requires a name, a phone number and a quantity", () => {
    const result = quoteRequestSchema.safeParse({ requestType: "garment-labels", specs: {} });
    expect(result.success).toBe(false);
    const keys = result.error!.issues.map((i) => errorKey(i.path));
    expect(keys).toEqual(expect.arrayContaining(["quantity", "contactName", "phone"]));
  });

  it("rejects answers that are not one of the offered choices", () => {
    const result = quoteRequestSchema.safeParse({ ...valid, specs: { labelType: "Gold leaf" } });
    expect(result.success).toBe(false);
    expect(errorKey(result.error!.issues[0].path)).toBe("spec_labelType");
  });

  it("rejects questions that do not belong to the chosen service", () => {
    const result = quoteRequestSchema.safeParse({ ...valid, specs: { price: "free" } });
    expect(result.success).toBe(false);
  });

  it("needs a description for 'something else'", () => {
    const result = quoteRequestSchema.safeParse({ ...valid, requestType: OTHER_TYPE, specs: {} });
    expect(result.success).toBe(false);
    expect(errorKey(result.error!.issues[0].path)).toBe("spec_description");
  });

  it("rejects unaccepted file types and files over 25 MB", () => {
    const exe = quoteRequestSchema.safeParse({ ...valid, files: [{ name: "x.exe", size: 10 }] });
    const big = quoteRequestSchema.safeParse({
      ...valid,
      files: [{ name: "art.pdf", size: 26 * 1024 * 1024 }],
    });
    const many = quoteRequestSchema.safeParse({
      ...valid,
      files: Array.from({ length: 4 }, (_, i) => ({ name: `a${i}.pdf`, size: 10 })),
    });
    expect([exe.success, big.success, many.success]).toEqual([false, false, false]);
  });

  it("stores answers under their question labels, skipping blanks", () => {
    expect(
      labelledSpecs({ requestType: "garment-labels", specs: { labelType: "Woven", size: "" } }),
    ).toEqual({
      "Label type": "Woven",
    });
  });

  it("gives unknown services generic questions", () => {
    expect(specFieldsFor("a-new-service").map((f) => f.name)).toContain("size");
  });

  it("maps fields to the right form step", () => {
    expect(stepOfField("requestType")).toBe(1);
    expect(stepOfField("spec_size")).toBe(2);
    expect(stepOfField("phone")).toBe(3);
  });

  it("makes file names safe for storage", () => {
    expect(safeFileName("My Logo (v2).AI")).toBe("My-Logo-v2.ai");
    expect(safeFileName("../../etc/passwd")).not.toMatch(/[/.]/);
  });
});
