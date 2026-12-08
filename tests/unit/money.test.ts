import { describe, expect, it } from "vitest";

import { formatMoney, isDecimalString } from "@/lib/money";

describe("formatMoney", () => {
  it("formats decimal strings with two decimals and grouping", () => {
    expect(formatMoney("1234.5", "USD")).toBe("$1,234.50");
    expect(formatMoney("0", "EUR")).toBe("€0.00");
  });

  it("does not lose precision on large amounts (no float conversion)", () => {
    // 2^53 + 1 cannot be represented as a JS number; as a string it stays exact.
    expect(formatMoney("9007199254740993.10", "USD")).toBe("$9,007,199,254,740,993.10");
  });

  it("rounds half-expand to cents like the database", () => {
    expect(formatMoney("0.125", "USD")).toBe("$0.13");
  });

  it("rejects non-decimal input and bad currency codes", () => {
    expect(() => formatMoney("12,50", "USD")).toThrow(TypeError);
    expect(() => formatMoney("1e3", "USD")).toThrow(TypeError);
    expect(() => formatMoney("10", "usd")).toThrow(TypeError);
  });
});

describe("isDecimalString", () => {
  it.each([
    ["10", true],
    ["-0.50", true],
    ["10.", false],
    [".5", false],
    ["NaN", false],
    ["", false],
  ])("%s → %s", (value, expected) => {
    expect(isDecimalString(value)).toBe(expected);
  });
});
