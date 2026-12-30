import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/services",
  "/services/garment-labels",
  "/products/sample-garment-labels",
  "/about",
  "/capabilities",
  "/industries",
  "/process",
  "/bulk-orders",
  "/box-studio",
  "/contact",
  "/quote",
  "/privacy",
  "/terms",
];

test.describe("public website", () => {
  for (const path of PAGES) {
    test(`${path} loads with one heading and no sideways scrolling`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  // With Cache Components the static shell streams first, so an unknown slug may arrive with
  // status 200; Next.js then marks the not-found page noindex (docs: loading.js "Status codes").
  for (const path of ["/services/not-a-service", "/products/not-a-product"]) {
    test(`${path} shows the not-found page and is not indexed`, async ({ page }) => {
      const response = await page.goto(path);
      expect([200, 404]).toContain(response?.status());
      await expect(page.getByRole("heading", { name: /not in print/ })).toBeVisible();
      await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
    });
  }

  test("workshop footage plays as you scroll", async ({ page }) => {
    await page.goto("/");
    const machines = page.getByTestId("machine");
    await expect(machines).toHaveCount(2);
    await expect(page.getByRole("heading", { name: "Offset printing" })).toBeVisible();
    const video = machines.first().locator("video");
    await expect(video).toHaveAttribute("src", "/machines/offset-press.mp4");
    // Scroll to the middle of the first machine: its clip should have moved forward. The
    // page is heavy with 3D on slow test machines, so keep scrolling there until it loads.
    const toMiddle = () =>
      machines.first().evaluate((el) => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, top + (el.getBoundingClientRect().height - window.innerHeight) / 2);
      });
    await expect
      .poll(
        async () => {
          await toMiddle();
          return video.evaluate((v: HTMLVideoElement) => v.currentTime);
        },
        { timeout: 30_000 },
      )
      .toBeGreaterThan(3);
  });

  test("the carton story steps follow the scroll", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section[aria-labelledby=sheet-to-box]");
    await expect(
      page.getByRole("heading", { name: "From printed sheet to finished box." }),
    ).toBeVisible();
    const steps = section.getByTestId("carton-step");
    await expect(steps).toHaveCount(3);
    await section.evaluate((el) => {
      const r = el.getBoundingClientRect();
      window.scrollTo(0, r.top + window.scrollY + (r.height - window.innerHeight) * 0.95);
    });
    await expect(steps.nth(2)).toHaveAttribute("aria-current", "step");
  });

  test("the Instagram page is linked", async ({ page }) => {
    await page.goto("/contact");
    const link = page.getByRole("main").getByRole("link", { name: "@offset.impression" });
    await expect(link).toHaveAttribute("href", "https://www.instagram.com/offset.impression/");
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: /Instagram @offset\.impression/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: /TikTok @offset\.impression/ }),
    ).toHaveAttribute("href", "https://www.tiktok.com/@offset.impression");
  });

  test("capabilities shows real workshop photos", async ({ page }) => {
    await page.goto("/capabilities");
    await expect(page.getByRole("img", { name: /offset press, in our workshop/ })).toBeVisible();
    await expect(
      page.getByRole("img", { name: /die-cutting and creasing, in our workshop/ }),
    ).toBeVisible();
  });

  test("sample products are labelled as samples", async ({ page }) => {
    await page.goto("/products/sample-garment-labels");
    await expect(page.getByText("Sample product for testing")).toBeVisible();
  });

  test("a product's quote button pre-selects its service", async ({ page }) => {
    await page.goto("/products/sample-garment-labels");
    await page.getByRole("main").getByRole("link", { name: "Request a quote" }).first().click();
    await expect(page).toHaveURL(/type=garment-labels/);
    await expect(page.getByRole("heading", { name: /Details/ })).toBeVisible();
    await expect(page.getByLabel("Label type")).toBeVisible();
  });
});

test.describe("quote request", () => {
  test("a visitor can send a request with artwork and gets a reference", async ({
    page,
  }, testInfo) => {
    await page.goto("/quote");
    await page.getByRole("radio", { name: "Garment Labels" }).check({ force: true });
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2: details, with a validation error first.
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Please enter a number, e.g. 5000.")).toBeVisible();
    await page.getByLabel("Quantity").fill("5000");
    await page.getByLabel("Label type").selectOption("Woven");
    await page.getByLabel("Label size").fill("50 × 20 mm");
    await page.locator('input[type="file"]').setInputFiles({
      name: "artwork.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 test artwork"),
    });
    await expect(page.getByRole("button", { name: "Remove artwork.pdf" })).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3: contact details. Unique phone per run keeps the per-number throttle happy.
    const phone = `0300 ${String(Date.now()).slice(-6)}${testInfo.project.name === "mobile" ? 1 : 2}`;
    await page.getByLabel("Your name").fill("E2E Visitor");
    await page.getByLabel("Phone or WhatsApp").fill(phone);
    await page.waitForTimeout(3100); // the form rejects submissions faster than a person could type
    await page.getByRole("button", { name: "Send request" }).click();

    await expect(page).toHaveURL(/\/quote\/thank-you\?ref=QR-\d{4}-\d{5}$/, { timeout: 20_000 });
    await expect(page.getByText(/^QR-\d{4}-\d{5}$/)).toBeVisible();
    await expect(page.getByText("Some files did not upload")).toHaveCount(0);
  });
});
