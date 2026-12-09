import { expect, test, type Page } from "@playwright/test";

import {
  acceptQuote,
  customer,
  inDays,
  PDF,
  quoteEnquiry,
  sendProductEnquiry,
  staffPage,
} from "./flows";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==",
  "base64",
);

async function moveOrder(page: Page, orderId: string, to: string) {
  await page.goto(`/admin/orders/${orderId}`);
  await expect(page.getByRole("heading", { name: /^ORD-/ })).toBeVisible();
  await page.getByLabel("Next step").selectOption(to);
  await page.getByRole("button", { name: "Update status" }).click();
}

test.describe("production and quality checks", () => {
  test("job card → gate → start (artwork pinned) → QC fail → rework → pass → ready for dispatch", async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    await customer(page, "prod-cust");
    const enquiryId = await sendProductEnquiry(page, `Production test ${Date.now()}`);

    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "prod-admin");
    const quoteId = await quoteEnquiry(admin, enquiryId, { unitPrice: "2", deposit: "3000" });
    const orderId = await acceptQuote(page, quoteId);

    // Proof uploaded and approved by the customer.
    await admin.goto(`/admin/orders/${orderId}`);
    await expect(admin.getByRole("heading", { name: /^ORD-/ })).toBeVisible();
    const art = admin.getByTestId("artwork-item-1");
    await art.locator("input[type=file]").setInputFiles({
      name: "proof-v1.pdf",
      mimeType: "application/pdf",
      buffer: PDF,
    });
    await art.getByRole("button", { name: "Upload" }).click();
    await expect(art.getByRole("button", { name: "proof-v1.pdf", exact: true })).toBeVisible({
      timeout: 20_000,
    });
    await page.reload();
    await page.getByTestId("artwork-item-1").getByRole("button", { name: "Approve proof" }).click();
    await expect(page.getByText("Waiting for payment")).toBeVisible();

    // A job card can be planned before production, but it cannot start yet.
    await admin.goto(`/admin/orders/${orderId}`);
    const prodCard = admin.getByTestId("production-item-1");
    await prodCard.getByText("Add a job card").click();
    await prodCard.getByLabel("Due").fill(inDays(5));
    await prodCard.getByLabel("Planned start").fill(inDays(7));
    await prodCard.getByRole("button", { name: "Create job card" }).click();
    await expect(prodCard.getByText("The due date cannot be before the start date.")).toBeVisible();
    await prodCard.getByLabel("Planned start").fill(inDays(1));
    await prodCard.getByLabel("Instructions for the floor").fill("Use the matte stock.");
    await prodCard.getByRole("button", { name: "Create job card" }).click();
    await expect(admin.getByText("Job card created.")).toBeVisible({ timeout: 20_000 });
    const jobUrl = admin.url().replace(/\?.*$/, "");
    await expect(admin.getByRole("heading", { name: /^JOB-/ })).toBeVisible();
    await admin.getByRole("button", { name: "Start job" }).click();
    await expect(admin.getByText(/cannot start/i)).toBeVisible();

    // Payment received and confirmed; the order goes into production.
    await admin.goto(`/admin/orders/${orderId}`);
    await admin.getByText("Record a payment received").click();
    await admin.getByLabel("Amount paid").fill("3000");
    await admin.getByLabel("Transaction or cheque reference").fill("CASH-PROD-1");
    await admin.getByRole("button", { name: "Record payment received" }).click();
    await expect(admin.getByTestId("payment-row").filter({ hasText: "CASH-PROD-1" })).toBeVisible({
      timeout: 20_000,
    });
    await admin.getByLabel("Based on").selectOption("deposit_received");
    await admin.getByRole("button", { name: "Confirm payment for production" }).click();
    await expect(admin.getByText("Withdraw payment confirmation…")).toBeVisible();
    await moveOrder(admin, orderId, "in_production");
    await expect(admin.getByText("In production", { exact: true }).first()).toBeVisible();

    // Production staff run the job.
    const floorCtx = await browser.newContext();
    const floor = await floorCtx.newPage();
    await staffPage(floor, "production", "prod-floor");
    await floor.goto("/admin/production");
    await expect(floor.getByRole("heading", { name: "Production", exact: true })).toBeVisible();
    await floor.goto(jobUrl);
    await expect(floor.getByText("Use the matte stock.").first()).toBeVisible();
    await floor.getByRole("button", { name: "Start job" }).click();
    await expect(floor.getByText("Job is now: In progress.")).toBeVisible();
    await expect(floor.getByRole("button", { name: "v1 · proof-v1.pdf" })).toBeVisible();

    // Printable job card, without prices.
    await floor.goto(`${jobUrl}/print`);
    const sheet = floor.getByRole("article", { name: "Job card" });
    await expect(sheet).toContainText("Use the matte stock.");
    await expect(sheet).toContainText("proof-v1.pdf");
    await expect(sheet).not.toContainText("PKR");
    await floor.goto(jobUrl);

    // QC is only possible once the job is completed.
    await expect(
      floor.getByText("Quality checks are recorded once the job is marked completed."),
    ).toBeVisible();
    await floor.getByRole("button", { name: "Mark completed" }).click();
    await expect(floor.getByText("Job is now: Completed.")).toBeVisible();

    // QC fails, with a photo.
    await floor.getByLabel("Fail").check();
    await floor.getByRole("button", { name: "Record quality check" }).click();
    await expect(floor.getByText("Say what was wrong.")).toBeVisible();
    await floor.getByLabel("Notes (required unless it passed)").fill("Colour is too light.");
    await floor.getByLabel("Checks done (one per line)").fill("Colour\nCut size");
    await floor.getByLabel("Quantity inspected").fill("100");
    await floor.getByLabel("Quantity rejected").fill("40");
    await floor
      .getByLabel("Photos")
      .setInputFiles({ name: "qc.png", mimeType: "image/png", buffer: PNG });
    await floor.getByRole("button", { name: "Record quality check" }).click();
    await expect(floor.getByText("Quality check recorded.")).toBeVisible({ timeout: 20_000 });
    const firstQc = floor.getByTestId("qc-row").first();
    await expect(firstQc.getByText("Failed")).toBeVisible();
    await expect(firstQc.getByText("Colour is too light.")).toBeVisible();
    await expect(firstQc.getByRole("button", { name: "Photo 1" })).toBeVisible();
    await expect(floor.getByText("The last check did not pass.")).toBeVisible();

    // The order cannot be ready for dispatch with a failed check.
    await moveOrder(floor, orderId, "quality_check");
    await expect(floor.getByText("Quality check", { exact: true }).first()).toBeVisible();
    await moveOrder(floor, orderId, "ready_for_dispatch");
    await expect(floor.getByText(/passed quality check before dispatch/i)).toBeVisible();

    // Rework: order back into production, job reopened and completed again, then a pass.
    await moveOrder(floor, orderId, "in_production");
    await expect(floor.getByText("In production", { exact: true }).first()).toBeVisible();
    await floor.goto(jobUrl);
    await floor.getByRole("button", { name: "Rework (reopen job)" }).click();
    await expect(floor.getByText("Job is now: In progress.")).toBeVisible();
    await floor.getByRole("button", { name: "Mark completed" }).click();
    await expect(floor.getByText("Job is now: Completed.")).toBeVisible();
    await expect(floor.getByLabel("Checks done (one per line)")).toHaveValue("Colour\nCut size");
    await floor.getByRole("button", { name: "Record quality check" }).click();
    await expect(floor.getByText("Quality check recorded.")).toBeVisible();
    await expect(floor.getByTestId("qc-row").first().getByText("Passed")).toBeVisible();
    await expect(floor.getByTestId("qc-row")).toHaveCount(2);

    await moveOrder(floor, orderId, "quality_check");
    await expect(floor.getByText("Quality check", { exact: true }).first()).toBeVisible();
    await moveOrder(floor, orderId, "ready_for_dispatch");
    await expect(floor.getByText("Ready to dispatch", { exact: true }).first()).toBeVisible();

    // Partners are admin-only.
    await floor.goto("/admin/partners");
    await expect(floor.getByRole("heading", { name: /not in print/i })).toBeVisible();
    await floorCtx.close();

    await admin.goto("/admin/partners");
    await admin.getByLabel("Name").fill(`E2E Foil Works ${Date.now()}`);
    await admin.getByLabel("Phone").fill("+92 300 0000000");
    await admin.getByRole("button", { name: "Add partner" }).click();
    await expect(admin.getByText("Partner added.")).toBeVisible();
    await adminCtx.close();

    // The customer sees progress, not job cards.
    await page.reload();
    await expect(page.getByText("Ready to dispatch").first()).toBeVisible();
    await expect(page.getByText(/JOB-/)).toHaveCount(0);
  });
});
