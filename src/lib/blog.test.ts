import { describe, expect, it } from "vitest";

import { isPostLive, parsePublishInput, readingMinutes } from "./blog";
import { blogPostInputSchema } from "./validation/blog";

describe("readingMinutes", () => {
  it("حداقل یک دقیقه و حدود ۱۸۰ کلمه در دقیقه", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("کلمه ".repeat(180))).toBe(1);
    expect(readingMinutes("کلمه ".repeat(181))).toBe(2);
    expect(readingMinutes("## تیتر\n" + "کلمه ".repeat(540))).toBe(4);
  });
});

describe("isPostLive", () => {
  const now = new Date("2026-12-08T10:00:00Z");
  it("فقط منتشرشده و زمان‌رسیده", () => {
    const past = new Date("2026-12-01T00:00:00Z");
    const future = new Date("2026-12-20T00:00:00Z");
    expect(isPostLive({ isPublished: true, publishedAt: past }, now)).toBe(
      true,
    );
    expect(isPostLive({ isPublished: true, publishedAt: future }, now)).toBe(
      false,
    );
    expect(isPostLive({ isPublished: false, publishedAt: past }, now)).toBe(
      false,
    );
    expect(isPostLive({ isPublished: true, publishedAt: null }, now)).toBe(
      false,
    );
  });
});

describe("parsePublishInput", () => {
  it("خالی ⇒ null (همین الان)", () => {
    expect(parsePublishInput("", "")).toBeNull();
    expect(parsePublishInput(null, "09:00")).toBeNull();
  });

  it("تاریخ شمسی و ساعت به وقت تهران (ارقام فارسی هم)", () => {
    // ۱۴۰۵/۰۹/۱۸ ⇒ ۲۰۲۶-۱۲-۰۹؛ ۰۹:۳۰ تهران = ۰۶:۰۰ UTC (۳:۳۰+ ساعت‌پایه) — فقط ثبات را می‌سنجیم
    const a = parsePublishInput("۱۴۰۵/۰۹/۱۸", "۰۹:۳۰");
    const b = parsePublishInput("1405-9-18", "09:30");
    expect(a).toEqual(b);
    expect(a!.getTime()).toBeGreaterThan(0);
  });

  it("ساعت خالی ⇒ ۰۸:۰۰", () => {
    expect(parsePublishInput("1405/09/18", "")).toEqual(
      parsePublishInput("1405/09/18", "08:00"),
    );
  });

  it("نامعتبر ⇒ RangeError", () => {
    expect(() => parsePublishInput("امروز", "")).toThrow(RangeError);
    expect(() => parsePublishInput("1405/13/01", "")).toThrow(RangeError);
    expect(() => parsePublishInput("1405/09/18", "9")).toThrow(RangeError);
  });
});

describe("blogPostInputSchema", () => {
  const base = {
    title: "فرق کپسول پرسی و بوتان",
    slug: "persi-vs-butane",
    content: "متن",
  };

  it("حداقل ورودی معتبر است و پیش‌فرض‌ها اعمال می‌شود", () => {
    const parsed = blogPostInputSchema.parse(base);
    expect(parsed).toMatchObject({
      isPublished: false,
      noindex: false,
      faq: [],
      excerpt: null,
      categoryId: null,
    });
  });

  it("نامک رزرو، فارسی و تاریخ بد رد می‌شود", () => {
    expect(
      blogPostInputSchema.safeParse({ ...base, slug: "feed" }).success,
    ).toBe(false);
    expect(
      blogPostInputSchema.safeParse({ ...base, slug: "کپسول" }).success,
    ).toBe(false);
    const bad = blogPostInputSchema.safeParse({ ...base, publishDate: "فردا" });
    expect(bad.success).toBe(false);
    if (!bad.success)
      expect(bad.error.issues[0]?.path).toEqual(["publishDate"]);
  });
});
