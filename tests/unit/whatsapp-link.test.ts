import { describe, expect, it } from "vitest";

import { whatsappLink } from "@/lib/site/whatsapp-link";

describe("whatsappLink", () => {
  it("turns a Pakistani mobile number into an international wa.me link", () => {
    expect(whatsappLink("0300 1234567")).toBe("https://wa.me/923001234567");
    expect(whatsappLink("+92 300 1234567", "Hi")).toBe("https://wa.me/923001234567?text=Hi");
  });

  it("returns null when there is no usable number", () => {
    expect(whatsappLink(null)).toBeNull();
    expect(whatsappLink("123")).toBeNull();
  });
});
