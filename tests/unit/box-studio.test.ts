import { describe, expect, it } from "vitest";

import { clampSize, cleanBrand, describeBox, isDark } from "@/features/box-studio/options";

describe("box studio", () => {
  const box = {
    shape: "perfume",
    length: 7,
    width: 5,
    height: 13,
    color: "#14213d",
    finish: "foil" as const,
    brand: "Noor",
  };

  it("describes the design in plain words", () => {
    expect(describeBox(box)).toBe(
      "Box: Perfume\nSize (L x W x H): 7 x 5 x 13 cm\nColour: Navy\nFinish: Gold foil\nName on box: Noor",
    );
  });

  it("leaves out an empty name and explains kraft", () => {
    const text = describeBox({ ...box, brand: "  ", finish: "kraft", color: "#123456" });
    expect(text).not.toContain("Name on box");
    expect(text).toContain("Colour: #123456 print on kraft");
  });

  it("keeps sizes within limits, in half centimetres", () => {
    expect(clampSize(0)).toBe(3);
    expect(clampSize(99)).toBe(40);
    expect(clampSize(7.3)).toBe(7.5);
    expect(clampSize(Number.NaN)).toBe(3);
  });

  it("limits the name and picks a readable ink", () => {
    expect(cleanBrand("a".repeat(50))).toHaveLength(24);
    expect(isDark("#14213d")).toBe(true);
    expect(isDark("#f4efe4")).toBe(false);
  });
});
