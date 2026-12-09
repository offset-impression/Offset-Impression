import { describe, expect, it } from "vitest";

import {
  accountSchema,
  addressSchema,
  newPasswordSchema,
  signUpSchema,
  staffSchema,
} from "@/features/accounts/schemas";

describe("sign up", () => {
  const ok = {
    fullName: "Ali Raza",
    phone: "0300 1234567",
    email: " Ali@Example.COM ",
    password: "printing2026",
  };

  it("accepts valid details and normalises the email", () => {
    const r = signUpSchema.safeParse(ok);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("ali@example.com");
  });

  it("rejects weak passwords", () => {
    expect(signUpSchema.safeParse({ ...ok, password: "short1" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, password: "onlyletters" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, password: "1234567890" }).success).toBe(false);
  });

  it("rejects a bad email or phone", () => {
    expect(signUpSchema.safeParse({ ...ok, email: "not-an-email" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, phone: "call me" }).success).toBe(false);
  });
});

describe("new password", () => {
  it("requires both boxes to match", () => {
    const r = newPasswordSchema.safeParse({ password: "printing2026", confirm: "printing2027" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["confirm"]);
  });
});

describe("customer account", () => {
  it("accepts an individual with only a name", () => {
    expect(accountSchema.safeParse({ accountType: "individual", displayName: "A" }).success).toBe(
      true,
    );
  });

  it("allows optional fields to be blank", () => {
    const r = accountSchema.safeParse({
      accountType: "business",
      displayName: "Acme Foods",
      legalName: "",
      taxRegistrationNo: "",
      billingEmail: "",
      phone: "",
    });
    expect(r.success).toBe(true);
  });

  it("requires a type", () => {
    expect(accountSchema.safeParse({ displayName: "Acme" }).success).toBe(false);
  });
});

describe("address", () => {
  it("requires recipient, first line and city", () => {
    const r = addressSchema.safeParse({
      recipientName: "",
      line1: "",
      city: "",
      country: "Pakistan",
    });
    expect(r.success).toBe(false);
    const fields = r.error?.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["recipientName", "line1", "city"]));
  });
});

describe("staff", () => {
  it("only allows the two staff roles", () => {
    expect(staffSchema.safeParse({ email: "a@b.co", role: "admin" }).success).toBe(true);
    expect(staffSchema.safeParse({ email: "a@b.co", role: "owner" }).success).toBe(false);
  });
});
