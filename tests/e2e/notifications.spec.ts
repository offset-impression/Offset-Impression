import { expect, test } from "@playwright/test";

import { customer, quoteEnquiry, sendProductEnquiry, staffPage } from "./flows";

test.describe("notifications", () => {
  test("staff hear about a new enquiry; the customer hears about the quotation", async ({
    page,
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "note-admin");

    await customer(page, "note-cust");
    await expect(page.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();
    const enquiryId = await sendProductEnquiry(page, `Notification test ${Date.now()}`);
    const number = (await page.getByText(/^ENQ-/).first().textContent())!.trim();

    // The admin's bell shows the new enquiry; opening it goes to the enquiry and marks it read.
    await admin.goto("/admin");
    await expect(admin.getByRole("link", { name: /^Notifications, \d+ unread$/ })).toBeVisible();
    await admin.goto("/admin/notifications");
    const item = admin.getByTestId("notification").filter({ hasText: `New enquiry ${number}` });
    await expect(item.getByText("(unread)")).toBeAttached();
    await item.getByRole("button").click();
    await expect(admin).toHaveURL(new RegExp(`/admin/enquiries/${enquiryId}$`));

    await quoteEnquiry(admin, enquiryId, { unitPrice: "2" });

    // The audit log records who changed the quotation.
    await admin.goto("/admin/audit?table=quotations");
    await expect(admin.getByRole("heading", { name: "Audit log" })).toBeVisible();
    const row = admin.getByTestId("audit-row").first();
    await expect(row.getByRole("link", { name: "Quotation" })).toBeVisible();
    await expect(row.getByText("Test Person")).toBeVisible();
    await adminCtx.close();

    // The customer: one unread notification for the quotation.
    await page.goto("/account/notifications");
    await expect(page.getByRole("heading", { name: "Notifications" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();
    const quote = page.getByTestId("notification").filter({ hasText: /New quotation QT-/ });
    await expect(quote).toHaveCount(1);
    await quote.getByRole("button").click();
    await expect(page).toHaveURL(/\/account\/quotes\/[0-9a-f-]+$/);
    await expect(page.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();

    // Read notifications can be cleared.
    await page.goto("/account/notifications");
    await page.getByRole("button", { name: "Clear read notifications" }).click();
    await expect(page.getByText(/Nothing new/)).toBeVisible();

    // Customers cannot open the audit log.
    await page.goto("/admin/audit");
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();
  });
});

test.describe("installable app", () => {
  test("manifest, icons, service worker and offline page are served", async ({ page, request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest.name).toBe("Offset Impression");
    expect(manifest.display).toBe("standalone");
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
    const sw = await request.get("/sw.js");
    expect(sw.headers()["cache-control"]).toContain("no-store");
    expect((await request.get("/")).headers()["content-security-policy"]).toContain(
      "frame-ancestors 'none'",
    );
    await page.goto("/offline");
    await expect(page.getByRole("heading", { name: /You are offline/ })).toBeVisible();
  });
});
