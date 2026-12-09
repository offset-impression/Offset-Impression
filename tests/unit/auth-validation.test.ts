import { describe, expect, it } from "vitest";
import { resetPasswordSchema, safeNext, signUpSchema } from "@/lib/validation/auth";

describe("safeNext (prevents redirects to other websites)", () => {
  it("allows our own pages", () => {
    expect(safeNext("/account/orders")).toBe("/account/orders");
  });
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "", null, 42])("rejects %s", (v) => {
    expect(safeNext(v)).toBe("/account");
  });
});

describe("sign-up rules", () => {
  const ok = { fullName: "Test Buyer", companyName: "", phone: "0300 1234567", email: "Buyer@Example.com ", password: "printing2026" };
  it("accepts a normal registration and normalises the email", () => {
    const r = signUpSchema.safeParse(ok);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("buyer@example.com");
  });
  it("rejects weak passwords", () => {
    expect(signUpSchema.safeParse({ ...ok, password: "short1" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, password: "onlyletterslong" }).success).toBe(false);
  });
  it("rejects phone numbers with letters", () => {
    expect(signUpSchema.safeParse({ ...ok, phone: "call me" }).success).toBe(false);
  });
});

describe("password reset", () => {
  it("requires both passwords to match", () => {
    expect(resetPasswordSchema.safeParse({ password: "printing2026", confirm: "printing2027" }).success).toBe(false);
  });
});
