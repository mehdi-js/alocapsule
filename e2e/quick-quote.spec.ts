import { expect, test } from "@playwright/test";

/** استعلام سریع صفحه‌ی اصلی و دکمه‌ی «استعلام قیمت» هدر. */

test("دکمه‌ی هدر به بخش استعلام می‌رود و قیمت واقعی محاسبه می‌شود", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  await page.goto("/");

  await page.getByRole("link", { name: "استعلام قیمت" }).first().click();
  await expect(page).toHaveURL(/#quick-quote$/);

  const section = page.locator("#quick-quote");
  await expect(section.locator("#quote-service")).toBeVisible();
  await section.getByRole("button", { name: "محاسبه‌ی قیمت" }).click();
  await expect(section.getByText("تومان").first()).toBeVisible();
  await expect(
    section.getByRole("link", { name: "ادامه و ثبت سفارش" }),
  ).toBeVisible();

  // تغییر انتخاب، نتیجه‌ی قبلی را پاک می‌کند
  const sizes = await section.locator("#quote-size option").count();
  if (sizes > 1) {
    await section.locator("#quote-size").selectOption({ index: 1 });
    await expect(
      section.getByRole("link", { name: "ادامه و ثبت سفارش" }),
    ).toHaveCount(0);
  }
  await context.close();
});

test("منوی موبایل و بخش استعلام بدون سرریز افقی", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 800 },
  });
  const page = await context.newPage();
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.locator("#quick-quote")).toBeVisible();
  await context.close();
});
