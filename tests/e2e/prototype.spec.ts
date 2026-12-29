import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const prototype = pathToFileURL(resolve("public/test.html")).href;

test("the public test path serves only the standalone prototype", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const unexpected: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.origin !== origin ||
      request.method() !== "GET" ||
      (url.pathname !== "/test" && !url.pathname.startsWith("/test/"))
    ) {
      unexpected.push(request.url());
    }
  });
  const response = await page.goto("/test");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/PortfolioTrack · Prototype/);
  await expect(page.locator(".ring strong")).toHaveText("8");
  await expect(page.locator(".grid")).toHaveCSS("display", "grid");
  await page.getByRole("link", { name: "ธุรกรรม", exact: true }).click();
  await expect(page).toHaveURL(/\/test#transactions$/);
  await expect(page.locator(".ledger tbody tr")).toHaveCount(8);
  expect(unexpected).toEqual([]);
});

test("prototype stays offline and supports portfolio drilldown on mobile", async ({ page }) => {
  const network: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route(/^https?:/, (route) => {
    network.push(route.request().url());
    return route.abort();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(prototype);
  await page.getByRole("button", { name: "เปรียบเทียบ" }).click();
  await page.getByRole("button", { name: "1M", exact: true }).click();
  await expect(page.getByText("S&P 500", { exact: true })).toBeVisible();
  await page.locator(".graph").press("ArrowLeft");
  await expect(page.locator(".tip")).toBeVisible();
  await page.getByLabel("พอร์ต", { exact: true }).selectOption("2");
  await expect(page.locator(".ring strong")).toHaveText("3");
  await page.getByRole("link", { name: "ดูทั้งหมด" }).click();
  await page.getByRole("searchbox").fill("AAPL");
  await page.getByRole("link", { name: /AAPL80/ }).click();
  await expect(page.getByText("หุ้นอ้างอิง", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "เปลี่ยนเป็นภาษาอังกฤษ" }).click();
  await page.getByRole("button", { name: "Change theme" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.getByText("Your position")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(network).toEqual([]);
  expect(errors).toEqual([]);
});

test("demo trades update only this tab and reject selling more than held", async ({ page }) => {
  await page.goto(prototype);
  await page.getByRole("link", { name: "จัดการพอร์ต" }).click();
  await page.getByRole("button", { name: "สร้างพอร์ต" }).click();
  await page.getByLabel("ชื่อพอร์ต").fill("Test portfolio");
  await page.getByRole("button", { name: "บันทึก" }).click();
  await page
    .locator("section")
    .filter({ hasText: "Test portfolio" })
    .getByRole("button", { name: "ดูพอร์ต" })
    .click();
  await expect(page.getByText("เพิ่มธุรกรรมแรกเพื่อเริ่มติดตามพอร์ตนี้")).toBeVisible();
  await page.getByRole("button", { name: "เพิ่มธุรกรรม" }).click();
  const modal = page.getByRole("dialog");
  await modal.locator('[name="side"]').selectOption("sell");
  await modal.getByRole("button", { name: "บันทึกรายการ" }).click();
  await expect(modal.locator('[name="qty"]:invalid')).toBeVisible();
  await modal.locator('[name="side"]').selectOption("buy");
  await modal.getByRole("button", { name: "บันทึกรายการ" }).click();
  await expect(page.locator(".ring strong")).toHaveText("1");
  await page.getByRole("link", { name: "ธุรกรรม", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.reload();
  await expect(page.locator('select[data-select="book"] option')).toHaveCount(3);
});
