import { describe, expect, it } from "vitest";
import { quoteSchema, safeFileName } from "@/lib/validation/quote";
import { whatsappLink } from "@/lib/site/whatsapp-link";

const base = { productType: "packaging_box", quantity: "5,000", contactName: "Test Buyer", phone: "0300 1234567", specs: {} };

describe("quote form rules", () => {
  it("accepts a minimal request and reads '5,000' as 5000", () => {
    const r = quoteSchema.safeParse(base);
    expect(r.success).toBe(true);
    expect(r.data?.quantity).toBe(5000);
  });
  it("requires a product type, quantity, name and phone", () => {
    const r = quoteSchema.safeParse({});
    const fields = r.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["productType", "quantity", "contactName", "phone"]));
  });
  it("requires a description for 'something else'", () => {
    expect(quoteSchema.safeParse({ ...base, productType: "other" }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, productType: "other", specs: { description: "Stickers" } }).success).toBe(true);
  });
  it("rejects invalid choices", () => {
    expect(quoteSchema.safeParse({ ...base, productType: "garment_labels", specs: { labelType: "Plastic" } }).success).toBe(false);
  });
  it("rejects disallowed or oversized files, and more than 3", () => {
    const f = (name: string, size = 1000) => ({ name, size, type: "" });
    expect(quoteSchema.safeParse({ ...base, files: [f("virus.exe")] }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, files: [f("big.pdf", 30 * 1024 * 1024)] }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, files: [f("a.pdf"), f("b.ai"), f("c.cdr"), f("d.png")] }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...base, files: [f("logo.AI"), f("box.cdr")] }).success).toBe(true);
  });
  it("makes uploaded file names safe", () => {
    expect(safeFileName("../../My Logo (final)!.PDF")).toBe("My-Logo-final.pdf");
  });
});

describe("WhatsApp links", () => {
  it("converts Pakistani numbers to international format", () => {
    expect(whatsappLink("0300 1234567")).toBe("https://wa.me/923001234567");
    expect(whatsappLink("+92 300 1234567", "Hi")).toBe("https://wa.me/923001234567?text=Hi");
    expect(whatsappLink(null)).toBeNull();
  });
});
