import { expect, test, type Page } from "@playwright/test";

import { PASSWORD, createUser, makeStaff, uniqueEmail } from "./support";

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
const PRODUCT = "/account/enquiries/new?product=sample-garment-labels";

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** A customer with a business account, signed in. */
async function customer(page: Page, tag: string) {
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

async function productEnquiry(page: Page, description: string) {
  await page.goto(PRODUCT);
  const about = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: /^About your/ }) })
    .last();
  await expect(about).toBeVisible();
  await about.getByLabel("Quantity required").fill("5000");
  await about.getByLabel("Describe what you need").fill(description);
}

test.describe("customer enquiries", () => {
  test("send a product enquiry with a file, see it, and other customers cannot", async ({
    page,
    browser,
  }) => {
    await customer(page, "enq-a");
    const description = `Woven labels, two colours ${Date.now()}`;
    await productEnquiry(page, description);
    await page.locator("input[type=file]").setInputFiles({
      name: "label artwork.pdf",
      mimeType: "application/pdf",
      buffer: PDF,
    });
    await expect(page.getByText("label artwork.pdf")).toBeVisible();
    await page.getByRole("button", { name: "Send enquiry" }).click();

    await expect(page).toHaveURL(/\/account\/enquiries\/[0-9a-f-]{36}\?sent=1$/, {
      timeout: 30_000,
    });
    await expect(page.getByText("Enquiry sent.")).toBeVisible();
    await expect(page.getByText(description)).toBeVisible();
    await expect(page.getByText("5,000", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "label artwork.pdf" })).toBeVisible();
    await expect(page.getByText("Received")).toBeVisible();
    const url = page.url().replace(/\?.*$/, "");

    // The file downloads through a short-lived signed link.
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "label artwork.pdf" }).click();
    expect((await download).suggestedFilename()).toBe("label artwork.pdf");

    // The list shows it too.
    await page.goto("/account/enquiries");
    await expect(
      page.getByRole("row", { name: /Garment Labels enquiry .* Received/ }),
    ).toBeVisible();

    // Another customer gets "not found", not the enquiry.
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await customer(otherPage, "enq-b");
    await otherPage.goto(url);
    await expect(otherPage.getByRole("heading", { name: /not in print/i })).toBeVisible();
    await expect(otherPage.getByText(description)).toHaveCount(0);
    await other.close();

    // The owner can cancel while it is open.
    await page.goto(url);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Cancel enquiry" }).click();
    await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Cancel enquiry" })).toHaveCount(0);
  });

  test("the server rejects answers that break the product's rules", async ({ page }) => {
    await customer(page, "enq-bad");
    await productEnquiry(page, "Too few labels");
    // Bypass the browser's own checks to prove the server checks too.
    const qty = page.getByLabel("Quantity required");
    await qty.evaluate((el: HTMLInputElement) => {
      el.removeAttribute("min");
      el.removeAttribute("required");
      el.closest("form")?.setAttribute("novalidate", "");
    });
    await qty.fill("0");
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByText("Please check the highlighted answers.")).toBeVisible();
    await expect(page).toHaveURL(/\/enquiries\/new/);
  });

  test("send a custom request", async ({ page }) => {
    await customer(page, "enq-custom");
    await page.goto("/custom-quote");
    await page.getByRole("link", { name: "Send a custom request" }).click();
    await expect(page.getByRole("heading", { name: "What do you need?" })).toBeVisible();
    const title = `Gift box with foil logo ${Date.now()}`;
    await page.getByLabel("Short title").fill(title);
    await page.getByLabel("Quantity").fill("1,200");
    await page
      .getByLabel("Describe it")
      .fill("Rigid gift box, matte black, gold foil logo on the lid.");
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByText("Enquiry sent.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByText("1200").or(page.getByText("1,200"))).toBeVisible();
  });
});

test.describe("staff enquiry handling", () => {
  test("staff review, note and close an enquiry; the customer sees the reason, not the note", async ({
    page,
    browser,
  }) => {
    await customer(page, "enq-staff");
    const description = `Care labels for review ${Date.now()}`;
    await productEnquiry(page, description);
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByText("Enquiry sent.")).toBeVisible({ timeout: 30_000 });
    const url = page.url().replace(/\?.*$/, "");
    const id = url.split("/").pop()!;

    const staffCtx = await browser.newContext();
    const staff = await staffCtx.newPage();
    const staffEmail = uniqueEmail("enq-prod");
    await makeStaff(await createUser(staffEmail), "production");
    await signIn(staff, staffEmail);
    await expect(staff).toHaveURL(/\/admin$/);

    await staff.goto(`/admin/enquiries/${id}`);
    await expect(staff.getByText(description)).toBeVisible();
    await staff.getByRole("button", { name: "Mark as being reviewed" }).click();
    await expect(staff.getByText("Being reviewed").first()).toBeVisible();

    const note = `Check thread colour ${Date.now()}`;
    await staff.getByLabel("Add a note (staff only)").fill(note);
    await staff.getByRole("button", { name: "Add note" }).click();
    await expect(staff.getByText(note)).toBeVisible();

    await staff
      .getByLabel("Reason (the customer sees this)")
      .fill("We do not make woven labels this small.");
    await staff.getByRole("button", { name: "Close enquiry" }).click();
    await expect(staff.getByText("Closed", { exact: true }).first()).toBeVisible();
    await staffCtx.close();

    await page.goto(url);
    await expect(page.getByText("We closed this enquiry.")).toBeVisible();
    await expect(page.getByText("We do not make woven labels this small.")).toBeVisible();
    await expect(page.getByText(note)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Cancel enquiry" })).toHaveCount(0);
  });
});
