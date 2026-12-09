import { expect, test } from "@playwright/test";

import { acceptQuote, customer, quoteEnquiry, sendProductEnquiry, staffPage } from "./flows";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==",
  "base64",
);

test.describe("payments", () => {
  test("customer reports a payment → admin verifies and confirms → production can start", async ({
    page,
    browser,
  }) => {
    await customer(page, "pay-cust");
    const enquiryId = await sendProductEnquiry(page, `Payment test ${Date.now()}`);

    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "pay-admin");

    // Bank details appear for customers once the admin enters them.
    await admin.goto("/admin/settings");
    await admin.getByLabel("IBAN").fill("PK36SCBL0000001123456702");
    await admin.getByLabel("Account number").fill("0011234567");
    await admin.getByRole("button", { name: "Save bank details" }).click();
    await expect(admin.getByText("Bank details saved.")).toBeVisible();

    const quoteId = await quoteEnquiry(admin, enquiryId, {
      unitPrice: "2",
      deposit: "4000",
      noArtwork: true,
    });
    const orderId = await acceptQuote(page, quoteId);

    const summary = page.getByTestId("payment-summary");
    await expect(summary).toContainText("Still to pay");
    await expect(summary).toContainText("10,000.00");
    await expect(page.getByText("PK36SCBL0000001123456702")).toBeVisible();
    await expect(page.getByText("We never ask for card details.")).toBeVisible();
    // Card and online payments are not offered to customers.
    await expect(page.getByRole("option", { name: "Card" })).toHaveCount(0);

    // A wrong amount first: the admin marks it as not received.
    await page.getByLabel("Amount paid").fill("500");
    await page.getByLabel("Transaction or cheque reference").fill("WRONG-1");
    await page.getByRole("button", { name: "Report payment" }).click();
    await expect(page.getByText("We will check your payment of 500 ")).toBeVisible();

    await page.getByLabel("Amount paid").fill("4000");
    await page.getByLabel("Transaction or cheque reference").fill("IBFT-99812");
    await page.getByLabel("Receipt or screenshot").setInputFiles({
      name: "receipt.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await page.getByRole("button", { name: "Report payment" }).click();
    await expect(page.getByText("We will check your payment of 4,000 ")).toBeVisible({
      timeout: 20_000,
    });
    await page.reload();
    await expect(page.getByText("Being checked").first()).toBeVisible();
    await expect(summary).toContainText("Received");
    await expect(page.getByText("Payment confirmed. Thank you.")).toHaveCount(0);

    // Admin: reject the first, verify the second, confirm for production.
    await admin.goto("/admin/payments");
    await expect(admin.getByRole("link", { name: /^ORD-/ }).first()).toBeVisible();
    await admin.goto(`/admin/orders/${orderId}`);
    const wrong = admin.getByTestId("payment-row").filter({ hasText: "WRONG-1" });
    await wrong.getByRole("button", { name: "Not received…" }).click();
    await wrong
      .getByLabel("Reason (the customer sees this)")
      .fill("No transfer with this reference.");
    await wrong.getByRole("button", { name: "Mark as not received" }).click();
    await expect(
      wrong.getByText("No transfer with this reference.", { exact: true }),
    ).toBeVisible();

    const right = admin.getByTestId("payment-row").filter({ hasText: "IBFT-99812" });
    await expect(right.getByRole("button", { name: "View receipt" })).toBeVisible();
    admin.once("dialog", (d) => d.accept());
    await right.getByRole("button", { name: "Verify received" }).click();
    await expect(right.getByText("Verified")).toBeVisible();

    await admin.getByLabel("Based on").selectOption("deposit_received");
    await admin.getByRole("button", { name: "Confirm payment for production" }).click();
    await expect(admin.getByText("Withdraw payment confirmation…")).toBeVisible();
    await adminCtx.close();

    // Customer sees the result.
    await page.reload();
    await expect(page.getByText("Payment confirmed. Thank you.")).toBeVisible();
    await expect(page.getByText("No transfer with this reference.", { exact: true })).toBeVisible();
    await expect(summary).toContainText("6,000.00");
    await expect(
      page.getByText(/Deposit received\. Payment confirmed for production\./),
    ).toBeVisible();

    // Production staff: no payment actions, but they can start production now.
    const prodCtx = await browser.newContext();
    const prod = await prodCtx.newPage();
    await staffPage(prod, "production", "pay-prod");
    await prod.goto("/admin/payments");
    await expect(prod.getByRole("heading", { name: /not in print/i })).toBeVisible();
    await prod.goto(`/admin/orders/${orderId}`);
    await expect(prod.getByText("Only admins verify payments.")).toBeVisible();
    await expect(prod.getByRole("button", { name: "Verify received" })).toHaveCount(0);
    await expect(prod.getByRole("button", { name: "Confirm payment for production" })).toHaveCount(
      0,
    );
    await prod.getByLabel("Next step").selectOption("in_production");
    await prod.getByRole("button", { name: "Update status" }).click();
    await expect(prod.getByText("In production", { exact: true }).first()).toBeVisible();
    await prodCtx.close();
  });
});
