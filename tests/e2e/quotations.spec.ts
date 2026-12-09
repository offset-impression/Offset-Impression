import { expect, test } from "@playwright/test";

import { customer, sendProductEnquiry, staffPage } from "./flows";
import { restSelect } from "./support";

const inDays = (n: number) => {
  const d = new Date(Date.now() + n * 86_400_000);
  return d.toISOString().slice(0, 10);
};

test.describe("quotations", () => {
  test("admin quotes an enquiry, the customer accepts, and the order keeps the same totals", async ({
    page,
    browser,
  }) => {
    await customer(page, "qt-cust");
    const enquiryId = await sendProductEnquiry(page, `Woven labels for quote ${Date.now()}`);

    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "qt-admin");
    await admin.goto(`/admin/enquiries/${enquiryId}`);
    await admin.getByRole("button", { name: "Create quotation" }).click();
    await expect(admin).toHaveURL(/\/admin\/quotes\/[0-9a-f-]{36}$/);
    await expect(admin.getByText("The customer cannot see this yet.")).toBeVisible();
    const quoteUrl = admin.url();

    // The first line comes from the enquiry; set its price.
    await expect(admin.getByRole("textbox", { name: "Quantity" }).first()).toHaveValue("5000");
    await admin.getByRole("textbox", { name: "Unit price" }).first().fill("3.5");
    await admin.getByRole("button", { name: "Save line" }).click();
    await expect(admin.getByText("Line saved.")).toBeVisible();

    // Internal cost: admin only.
    const secret = `SECRET-COST-${Date.now()}`;
    await admin.getByRole("textbox", { name: "Unit cost" }).fill("2.25");
    await admin.getByRole("textbox", { name: "Cost notes" }).fill(secret);
    await admin.getByRole("button", { name: "Save internal cost" }).click();
    await expect(admin.getByText("Internal cost saved.")).toBeVisible();
    await expect(admin.getByTestId("margin-1")).toContainText("(35.7%)");

    // Sending without a validity date is refused by the database.
    await admin.getByRole("button", { name: "Send to customer" }).click();
    await expect(admin.getByText(/validity date/i)).toBeVisible();

    await admin.getByLabel("Valid until").fill(inDays(14));
    await admin.getByLabel("Deposit before production").fill("5000");
    await admin.getByLabel("Terms").fill("50% deposit before production. Balance before dispatch.");
    await admin.getByRole("button", { name: "Save details" }).click();
    await expect(admin.getByText("Details saved.")).toBeVisible();
    await admin.getByRole("button", { name: "Send to customer" }).click();
    await expect(admin.getByText("Sent, waiting for the customer").first()).toBeVisible();
    await adminCtx.close();

    // The customer sees it, without any internal cost data in the page.
    await page.goto("/account/quotes");
    await page.getByRole("link", { name: /^QT-/ }).first().click();
    await expect(page.getByRole("heading", { name: /^Quotation QT-/ })).toBeVisible();
    await expect(page.getByText("Waiting for your reply").first()).toBeVisible();
    await expect(page.getByText(/17,500\.00/).first()).toBeVisible();
    const customerQuoteUrl = page.url();
    const html = await (await page.request.get(customerQuoteUrl)).text();
    expect(html).toContain("17,500.00");
    expect(html).not.toContain(secret);
    expect(html).not.toContain("2.25");
    expect(html).not.toMatch(/unit_cost|quotation_item_costs|Internal cost/i);

    // Accepting needs the confirmation tick.
    await page.getByRole("button", { name: "Accept quotation" }).click();
    await expect(page.getByText("Please confirm you accept the prices and terms.")).toBeVisible();
    await page.getByRole("checkbox", { name: /I accept this quotation/ }).check();
    await page.getByRole("textbox", { name: /purchase order/ }).fill("PO-7781");
    await page.getByRole("button", { name: "Accept quotation" }).click();
    await expect(page.getByText("Thank you, your order is confirmed.")).toBeVisible();
    await expect(page.getByText(/ORD-\d{4}-\d{5}/).first()).toBeVisible();

    const quoteId = quoteUrl.split("/").pop();
    const [order] = await restSelect<{
      total: number;
      deposit_required_amount: number;
      customer_po_reference: string;
    }>(
      `orders?quotation_id=eq.${quoteId}&select=total,deposit_required_amount,customer_po_reference`,
    );
    const [quote] = await restSelect<{ total: number; status: string }>(
      `quotations?id=eq.${quoteId}&select=total,status`,
    );
    expect(quote.status).toBe("accepted");
    expect(order.total).toBe(quote.total);
    expect(order.total).toBe(17500);
    expect(order.deposit_required_amount).toBe(5000);
    expect(order.customer_po_reference).toBe("PO-7781");
  });

  test("a revision replaces the earlier version; the customer can decline", async ({
    page,
    browser,
  }) => {
    await customer(page, "qt-rev");
    const enquiryId = await sendProductEnquiry(page, `Care labels, revision test ${Date.now()}`);

    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await staffPage(admin, "admin", "qt-rev-admin");
    await admin.goto(`/admin/enquiries/${enquiryId}`);
    await admin.getByRole("button", { name: "Create quotation" }).click();
    await expect(admin.getByText("The customer cannot see this yet.")).toBeVisible();
    await admin.getByRole("textbox", { name: "Unit price" }).first().fill("4");
    await admin.getByRole("button", { name: "Save line" }).click();
    await expect(admin.getByText("Line saved.")).toBeVisible();
    await admin.getByLabel("Valid until").fill(inDays(7));
    await admin.getByRole("button", { name: "Save details" }).click();
    await expect(admin.getByText("Details saved.")).toBeVisible();
    await admin.getByRole("button", { name: "Send to customer" }).click();
    await expect(admin.getByText("Sent, waiting for the customer").first()).toBeVisible();

    await admin.getByRole("button", { name: "Create a revision" }).click();
    await expect(admin.getByRole("heading", { name: /rev 2$/ })).toBeVisible();
    await admin.getByRole("textbox", { name: "Unit price" }).first().fill("3.8");
    await admin.getByRole("button", { name: "Save line" }).click();
    await expect(admin.getByText("Line saved.")).toBeVisible();
    await admin.getByLabel("Valid until").fill(inDays(7));
    await admin.getByRole("button", { name: "Save details" }).click();
    await expect(admin.getByText("Details saved.")).toBeVisible();
    await admin.getByRole("button", { name: "Send to customer" }).click();
    await expect(admin.getByText("Sent, waiting for the customer").first()).toBeVisible();
    await expect(admin.getByText("Replaced by a revision")).toBeVisible();
    await adminCtx.close();

    await page.goto("/account/quotes");
    await expect(page.getByRole("row", { name: /rev 2 .* Waiting for your reply/ })).toBeVisible();
    await expect(page.getByRole("row", { name: /Replaced by a newer version/ })).toBeVisible();
    await page.getByRole("link", { name: /rev 2$/ }).click();
    await expect(page.getByText(/19,000\.00/).first()).toBeVisible();
    await page.getByRole("textbox", { name: /Reason/ }).fill("Found a closer supplier.");
    await page.getByRole("button", { name: "Decline quotation" }).click();
    await expect(page.getByText("You declined this quotation.")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Declined", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Accept quotation" })).toHaveCount(0);
  });

  test("production staff cannot open quotations", async ({ page }) => {
    await staffPage(page, "production", "qt-prod");
    await expect(page.getByRole("link", { name: "Quotations" })).toHaveCount(0);
    await page.goto("/admin/quotes");
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();
  });
});
