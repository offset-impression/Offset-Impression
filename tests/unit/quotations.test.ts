import { describe, expect, it } from "vitest";

import {
  costSchema,
  detailsText,
  effectiveStatus,
  headerSchema,
  lineSchema,
  margin,
} from "@/features/quotations/schemas";
import { formatAmount } from "@/lib/money";

const header = {
  currency: "pkr",
  validUntil: "",
  discount: "",
  tax: "1,250.50",
  deposit: "5000",
  turnaround: "",
  terms: "",
  customerNotes: "",
};

describe("quotation details", () => {
  it("normalises currency and amounts", () => {
    const d = headerSchema.parse(header);
    expect(d.currency).toBe("PKR");
    expect(d.discount).toBe("0");
    expect(d.tax).toBe("1250.50");
  });
  it("rejects bad amounts and currencies", () => {
    expect(headerSchema.safeParse({ ...header, currency: "Rs" }).success).toBe(false);
    expect(headerSchema.safeParse({ ...header, tax: "-5" }).success).toBe(false);
    expect(headerSchema.safeParse({ ...header, discount: "1.234" }).success).toBe(false);
  });
});

describe("quotation lines", () => {
  const line = {
    description: "Woven labels",
    details: "",
    quantity: "5,000",
    unit: "pcs",
    unitPrice: "3.5",
    requiresArtwork: true,
  };
  it("accepts a normal line", () => {
    expect(lineSchema.parse(line).quantity).toBe("5000");
  });
  it("needs a positive quantity and a price", () => {
    expect(lineSchema.safeParse({ ...line, quantity: "0" }).success).toBe(false);
    expect(lineSchema.safeParse({ ...line, unitPrice: "" }).success).toBe(false);
    expect(lineSchema.safeParse({ ...line, description: " " }).success).toBe(false);
  });
  it("reads line details", () => {
    expect(detailsText({ details: "Two colours" })).toBe("Two colours");
    expect(detailsText({})).toBe("");
    expect(detailsText(null)).toBe("");
  });
});

describe("internal costs", () => {
  it("only partner work has a partner", () => {
    const c = { route: "in_house", partnerId: "abc", unitCost: "", notes: "" };
    expect(costSchema.safeParse(c).success).toBe(false);
    expect(costSchema.safeParse({ ...c, route: "partner" }).success).toBe(true);
  });
  it("works out the margin", () => {
    expect(margin(5000, 3.5, 2.25)).toEqual({ amount: 6250, percent: (6250 / 17500) * 100 });
    expect(margin(10, 1, null)).toBeNull();
    expect(margin(10, 0, 1)?.percent).toBeNull();
  });
});

describe("status", () => {
  it("shows a sent quotation past its date as expired", () => {
    expect(effectiveStatus({ status: "issued", valid_until: "2000-01-01" })).toBe("expired");
    expect(effectiveStatus({ status: "issued", valid_until: "2999-01-01" })).toBe("issued");
    expect(effectiveStatus({ status: "accepted", valid_until: "2000-01-01" })).toBe("accepted");
  });
});

describe("formatAmount", () => {
  it("formats numbers from the database", () => {
    const f = (n: number) => formatAmount(n, "PKR").replace(/\s/g, " ");
    expect(f(17500)).toBe("PKR 17,500.00");
    expect(f(3.8)).toBe("PKR 3.80");
    expect(f(-100)).toBe("-PKR 100.00");
  });
});
