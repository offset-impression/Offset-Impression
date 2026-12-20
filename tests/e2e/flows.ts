import { expect, type Page } from "@playwright/test";

import { PASSWORD, createUser, makeStaff, uniqueEmail } from "./support";

export const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
export const PRODUCT = "/account/enquiries/new?product=sample-garment-labels";

export async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** A customer with a business account, signed in. */
export async function customer(page: Page, tag: string) {
  const email = uniqueEmail(tag);
  await createUser(email, "Ayesha Test");
  await signIn(page, email);
  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByText("A business", { exact: true }).click();
  await page.getByLabel("Business name").fill(`E2E ${tag} Traders`);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/account\?welcome=1/, { timeout: 20_000 });
  return email;
}

export async function productEnquiry(page: Page, description: string) {
  await page.goto(PRODUCT);
  const about = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: /^About your/ }) })
    .last();
  await expect(about).toBeVisible();
  await about.getByLabel("Quantity required").fill("5000");
  await about.getByLabel("Describe what you need").fill(description);
}

export async function staffPage(page: Page, role: "admin" | "production", tag: string) {
  const email = uniqueEmail(tag);
  await makeStaff(await createUser(email), role);
  await signIn(page, email);
  await expect(page).toHaveURL(/\/admin$/);
}

/** Customer sends the sample product enquiry; returns its id. */
export async function sendProductEnquiry(page: Page, description: string) {
  await productEnquiry(page, description);
  await page.getByRole("button", { name: "Send this enquiry now" }).click();
  await expect(page.getByText("Enquiry sent.")).toBeVisible({ timeout: 30_000 });
  return page.url().replace(/\?.*$/, "").split("/").pop()!;
}

export const inDays = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Admin page: quote an enquiry at `unitPrice` and send it. Leaves the admin page on the
 * sent quotation and returns its id.
 */
export async function quoteEnquiry(
  admin: Page,
  enquiryId: string,
  opts: { unitPrice: string; deposit?: string; noArtwork?: boolean },
) {
  await admin.goto(`/admin/enquiries/${enquiryId}`);
  await admin.getByRole("button", { name: "Create quotation" }).click();
  await expect(admin.getByText("The customer cannot see this yet.")).toBeVisible();
  await admin.getByRole("textbox", { name: "Unit price" }).first().fill(opts.unitPrice);
  if (opts.noArtwork)
    await admin.getByLabel("Needs artwork approval before production").first().uncheck();
  await admin.getByRole("button", { name: "Save line" }).click();
  await expect(admin.getByText("Line saved.")).toBeVisible();
  await admin.getByLabel("Valid until").fill(inDays(14));
  if (opts.deposit) await admin.getByLabel("Deposit before production").fill(opts.deposit);
  await admin.getByRole("button", { name: "Save details" }).click();
  await expect(admin.getByText("Details saved.")).toBeVisible();
  await admin.getByRole("button", { name: "Send to customer" }).click();
  await expect(admin.getByText("Sent, waiting for the customer").first()).toBeVisible();
  return admin.url().split("/").pop()!;
}

/** Customer page: accept a quotation; returns the order id. */
export async function acceptQuote(page: Page, quoteId: string) {
  await page.goto(`/account/quotes/${quoteId}`);
  await page.getByRole("checkbox", { name: /I accept this quotation/ }).check();
  await page.getByRole("button", { name: "Accept quotation" }).click();
  await expect(page.getByText("Thank you, your order is confirmed.")).toBeVisible();
  await page.getByRole("link", { name: /^ORD-/ }).click();
  await expect(page.getByRole("heading", { name: /^Order ORD-/ })).toBeVisible();
  return page.url().split("/").pop()!;
}

/** Staff: move an order to the next status from its page; checks it moved unless `fails`. */
export async function moveOrder(page: Page, orderId: string, to: string, fails = false) {
  await page.goto(`/admin/orders/${orderId}`);
  await expect(page.getByRole("heading", { name: /^ORD-/ })).toBeVisible();
  const select = page.getByLabel("Next step");
  await select.selectOption(to);
  await page.getByRole("button", { name: "Update status" }).click();
  if (!fails) await expect(select.locator(`option[value="${to}"]`)).toHaveCount(0);
}
