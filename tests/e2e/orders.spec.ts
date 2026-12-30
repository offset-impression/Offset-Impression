import { expect, test } from "@playwright/test";

import { acceptQuote, customer, PDF, quoteEnquiry, sendProductEnquiry, staffPage } from "./flows";

test.describe("orders and proofs", () => {
  test("proof → changes requested → new proof → approved; production waits for payment", async ({
    page,
    browser,
  }) => {
    await customer(page, "ord-cust");
    const enquiryId = await sendProductEnquiry(page, `Labels for order test ${Date.now()}`);

    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "ord-admin");
    const quoteId = await quoteEnquiry(admin, enquiryId, { unitPrice: "2", deposit: "3000" });

    // The account page lists what waits for the customer.
    const todo = page.getByRole("region", { name: "Needs your action" });
    await page.goto("/account");
    await expect(todo.getByRole("link", { name: /^Review quotation / })).toHaveAttribute(
      "href",
      `/account/quotes/${quoteId}`,
    );

    const orderId = await acceptQuote(page, quoteId);
    await page.goto("/account");
    await expect(todo.getByRole("link", { name: /^Pay for ORD-/ })).toBeVisible();
    await expect(todo.getByText(/3,000\.00 needed before production/)).toBeVisible();
    await expect(todo.getByRole("link", { name: /^Review quotation / })).toHaveCount(0);
    await expect(todo.getByRole("link", { name: /^Approve the proof / })).toHaveCount(0);
    await page.goto(`/account/orders/${orderId}`);
    await expect(page.getByText("We will upload a proof here for you to check.")).toBeVisible();
    await expect(page.getByText("Waiting for proof approval")).toBeVisible();

    // Staff upload proof v1.
    await admin.goto(`/admin/orders/${orderId}`);
    await expect(admin.getByRole("heading", { name: /^ORD-/ })).toBeVisible();
    const item = admin.getByTestId("artwork-item-1");
    await item.locator("input[type=file]").setInputFiles({
      name: "proof-v1.pdf",
      mimeType: "application/pdf",
      buffer: PDF,
    });
    await item.getByLabel("Note to the customer").fill("Please check the spelling.");
    await item.getByRole("button", { name: "Upload" }).click();
    await expect(item.getByRole("button", { name: "proof-v1.pdf", exact: true })).toBeVisible({
      timeout: 20_000,
    });

    // Customer asks for changes.
    await page.goto("/account");
    await todo.getByRole("link", { name: /^Approve the proof for ORD-/ }).click();
    await expect(page).toHaveURL(new RegExp(`/account/orders/${orderId}`));
    const mine = page.getByTestId("artwork-item-1");
    await expect(mine.getByText("Proof waiting for approval")).toBeVisible();
    await expect(mine.getByText("Please check the spelling.")).toBeVisible();
    await mine.getByLabel("Request changes").check();
    await mine.getByRole("button", { name: "Send change request" }).click();
    await expect(mine.getByText("Please describe the changes you need.")).toBeVisible();
    await mine.getByLabel("What should change?").fill("Make the logo bigger.");
    await mine.getByRole("button", { name: "Send change request" }).click();
    await expect(mine.getByText(/Changes requested ·/)).toBeVisible();
    await expect(mine.getByText("Changes in progress")).toBeVisible();

    // Staff upload v2; the customer approves it.
    await admin.reload();
    await expect(item.getByText("Make the logo bigger.")).toBeVisible();
    await item.locator("input[type=file]").setInputFiles({
      name: "proof-v2.pdf",
      mimeType: "application/pdf",
      buffer: PDF,
    });
    await item.getByRole("button", { name: "Upload" }).click();
    await expect(item.getByRole("button", { name: "proof-v2.pdf", exact: true })).toBeVisible({
      timeout: 20_000,
    });

    await page.reload();
    await expect(mine.getByRole("button", { name: "proof-v1.pdf", exact: true })).toBeVisible();
    await expect(mine.getByRole("button", { name: "proof-v2.pdf", exact: true })).toBeVisible();
    await mine.getByRole("button", { name: "Approve proof" }).click();
    await page.reload();
    await expect(mine.getByText("Approved", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Waiting for proof approval")).toHaveCount(0);
    await expect(page.getByText("Waiting for payment")).toBeVisible();
    await expect(page.getByText(/proof version 2: approved/)).toBeVisible();

    // Production cannot start until payment is confirmed.
    await admin.reload();
    await admin.getByLabel("Next step").selectOption("in_production");
    await admin.getByRole("button", { name: "Update status" }).click();
    await expect(admin.getByText(/payment has not been authorized/i)).toBeVisible();

    // A message to the customer appears on their timeline.
    await admin
      .getByLabel("Message to the customer")
      .fill("Proof approved, thank you. Awaiting deposit.");
    await admin.getByRole("button", { name: "Post update" }).click();
    await expect(admin.getByText("Update posted.")).toBeVisible();
    await adminCtx.close();
    await page.reload();
    await expect(page.getByText("Proof approved, thank you. Awaiting deposit.")).toBeVisible();
  });

  test("staff put an order on hold with a reason the customer sees", async ({ page, browser }) => {
    await customer(page, "ord-hold");
    const enquiryId = await sendProductEnquiry(page, `Hold test ${Date.now()}`);
    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "ord-hold-admin");
    const quoteId = await quoteEnquiry(admin, enquiryId, { unitPrice: "1" });
    const orderId = await acceptQuote(page, quoteId);

    await admin.goto(`/admin/orders/${orderId}`);
    await admin.getByLabel("Next step").selectOption("on_hold");
    await admin.getByRole("button", { name: "Update status" }).click();
    await expect(admin.getByText("Tell the customer why (they see this note).")).toBeVisible();
    await admin
      .getByLabel("Reason (the customer sees this)")
      .fill("Waiting for your brand colour codes.");
    await admin.getByRole("button", { name: "Update status" }).click();
    await expect(admin.getByText("On hold", { exact: true }).first()).toBeVisible();
    await expect(admin.getByRole("option", { name: "Resume (Confirmed)" })).toBeAttached();
    await adminCtx.close();

    await page.reload();
    await expect(page.getByText("This order is on hold.")).toBeVisible();
    await expect(page.getByText(/Waiting for your brand colour codes/).first()).toBeVisible();

    // Customers cannot open the staff order page.
    await page.goto(`/admin/orders/${orderId}`);
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();
  });
});
