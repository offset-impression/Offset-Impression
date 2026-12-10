import { describe, expect, it } from "vitest";

import { parsePublicEnv, parseServerEnv, siteUrlFrom } from "@/lib/env/schema";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321/",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abcdefghijklmnopqrstuvwxyz",
  NEXT_PUBLIC_SITE_URL: "https://staging.example.test",
};

describe("parsePublicEnv", () => {
  it("accepts a valid environment and strips trailing slashes", () => {
    const env = parsePublicEnv(valid);
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://staging.example.test");
  });

  it("reports every missing variable by name", () => {
    expect(() => parsePublicEnv({})).toThrowError(
      /NEXT_PUBLIC_SUPABASE_URL[\s\S]*NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY[\s\S]*NEXT_PUBLIC_SITE_URL/,
    );
  });

  it("rejects non-http URLs", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "javascript:alert(1)" }),
    ).toThrowError(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("refuses a secret key in the public variable", () => {
    expect(() =>
      parsePublicEnv({
        ...valid,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_abcdefghijklmnopqrstuvwxyz",
      }),
    ).toThrowError(/secret key must never be used/);
  });
});

describe("parseServerEnv", () => {
  it("treats the secret key as optional in Milestone 1", () => {
    expect(parseServerEnv({})).toEqual({ SUPABASE_SECRET_KEY: undefined });
    expect(parseServerEnv({ SUPABASE_SECRET_KEY: "" })).toEqual({ SUPABASE_SECRET_KEY: undefined });
  });

  it("refuses the publishable key as the secret key", () => {
    expect(() =>
      parseServerEnv({ SUPABASE_SECRET_KEY: "sb_publishable_abcdefghijklmnopqrstuvwxyz" }),
    ).toThrowError(/must be a secret key/);
  });
});

describe("siteUrlFrom", () => {
  it("uses NEXT_PUBLIC_SITE_URL when it is set", () => {
    expect(
      siteUrlFrom({
        NEXT_PUBLIC_SITE_URL: "https://offsetimpression.com",
        VERCEL_PROJECT_PRODUCTION_URL: "offset-impression.vercel.app",
      }),
    ).toBe("https://offsetimpression.com");
  });
  it("falls back to the Vercel production address", () => {
    expect(siteUrlFrom({ VERCEL_PROJECT_PRODUCTION_URL: "offset-impression.vercel.app" })).toBe(
      "https://offset-impression.vercel.app",
    );
  });
  it("returns nothing when neither is set", () => {
    expect(siteUrlFrom({})).toBeUndefined();
  });
});
