import { test, expect } from "@playwright/test";
import ExcelJS from "exceljs";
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

test("demo uses the real Excel template and preview, and accepts only a clean batch", async ({
  page,
}) => {
  const unexpected: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      request.method() !== "GET" ||
      (url.pathname !== "/test" && !url.pathname.startsWith("/test/"))
    )
      unexpected.push(request.url());
  });
  await page.goto("/test#transactions");
  await page.locator("[data-action=export]").click();
  const dialog = page.getByRole("dialog");
  const download = page.waitForEvent("download");
  await dialog.locator("#xlsx").click();
  const file = await download;
  const path = await file.path();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path);
  const sheet = wb.getWorksheet("Transactions")!;
  expect(sheet.rowCount).toBe(7);
  const added = sheet.addRow([
    "CREATE",
    null,
    "ACME",
    "Sample",
    "US",
    "ETF",
    "USD",
    "ACME",
    "2025-05-20",
    "SELL",
    "DIME",
    2,
    10,
    1,
    "demo",
  ]);
  async function preview() {
    await dialog.locator("input[type=file]").setInputFiles({
      name: "demo.xlsx",
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: Buffer.from(await wb.xlsx.writeBuffer()),
    });
    await dialog.getByRole("button", { name: "ตรวจสอบก่อนนำเข้า" }).click();
    await expect(dialog.getByText("ซ้ำ 5", { exact: true })).toBeVisible();
  }
  await preview();
  await expect(dialog.getByRole("button", { name: "ยืนยันนำเข้า" })).toBeDisabled();
  await expect(page.locator(".ledger tbody tr")).toHaveCount(8);
  await dialog.getByRole("button", { name: "เลือกไฟล์ใหม่" }).click();
  added.getCell(10).value = "BUY";
  await preview();
  await dialog.getByRole("button", { name: "ยืนยันนำเข้า" }).click();
  await expect(page.locator(".ledger tbody tr")).toHaveCount(6);
  await expect(page.locator(".ledger")).toContainText("ACME");
  await page.getByRole("searchbox").fill("demo");
  await expect(page.locator(".ledger tbody tr")).toHaveCount(1);
  expect(unexpected).toEqual([]);
});

test("edits and deletes preserve chronological positions and viewer controls", async ({ page }) => {
  await page.goto(prototype + "#transactions");
  await page.locator(".title [data-action=trade]").click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("[name=symbol]").fill("TINY");
  await dialog.locator("[name=price]").fill("12.3456");
  await dialog.locator("[name=qty]").fill("1.123456");
  await dialog.locator("[name=fee]").fill("0.25");
  await dialog.locator("[name=notes]").fill("<b>text</b>");
  await dialog.locator(".primary").click();
  await expect(page.locator(".notes")).toHaveText("<b>text</b>");
  await page.getByRole("button", { name: "แก้ไข TINY" }).click();
  await dialog.locator("[name=notes]").fill("revised");
  await dialog.locator(".primary").click();
  await expect(page.locator(".notes")).toHaveText("revised");
  await page.getByRole("button", { name: "แก้ไข TINY" }).click();
  await dialog.locator("[data-action=removeTrade]").click();
  await dialog.locator(".primary").click();
  await expect(page.locator(".ledger tbody tr")).toHaveCount(8);
  await page.locator("[data-action=account]").click();
  await page.locator("[data-action=role]").click();
  await expect(page.locator("[data-action=trade],[data-action=export]")).toHaveCount(0);
});

test("test portfolio management, quote simulation, and returns stay local", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(prototype + "#portfolios");
  await page.locator("[data-action=defaultBook]").click();
  const thai = page.locator("section").filter({ hasText: "Thai & DR" });
  await expect(thai).toContainText("พอร์ตหลัก");
  await page.locator("[data-action=removeBook]").first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("[name=confirm]").fill("wrong");
  await expect(dialog.locator(":invalid").first()).toBeVisible();
  await dialog.locator("[name=confirm]").fill("Global Growth");
  await dialog.locator(".primary").click();
  await expect(page.locator("[data-action=removeBook]")).toHaveCount(0);
  await page.locator("[data-action=openBook]").click();
  await expect(page.locator(".ring strong")).toHaveText("3");
  await page.locator("[data-action=refresh]").click();
  await expect(page.locator("#notice")).toContainText("อัปเดตราคาจำลองแล้ว");
  await page.locator("[data-action=watch][data-value=QQQ]").click();
  await page.locator("[data-select=performance]").selectOption("mwr");
  await expect(page.locator(".graph svg")).toBeVisible();
  await page.locator("[data-select=performance]").selectOption("absolute");
  await expect(page.locator(".graph svg")).toBeVisible();
  await page.locator("details summary").click();
  await expect(page.locator(".monthly tbody tr").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
});
