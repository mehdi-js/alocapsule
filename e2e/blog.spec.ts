import { expect, test } from "@playwright/test";
import sharp from "sharp";

import {
  ADMIN_PASSWORD,
  ADMIN_PHONE,
  db,
  loginWithPassword,
  RUN_ID,
} from "./support";

/**
 * وبلاگ: ادمین دسته و مقاله می‌سازد (با تصویر شاخص) و منتشر می‌کند؛ صفحه‌ی عمومی،
 * متا/JSON-LD، sitemap، تغییر نامک (۳۰۸)، لغو انتشار (۴۰۴) و حذف (ریدایرکت به /blog).
 */

const CATEGORY_SLUG = `e2e-blog-cat-${RUN_ID}`;
const SLUG = `e2e-blog-post-${RUN_ID}`;
const NEW_SLUG = `e2e-blog-renamed-${RUN_ID}`;
const TITLE = `مقاله‌ی آزمایشی e2e ${RUN_ID}`;

test.describe.serial("وبلاگ", () => {
  test.afterAll(async () => {
    const prefix = `e2e-blog-`;
    const posts = await db().blogPost.findMany({
      where: { slug: { startsWith: prefix, endsWith: RUN_ID } },
      select: { id: true },
    });
    await db().blogPost.deleteMany({
      where: { id: { in: posts.map((p) => p.id) } },
    });
    const categories = await db().blogCategory.findMany({
      where: { slug: CATEGORY_SLUG },
      select: { id: true },
    });
    await db().blogCategory.deleteMany({ where: { slug: CATEGORY_SLUG } });
    await db().redirect.deleteMany({
      where: {
        fromPath: { contains: `e2e-blog-` },
        AND: { fromPath: { contains: RUN_ID } },
      },
    });
    await db().slugHistory.deleteMany({
      where: {
        entityId: {
          in: [...posts.map((p) => p.id), ...categories.map((c) => c.id)],
        },
      },
    });
  });

  test("ادمین دسته و مقاله‌ی منتشرشده با تصویر شاخص می‌سازد", async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await loginWithPassword(page, ADMIN_PHONE, ADMIN_PASSWORD, "/admin");

    // پیش‌گرم‌کردن مسیرها: کامپایل on-demand سرور توسعه وسط ناوبری، صفحه را reload می‌کند
    await page.goto("/admin/blog");
    await page.goto("/admin/blog/categories");
    await page.goto("/admin/blog/categories/new");
    await page.locator("#bc-name").fill("دسته‌ی آزمایشی");
    await page.locator("#slug").fill(CATEGORY_SLUG);
    await page.getByRole("button", { name: "ساخت دسته" }).click();
    await expect(page).toHaveURL(/\/admin\/blog\/categories$/, {
      timeout: 60_000,
    });

    await page.goto("/admin/blog/new");
    await page.locator("#post-title").fill(TITLE);
    await page.locator("#slug").fill(SLUG);
    await page
      .locator("#post-category")
      .selectOption({ label: "دسته‌ی آزمایشی" });
    await page
      .locator("#post-content")
      .fill(
        "## بخش نخست\nمتن آزمایشی بخش نخست مقاله.\n\n## بخش دوم\nلینک به [شارژ](/category/gas-capsule-refill) و متن بیشتر.",
      );

    // تصویر شاخص: آپلود واقعی (برش ۱۶:۹ در سرور)
    const png = await sharp({
      create: { width: 1200, height: 900, channels: 3, background: "#2563eb" },
    })
      .png()
      .toBuffer();
    await page
      .locator("input[type=file]")
      .first()
      .setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: png });
    await expect(page.locator("form img").first()).toBeVisible();
    await page.locator("#blog-cover-alt").fill("تصویر آبی آزمایشی");

    await page.getByRole("switch", { name: "انتشار مقاله" }).click();
    await page.getByRole("button", { name: "ساخت مقاله" }).click();
    await expect(page).toHaveURL(/\/admin\/blog$/, { timeout: 60_000 });

    const saved = await db().blogPost.findUniqueOrThrow({
      where: { slug: SLUG },
      include: { category: true },
    });
    expect(saved).toMatchObject({
      title: TITLE,
      isPublished: true,
      coverAlt: "تصویر آبی آزمایشی",
    });
    expect(saved.category?.slug).toBe(CATEGORY_SLUG);
    expect(saved.coverUrl).toMatch(/\/blog\/[0-9a-f-]{36}\.webp$/);
    expect(saved.publishedAt).not.toBeNull();
    // چکیده‌ی خالی از متن ساخته شده
    expect(saved.excerpt).toContain("متن آزمایشی بخش نخست");
    await context.close();
  });

  test("صفحه‌ی عمومی: فهرست، مقاله، متا، JSON-LD، دسته و sitemap", async ({
    page,
    request,
  }) => {
    await page.goto("/blog");
    await expect(
      page.getByRole("heading", { level: 2, name: TITLE }),
    ).toBeVisible();

    await page.goto(`/blog/${SLUG}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(TITLE);
    await expect(
      page.getByRole("navigation", { name: "فهرست مطالب" }),
    ).toBeVisible();
    await expect(page.locator("#section-2")).toHaveText("بخش دوم");
    await expect(page.locator(`img[alt="تصویر آبی آزمایشی"]`)).toBeVisible();
    // لینک داخلی متن به صفحه‌ی فروش
    await expect(
      page.locator('article a[href="/category/gas-capsule-refill"]'),
    ).toBeVisible();

    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      "article",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`/blog/${SLUG}$`),
    );
    const og = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(og).toMatch(/-og\.jpg$/);
    const types = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((nodes) =>
        nodes.map(
          (node) =>
            (JSON.parse(node.textContent ?? "{}") as { "@type": string })[
              "@type"
            ],
        ),
      );
    expect(types).toEqual(
      expect.arrayContaining(["BlogPosting", "BreadcrumbList"]),
    );

    // دسته: فهرست فقط مقاله‌های خودش
    await page.goto(`/blog/category/${CATEGORY_SLUG}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "دسته‌ی آزمایشی",
    );
    await expect(
      page.getByRole("heading", { level: 2, name: TITLE }),
    ).toBeVisible();

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain(`/blog/${SLUG}`);
    expect(sitemap).toContain(`/blog/category/${CATEGORY_SLUG}`);

    const feed = await (await request.get("/blog/feed.xml")).text();
    expect(feed).toContain(TITLE);
  });

  test("موبایل و تبلت: بدون سرریز افقی (فهرست و مقاله)", async ({
    browser,
  }) => {
    for (const viewport of [
      { width: 390, height: 800 },
      { width: 768, height: 900 },
      { width: 1024, height: 800 },
    ]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      for (const path of ["/blog", `/blog/${SLUG}`]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${path} در ${viewport.width}px`).toBeLessThanOrEqual(
          0,
        );
      }
      await context.close();
    }
  });

  test("تغییر نامک ⇒ ۳۰۸؛ لغو انتشار ⇒ ۴۰۴؛ حذف ⇒ ریدایرکت به /blog", async ({
    browser,
    request,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await loginWithPassword(page, ADMIN_PHONE, ADMIN_PASSWORD, "/admin");
    const post = await db().blogPost.findUniqueOrThrow({
      where: { slug: SLUG },
    });

    await page.goto(`/admin/blog/${post.id}`);
    await page.locator("#slug").fill(NEW_SLUG);
    await page.getByRole("button", { name: "ذخیره‌ی تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/blog$/, { timeout: 60_000 });

    const old = await request.get(`/blog/${SLUG}`, { maxRedirects: 0 });
    expect(old.status()).toBe(308);
    expect(old.headers()["location"]).toContain(`/blog/${NEW_SLUG}`);
    expect((await request.get(`/blog/${NEW_SLUG}`)).status()).toBe(200);

    // لغو انتشار
    await page.goto(`/admin/blog/${post.id}`);
    await page.getByRole("switch", { name: "انتشار مقاله" }).click();
    await page.getByRole("button", { name: "ذخیره‌ی تغییرات" }).click();
    await expect(page).toHaveURL(/\/admin\/blog$/, { timeout: 60_000 });
    expect((await request.get(`/blog/${NEW_SLUG}`)).status()).toBe(404);

    // حذف
    await page.goto(`/admin/blog/${post.id}`);
    await page.getByRole("button", { name: "حذف مقاله" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "حذف" }).click();
    await expect(page).toHaveURL(/\/admin\/blog$/, { timeout: 60_000 });
    expect(await db().blogPost.count({ where: { slug: NEW_SLUG } })).toBe(0);
    // ریدایرکت ۳۰۱ برای آدرس فعلی و نام‌های قبلی ساخته شده (اعمال آن در middleware
    // با کش ۶۰ ثانیه‌ای ریدایرکت‌هاست و جای دیگری تست شده است)
    const redirects = await db().redirect.findMany({
      where: { fromPath: { in: [`/blog/${NEW_SLUG}`, `/blog/${SLUG}`] } },
    });
    expect(redirects).toHaveLength(2);
    for (const redirect of redirects) {
      expect(redirect).toMatchObject({ toPath: "/blog", statusCode: 301 });
    }
    await context.close();
  });
});
