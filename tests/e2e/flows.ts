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
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Enquiry sent.")).toBeVisible({ timeout: 30_000 });
  return page.url().replace(/\?.*$/, "").split("/").pop()!;
}
