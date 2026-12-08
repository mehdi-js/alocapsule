import { randomBytes } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db";
import {
  blogCategoryInputSchema,
  blogPostInputSchema,
} from "@/lib/validation/blog";
import { listSeoIndex } from "@/server/repositories/seo.repository";

import {
  getBlogCategoryListing,
  getBlogListing,
  getBlogSitemap,
  getLivePost,
} from "./blog.service";
import {
  createBlogCategory,
  createPost,
  deleteBlogCategory,
  deletePost,
  getAdminPost,
  listAdminPosts,
  updatePost,
} from "./blog-admin.service";

/**
 * وبلاگ: انتشار/زمان‌بندی، نامک قدیمی ⇒ ریدایرکت، حذف با ریدایرکت، دسته،
 * sitemap و فهرست سئو (cannibalization).
 */

const RUN = randomBytes(3).toString("hex");
const postIds: string[] = [];
const categoryIds: string[] = [];
const slug = (name: string) => `t-${RUN}-${name}`;

function post(name: string, extra: Record<string, unknown> = {}) {
  return blogPostInputSchema.parse({
    title: `مقاله ${name}`,
    slug: slug(name),
    content: "## بخش اول\nمتن آزمایشی مقاله برای تست.",
    ...extra,
  });
}

async function newPost(name: string, extra: Record<string, unknown> = {}) {
  const { id } = await createPost(post(name, extra));
  postIds.push(id);
  return id;
}

afterAll(async () => {
  await db.blogPost.deleteMany({ where: { slug: { startsWith: `t-${RUN}` } } });
  await db.blogCategory.deleteMany({
    where: { slug: { startsWith: `t-${RUN}` } },
  });
  await db.redirect.deleteMany({
    where: { fromPath: { contains: `t-${RUN}` } },
  });
  await db.slugHistory.deleteMany({
    where: { entityId: { in: [...postIds, ...categoryIds] } },
  });
});

describe("انتشار", () => {
  it("پیش‌نویس دیده نمی‌شود؛ منتشرشده دیده می‌شود", async () => {
    await newPost("draft");
    expect((await getLivePost(slug("draft"))).kind).toBe("missing");

    await newPost("live", { isPublished: true });
    const found = await getLivePost(slug("live"));
    expect(found.kind).toBe("found");
    if (found.kind === "found") {
      expect(found.data.publishedAt.getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  it("چکیده‌ی خالی از ابتدای متن ساخته می‌شود", async () => {
    const id = await newPost("excerpt");
    const saved = await getAdminPost(id);
    expect(saved?.excerpt).toContain("متن آزمایشی مقاله");
  });

  it("تاریخ آینده ⇒ زمان‌بندی: تا زمانش نه در لینک نه در فهرست", async () => {
    await newPost("future", {
      isPublished: true,
      publishDate: "1499/01/01",
    });
    expect((await getLivePost(slug("future"))).kind).toBe("missing");
    const listing = await getBlogListing(1);
    expect(listing.posts.some((item) => item.slug === slug("future"))).toBe(
      false,
    );
    const admin = await listAdminPosts({ status: "scheduled" }, 1);
    expect(admin.items.some((item) => item.slug === slug("future"))).toBe(true);
  });
});

describe("نامک و حذف", () => {
  it("تغییر نامک ⇒ آدرس قدیمی ریدایرکت می‌شود", async () => {
    const id = await newPost("rename", { isPublished: true });
    await updatePost(
      id,
      post("rename", { slug: slug("renamed"), isPublished: true }),
    );
    const old = await getLivePost(slug("rename"));
    expect(old).toEqual({ kind: "redirect", to: `/blog/${slug("renamed")}` });
    expect((await getLivePost(slug("renamed"))).kind).toBe("found");
  });

  it("نامک تکراری پیام فارسی می‌دهد", async () => {
    await newPost("dup");
    await expect(createPost(post("dup"))).rejects.toThrow(
      "این نامک قبلاً برای مقاله‌ی دیگری استفاده شده است.",
    );
  });

  it("حذف مقاله ⇒ ریدایرکت ۳۰۱ به /blog", async () => {
    const id = await newPost("gone", { isPublished: true });
    await deletePost(id);
    expect((await getLivePost(slug("gone"))).kind).toBe("missing");
    const redirect = await db.redirect.findUnique({
      where: { fromPath: `/blog/${slug("gone")}` },
    });
    expect(redirect).toMatchObject({ toPath: "/blog", statusCode: 301 });
  });
});

describe("دسته", () => {
  it("فهرست دسته فقط مقاله‌های زنده‌ی همان دسته؛ حذف دسته ⇒ ریدایرکت و بدون‌دسته", async () => {
    const { id: categoryId } = await createBlogCategory(
      blogCategoryInputSchema.parse({ name: "ایمنی", slug: slug("cat") }),
    );
    categoryIds.push(categoryId);
    await newPost("in-cat", { isPublished: true, categoryId });
    await newPost("in-cat-draft", { categoryId });
    await newPost("no-cat", { isPublished: true });

    const lookup = await getBlogCategoryListing(slug("cat"), 1);
    expect(lookup.kind).toBe("found");
    if (lookup.kind === "found") {
      expect(lookup.data.listing.posts.map((item) => item.slug)).toEqual([
        slug("in-cat"),
      ]);
    }

    await deleteBlogCategory(categoryId);
    expect((await getBlogCategoryListing(slug("cat"), 1)).kind).toBe("missing");
    const after = await db.blogPost.findUnique({
      where: { slug: slug("in-cat") },
    });
    expect(after?.categoryId).toBeNull();
    expect(
      await db.redirect.findUnique({
        where: { fromPath: `/blog/category/${slug("cat")}` },
      }),
    ).toMatchObject({ toPath: "/blog" });
  });
});

describe("sitemap و فهرست سئو", () => {
  it("sitemap: زنده‌ی ایندکس‌پذیر بله؛ پیش‌نویس، زمان‌بندی و noindex نه", async () => {
    await newPost("sm-live", { isPublished: true });
    await newPost("sm-noindex", { isPublished: true, noindex: true });
    await newPost("sm-draft");
    const { posts } = await getBlogSitemap();
    const slugs = posts.map((item) => item.slug);
    expect(slugs).toContain(slug("sm-live"));
    expect(slugs).not.toContain(slug("sm-noindex"));
    expect(slugs).not.toContain(slug("sm-draft"));
    expect(slugs).not.toContain(slug("future"));
  });

  it("کلمه‌ی کانونی مقاله در فهرست سئو می‌آید (تداخل با محصول/دسته دیده شود)", async () => {
    const id = await newPost("kw", { focusKeyword: "قیمت شارژ کپسول گاز" });
    const entry = (await listSeoIndex()).find(
      (item) => item.kind === "post" && item.id === id,
    );
    expect(entry).toMatchObject({
      name: "مقاله kw",
      focusKeyword: "قیمت شارژ کپسول گاز",
    });
  });
});
