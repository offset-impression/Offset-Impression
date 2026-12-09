import { expect, test, type Page } from "@playwright/test";

import { PASSWORD, createUser, makeStaff, uniqueEmail } from "./support";

// A real 2×2 PNG, so the upload goes through storage's type and size checks.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==",
  "base64",
);

async function signInAs(page: Page, role: "admin" | "production") {
  const email = uniqueEmail(`cat-${role}`);
  await makeStaff(await createUser(email), role);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("catalogue management", () => {
  test("admin creates a product with questions and a picture, shows it, then hides it", async ({
    page,
  }) => {
    const tag = Math.random().toString(36).slice(2, 8);
    const name = `E2E Hang Tags ${tag}`;
    const slug = `e2e-hang-tags-${tag}`;
    await signInAs(page, "admin");

    await page.goto("/admin/catalogue");
    const labels = page.getByRole("main").locator("section").filter({ hasText: "Garment Labels" });
    await labels.getByRole("link", { name: "+ Add product" }).click();
    await expect(page.getByRole("heading", { name: "New product" })).toBeVisible();
    await page.getByRole("textbox", { name: "Name" }).fill(name);
    await expect(page.getByRole("textbox", { name: "Web address" })).toHaveValue(slug);
    await page
      .getByRole("textbox", { name: /Short summary/ })
      .fill("Test product created by the automated tests.");
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page.getByText("Product created.")).toBeVisible();

    // Picture
    await page
      .locator('input[type="file"]')
      .setInputFiles({ name: "front.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByText("Pictures added.")).toBeVisible();
    await expect(page.getByText("Main", { exact: true })).toBeVisible();

    // Questions
    await page.getByRole("link", { name: "Edit questions" }).click();
    await expect(page.getByRole("heading", { name: "Enquiry questions" })).toBeVisible();
    await page.getByRole("button", { name: "+ Add a question" }).click();
    await page.getByRole("textbox", { name: "Question", exact: true }).fill("Quantity required");
    await page.getByRole("combobox", { name: "Type of answer" }).selectOption("number");
    await page.getByRole("checkbox", { name: "Customers must answer" }).check();
    await page.getByRole("spinbutton", { name: /Lowest allowed/ }).fill("500");
    await page.getByRole("button", { name: "+ Add a question" }).click();
    await page.getByRole("textbox", { name: "Question", exact: true }).fill("Material");
    await page.getByRole("combobox", { name: "Type of answer" }).selectOption("select");
    await page.getByRole("textbox", { name: "Options (one per line)" }).fill("Art card\nKraft");
    const preview = page.getByRole("region", { name: /Preview/ });
    await expect(preview.getByText("Quantity required")).toBeVisible();
    await expect(preview.getByRole("option", { name: "Kraft" })).toBeAttached();
    await page.getByRole("button", { name: "Save form" }).click();
    await expect(page.getByText("Form saved.")).toBeVisible();

    // A broken question cannot be saved.
    await page.getByRole("button", { name: "+ Add a question" }).click();
    await page.getByRole("combobox", { name: "Type of answer" }).selectOption("select");
    await expect(page.getByText(/Question 3: /)).toBeVisible();
    await expect(page.getByRole("button", { name: "Save form" })).toBeDisabled();
    await page.getByRole("button", { name: "Remove question 3" }).click();

    // Hidden products are not on the website.
    await page.goto(`/products/${slug}`);
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();

    await page.goBack();
    await page.goto("/admin/catalogue");
    await page.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.getByRole("button", { name: "Show on website" }).click();
    await expect(page.getByText("Shown on website")).toBeVisible();

    // The website refreshes in the background: the first visit may still show the old page.
    await expect(async () => {
      await page.goto(`/products/${slug}`);
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    await expect(page.locator('img[src*="front.png"]').first()).toBeVisible();

    await page.goto("/admin/catalogue");
    await page.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.getByRole("button", { name: "Hide from website" }).click();
    await expect(page.getByRole("button", { name: "Show on website" })).toBeVisible();
    await expect(async () => {
      await page.goto(`/products/${slug}`);
      await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible({
        timeout: 1000,
      });
    }).toPass({ timeout: 15_000 });
  });

  test("admin adds a service, which stays hidden", async ({ page }) => {
    const name = `E2E Service ${Math.random().toString(36).slice(2, 8)}`;
    await signInAs(page, "admin");
    await page.goto("/admin/catalogue");
    const add = page.getByRole("main").locator("section").filter({ hasText: "Add a service" });
    await add.getByRole("textbox", { name: "Name" }).fill(name);
    await add.getByRole("button", { name: "Add service" }).click();
    await expect(page.getByText(`"${name}" added.`)).toBeVisible();
    await expect(page.getByRole("link", { name })).toBeVisible();

    // A second service with the same web address is refused with a clear message.
    await add.getByRole("textbox", { name: "Name" }).fill(name);
    await add.getByRole("button", { name: "Add service" }).click();
    await expect(page.getByText("Another service already uses this web address.")).toBeVisible();
  });

  test("production staff cannot open the catalogue", async ({ page }) => {
    await signInAs(page, "production");
    await expect(page.getByRole("link", { name: "Catalogue" })).toHaveCount(0);
    await page.goto("/admin/catalogue");
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();
  });
});
