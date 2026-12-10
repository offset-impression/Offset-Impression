import { expect, test, type Page } from "@playwright/test";

import { PASSWORD, createUser, latestEmailLink, makeStaff, uniqueEmail } from "./support";

async function signIn(page: Page, email: string, next?: string) {
  await page.goto(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("signed-in areas", () => {
  test("signed-out visitors are sent to sign in", async ({ page }) => {
    for (const path of ["/account", "/admin", "/onboarding"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp(`/sign-in\\?next=${encodeURIComponent(path)}`));
    }
  });

  test("sign up, confirm email, set up a business account and add an address", async ({ page }) => {
    const email = uniqueEmail("signup");
    await page.goto("/sign-up");
    await page.getByLabel("Your name").fill("Sara Khan");
    await page.getByLabel("Phone or WhatsApp").fill("0300 1234567");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText(`We have sent a confirmation link to ${email}`)).toBeVisible();

    await page.goto(await latestEmailLink(email));
    await expect(page).toHaveURL(/\/onboarding/);
    await expect(page.getByRole("heading", { name: "Set up your account" })).toBeVisible();

    await page.getByText("A business", { exact: true }).click();
    await page.getByLabel("Business name").fill("Khan Textiles");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/account\?welcome=1/);
    await expect(page.getByText("Your account is ready.")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Hello, Sara/ })).toBeVisible();

    await page.goto("/account/addresses");
    const form = page.getByRole("main");
    await form.getByLabel("Recipient name").fill("Sara Khan");
    await form.getByLabel("Street address").fill("Plot 12, Sector 7");
    await form.getByLabel("City").fill("Karachi");
    await form.getByRole("button", { name: "Add address" }).click();
    await expect(page.locator("address").getByText(/Plot 12, Sector 7/)).toBeVisible();
    await expect(page.getByText("Default", { exact: true })).toBeVisible();

    // Customers cannot open the staff dashboard.
    const res = await page.goto("/admin");
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();
    expect(res?.status()).not.toBe(500);
  });

  test("an email link that lands on the home page still finishes", async ({ page }) => {
    // Supabase falls back to the home page when the redirect URL is not allowed.
    await page.goto("/?code=not-a-real-code");
    await expect(page).toHaveURL(/\/sign-in\?confirmed=1/);
    await expect(page.getByText("Email confirmed. Please sign in.")).toBeVisible();
  });

  test("a wrong password shows a clear message", async ({ page }) => {
    const email = uniqueEmail("wrong");
    await createUser(email);
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("not-the-password1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("The email or password is not correct.")).toBeVisible();
  });

  test("staff sign in to the dashboard and admins can manage staff", async ({ page }) => {
    const email = uniqueEmail("admin");
    await makeStaff(await createUser(email, "Owner Admin"), "admin");
    await signIn(page, email);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Work queues" })).toBeVisible();

    await page.getByRole("link", { name: "Staff", exact: true }).first().click();
    await expect(page.getByText(email)).toBeVisible();
    // Wide tables scroll inside their box; the page itself never scrolls sideways.
    expect(
      await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth),
    ).toBe(0);

    const helper = uniqueEmail("prod");
    const helperName = `Press Operator ${helper.slice(4, 22)}`;
    await createUser(helper, helperName);
    await page.getByLabel("Their sign-in email").fill(helper);
    await page.getByRole("button", { name: "Add to staff" }).click();
    await expect(page.getByText(`${helper} can now use the dashboard.`)).toBeVisible();
    await expect(page.getByText(helperName)).toBeVisible();
  });

  test("production staff cannot open admin-only pages", async ({ page }) => {
    const email = uniqueEmail("press");
    await makeStaff(await createUser(email), "production");
    await signIn(page, email);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/staff");
    await expect(page.getByRole("heading", { name: /not in print/i })).toBeVisible();
  });

  test("sign in returns you to the page you asked for", async ({ page }) => {
    const email = uniqueEmail("next");
    await createUser(email);
    await signIn(page, email, "/account/profile");
    // No account yet, so the profile page sends the person to set one up first.
    await expect(page).toHaveURL(/\/onboarding/);
  });
});
