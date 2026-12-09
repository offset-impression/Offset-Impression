import { expect, test } from "@playwright/test";

test.describe("Milestone 1 foundation", () => {
  test("home page renders the six service lines", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Offset Impression/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const services = page.locator("section", { hasText: "Six services" }).getByRole("link");
    await expect(services).toHaveCount(6);
    await expect(services.first()).toContainText("Packaging Studio");
  });

  test("home page has no horizontal scrolling", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
  });

  test("security headers are sent", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("health check reports a reachable database", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");
    const body = await response.json();
    expect(body).toMatchObject({ status: "ok", database: "ok" });
  });
});
