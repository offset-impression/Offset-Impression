import { expect, test, type Page } from "@playwright/test";

import {
  acceptQuote,
  moveOrder,
  customer,
  quoteEnquiry,
  sendProductEnquiry,
  staffPage,
} from "./flows";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==",
  "base64",
);

async function openOrder(page: Page, orderId: string) {
  await page.goto(`/admin/orders/${orderId}`);
  await expect(page.getByRole("heading", { name: /^ORD-/ })).toBeVisible();
}

test.describe("full order lifecycle", () => {
  test("enquiry → quote → order → payment → production → QC → dispatch → delivery → reorder", async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    await customer(page, "life-cust");
    const enquiryId = await sendProductEnquiry(page, `Lifecycle test ${Date.now()}`);

    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "life-admin");
    const quoteId = await quoteEnquiry(admin, enquiryId, { unitPrice: "1", noArtwork: true });
    const orderId = await acceptQuote(page, quoteId);
    const orderNumber = (await page.getByRole("heading", { name: /^Order ORD-/ }).textContent())!
      .replace("Order ", "")
      .trim();

    // Paid in full and confirmed for production.
    await openOrder(admin, orderId);
    await admin.getByText("Record a payment received").click();
    await admin.getByLabel("Amount paid").fill("5000");
    await admin.getByLabel("Transaction or cheque reference").fill("LIFE-1");
    await admin.getByRole("button", { name: "Record payment received" }).click();
    await expect(admin.getByTestId("payment-row").filter({ hasText: "LIFE-1" })).toBeVisible({
      timeout: 20_000,
    });
    await admin.getByLabel("Based on").selectOption("paid_in_full");
    await admin.getByRole("button", { name: "Confirm payment for production" }).click();
    await expect(admin.getByText("Withdraw payment confirmation…")).toBeVisible();
    await moveOrder(admin, orderId, "in_production");

    // Job card, made and checked.
    const card = admin.getByTestId("production-item-1");
    await card.getByText("Add a job card").click();
    await card.getByRole("button", { name: "Create job card" }).click();
    await expect(admin.getByText("Job card created.")).toBeVisible({ timeout: 20_000 });
    await admin.getByRole("button", { name: "Start job" }).click();
    await expect(admin.getByText("Job is now: In progress.")).toBeVisible();
    await admin.getByRole("button", { name: "Mark completed" }).click();
    await expect(admin.getByText("Job is now: Completed.")).toBeVisible();
    await admin.getByRole("button", { name: "Record quality check" }).click();
    await expect(admin.getByText("Quality check recorded.")).toBeVisible();
    await moveOrder(admin, orderId, "quality_check");
    await moveOrder(admin, orderId, "ready_for_dispatch");

    // Dispatch.
    await admin.goto("/admin/dispatch");
    await expect(admin.getByRole("link", { name: orderNumber })).toBeVisible();
    await openOrder(admin, orderId);
    await admin.getByLabel("Courier or driver").fill("TCS");
    await admin.getByLabel("Tracking number").fill("TCS-778899");
    await admin.getByLabel("Tracking link").fill("http://track.example.com/778899");
    await admin.getByRole("button", { name: "Add shipment" }).click();
    await expect(admin.getByText("Enter a link starting with https://")).toBeVisible();
    await admin.getByLabel("Tracking link").fill("https://track.example.com/778899");
    await admin.getByLabel("Note to the customer").fill("Two cartons.");
    await admin.getByRole("button", { name: "Add shipment" }).click();
    await expect(admin.getByText("Shipment added.")).toBeVisible();
    const shipment = admin.getByTestId("shipment");
    await expect(shipment.getByText("Being packed")).toBeVisible();
    await shipment.getByLabel("What happened").selectOption("dispatched");
    await shipment.getByRole("button", { name: "Update shipment" }).click();
    await expect(
      shipment.getByText("Shipment: Dispatched. The order is now dispatched."),
    ).toBeVisible();

    // The customer can follow it.
    await page.reload();
    const delivery = page.getByTestId("shipment");
    await expect(delivery.getByText("Dispatched", { exact: true })).toBeVisible();
    await expect(delivery.getByRole("link", { name: "TCS-778899" })).toHaveAttribute(
      "href",
      "https://track.example.com/778899",
    );
    await expect(delivery.getByText("Two cartons.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Order again" })).toHaveCount(0);

    // Delivered, with who received it and a signed slip.
    await shipment.getByLabel("What happened").selectOption("delivered");
    await shipment.getByLabel("Received by").fill("Bilal (store)");
    await shipment.getByLabel("Signed delivery slip or photo").setInputFiles({
      name: "slip.png",
      mimeType: "image/png",
      buffer: PNG,
    });
    await shipment.getByRole("button", { name: "Update shipment" }).click();
    await expect(
      shipment.getByText("Shipment: Delivered. The order is now delivered."),
    ).toBeVisible({ timeout: 20_000 });

    await page.reload();
    await expect(delivery.getByText("Received by Bilal (store)")).toBeVisible();
    await expect(delivery.getByRole("button", { name: "Delivery proof" })).toBeVisible();
    await expect(page.getByText("Delivered", { exact: true }).first()).toBeVisible();

    // Reorder: a new enquiry with the same items.
    await page.getByRole("button", { name: "Order again" }).click();
    await page.getByLabel("Anything different this time?").fill("10,000 pieces this time.");
    await page.getByRole("button", { name: "Send reorder request" }).click();
    await expect(page.getByRole("heading", { name: `Reorder of ${orderNumber}` })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText("Enquiry sent.")).toBeVisible();
    await expect(page.getByText("10,000 pieces this time.")).toBeVisible();
    const reorderId = page.url().replace(/\?.*$/, "").split("/").pop()!;

    // Staff quote the reorder; the earlier item is copied in.
    await admin.goto(`/admin/enquiries/${reorderId}`);
    await expect(admin.getByText("10,000 pieces this time.")).toBeVisible();
    await admin.getByRole("button", { name: "Create quotation" }).click();
    await expect(admin.getByText("The customer cannot see this yet.")).toBeVisible();
    await expect(admin.getByRole("textbox", { name: "Quantity" }).first()).toHaveValue(/5,?000/);
    await adminCtx.close();
  });
});
