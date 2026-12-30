import { expect, test } from "@playwright/test";

const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001";

test.describe("PortfolioTrack smoke coverage", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/_next/image**", (route) => route.abort());
  });

  test("opens the dashboard with portfolio navigation", async ({ page }) => {
    // Allow Next to compile both the redirect and the streamed portfolio route on a cold start.
    test.setTimeout(60_000);
    await page.goto(baseUrl);
    await page.waitForURL("**/portfolio/all");
    await expect(page.getByRole("heading", { level: 1, name: /^(Overview|ภาพรวม)$/ })).toBeVisible({
      timeout: 30_000,
    });

    await expect(page.locator('.pt-header nav a[href="/portfolios"]')).toBeVisible();
    await expect(page.getByRole("link", { name: /^(transactions|ธุรกรรม)$/i })).toBeVisible();
    await expect(page.locator(".pt-brand")).toHaveText("PortfolioTrack");
    await page.getByRole("button", { name: /Toggle balances|ซ่อนหรือแสดงยอดเงิน/ }).click();
    await expect(page.locator(".pt-amount")).toHaveText("••••••");
    await page.getByRole("button", { name: /Toggle balances|ซ่อนหรือแสดงยอดเงิน/ }).click();
    const compare = page.locator(".pt-tabs button").last();
    await compare.click();
    await expect(compare).toHaveAttribute("aria-pressed", "true");
  });

  test("navigates to holdings on a narrow screen without losing the portfolio", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(baseUrl + "/portfolio/all");
    const chart = page.locator(".pt-line");
    await expect(chart.getByRole("button", { name: "6M" })).toHaveAttribute("aria-pressed", "true");
    const plot = chart.locator(".pt-plot .recharts-surface").first();
    if (await chart.locator(".pt-plot").count()) {
      await expect(plot).toBeVisible();
      const bounds = await plot.boundingBox();
      const summary = await chart.locator(".pt-chart-stats").boundingBox();
      if (bounds && summary) expect(bounds.y + bounds.height).toBeLessThanOrEqual(summary.y + 1);
    }
    const link = page.locator(".pt-header nav a[href='/portfolio/all/holdings']");
    await expect(link).toBeVisible();
    await link.click();
    await page.waitForURL("**/portfolio/all/holdings");
    await expect(
      page.getByRole("heading", { level: 1, name: /^(Holdings|สินทรัพย์)$/ }),
    ).toBeVisible();
    await expect(page.locator(".pt-choice select")).toHaveValue("all");
    await page.goto(baseUrl + "/holdings");
    await expect(page).toHaveURL(baseUrl + "/portfolio/all/holdings");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });

  test("opens transactions and drills into an asset detail page", async ({ page }) => {
    await page.goto(`${baseUrl}/transactions`);

    const instrumentLinks = page.locator("a.instrument-cell-link");
    await expect(instrumentLinks.first()).toBeVisible();

    const firstInstrument = instrumentLinks.first();
    const href = await firstInstrument.getAttribute("href");
    const symbol = (await firstInstrument.locator("strong").innerText()).trim();

    expect(href).toMatch(/^\/assets\/[^/]+$/);

    await firstInstrument.click();
    await page.waitForURL(/\/assets\/[^/]+$/);

    await expect(page.getByText(symbol, { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Asset detail", { exact: true })).toBeVisible();
  });

  test("keeps the admin login route reachable", async ({ page }) => {
    await page.goto(`${baseUrl}/login`);

    await expect(page.getByRole("textbox", { name: /username/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in|login|เข้าสู่ระบบ/i })).toBeVisible();
  });
});
