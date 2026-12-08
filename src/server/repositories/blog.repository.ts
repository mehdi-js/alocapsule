import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

import { recordSlugChange, redirectRemovedEntity } from "./seo.repository";

/** مقاله‌ها و دسته‌های وبلاگ؛ «زنده» = منتشرشده و زمان انتشارش رسیده */

const live = (now: Date): Prisma.BlogPostWhereInput => ({
  isPublished: true,
  publishedAt: { lte: now },
});

/** فیلدهای کارت مقاله (بدون متن کامل) */
const cardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverUrl: true,
  coverAlt: true,
  authorName: true,
  publishedAt: true,
  updatedAt: true,
  category: { select: { name: true, slug: true, isActive: true } },
} satisfies Prisma.BlogPostSelect;

export type BlogCardRow = Prisma.BlogPostGetPayload<{
  select: typeof cardSelect;
}>;

// ───────── مقاله: ادمین ─────────

export interface AdminPostFilter {
  q?: string;
  status?: "published" | "draft" | "scheduled";
  categoryId?: string;
}

function adminWhere(
  filter: AdminPostFilter,
  now: Date,
): Prisma.BlogPostWhereInput {
  const and: Prisma.BlogPostWhereInput[] = [];
  if (filter.q) {
    and.push({
      OR: [
        { title: { contains: filter.q, mode: "insensitive" } },
        { slug: { contains: filter.q, mode: "insensitive" } },
      ],
    });
  }
  if (filter.categoryId) and.push({ categoryId: filter.categoryId });
  if (filter.status === "draft") and.push({ isPublished: false });
  if (filter.status === "published") and.push(live(now));
  if (filter.status === "scheduled") {
    and.push({ isPublished: true, publishedAt: { gt: now } });
  }
  return { AND: and };
}

export async function listAdminPostRows(
  filter: AdminPostFilter,
  page: number,
  pageSize: number,
  now = new Date(),
) {
  const where = adminWhere(filter, now);
  const [items, total] = await Promise.all([
    db.blogPost.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { category: { select: { name: true } } },
    }),
    db.blogPost.count({ where }),
  ]);
  return { items, total };
}

export function findPostById(id: string) {
  return db.blogPost.findUnique({ where: { id } });
}

export function findPostBySlug(slug: string) {
  return db.blogPost.findUnique({
    where: { slug },
    include: { category: { select: { id: true, name: true, slug: true } } },
  });
}

export function createPostRow(data: Prisma.BlogPostUncheckedCreateInput) {
  return db.blogPost.create({ data });
}

export function updatePostWithSlugHistory(
  id: string,
  data: Prisma.BlogPostUncheckedUpdateInput,
  slugChange: { from: string; to: string } | null,
) {
  return db.$transaction(async (tx) => {
    await tx.blogPost.update({ where: { id }, data });
    if (slugChange) {
      await recordSlugChange(tx, {
        entityType: "POST",
        entityId: id,
        oldSlug: slugChange.from,
        newSlug: slugChange.to,
      });
    }
  });
}

export function deletePostWithRedirects(params: {
  id: string;
  fromPaths: string[];
  toPath: string;
}) {
  return db.$transaction(async (tx) => {
    await redirectRemovedEntity(tx, {
      entityType: "POST",
      entityId: params.id,
      fromPaths: params.fromPaths,
      toPath: params.toPath,
      note: "حذف مقاله",
    });
    await tx.blogPost.delete({ where: { id: params.id } });
  });
}

/** آدرس تصویری که مقاله‌ی دیگری هم از آن استفاده می‌کند (حذف فایل امن نیست) */
export async function isCoverUsedByOthers(
  url: string,
  exceptPostId: string,
): Promise<boolean> {
  const count = await db.blogPost.count({
    where: { coverUrl: url, id: { not: exceptPostId } },
  });
  return count > 0;
}

// ───────── مقاله: عمومی ─────────

export async function listLivePostCards(params: {
  categoryId?: string;
  page: number;
  pageSize: number;
  now?: Date;
}) {
  const where: Prisma.BlogPostWhereInput = {
    ...live(params.now ?? new Date()),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
  };
  const [items, total] = await Promise.all([
    db.blogPost.findMany({
      where,
      select: cardSelect,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    db.blogPost.count({ where }),
  ]);
  return { items, total };
}

/** مقاله‌های مرتبط: هم‌دسته اول، بعد تازه‌ترین‌ها؛ خود مقاله بیرون */
export async function listRelatedPostCards(params: {
  postId: string;
  categoryId: string | null;
  limit: number;
  now?: Date;
}): Promise<BlogCardRow[]> {
  const now = params.now ?? new Date();
  const base = { ...live(now), id: { not: params.postId } };
  const same = params.categoryId
    ? await db.blogPost.findMany({
        where: { ...base, categoryId: params.categoryId },
        select: cardSelect,
        orderBy: { publishedAt: "desc" },
        take: params.limit,
      })
    : [];
  if (same.length >= params.limit) return same;
  const rest = await db.blogPost.findMany({
    where: {
      ...base,
      id: { notIn: [params.postId, ...same.map((p) => p.id)] },
    },
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
    take: params.limit - same.length,
  });
  return [...same, ...rest];
}

export function listFeedPosts(limit: number, now = new Date()) {
  return db.blogPost.findMany({
    where: live(now),
    select: { ...cardSelect, content: true },
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
}

export function listLatestPostCards(limit: number, now = new Date()) {
  return db.blogPost.findMany({
    where: live(now),
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
}

/** sitemap: مقاله‌های زنده‌ی ایندکس‌پذیر و دسته‌های فعالِ دارای مقاله */
export async function findBlogSitemapEntries(now = new Date()) {
  const [posts, categories] = await Promise.all([
    db.blogPost.findMany({
      where: { ...live(now), noindex: false },
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    }),
    db.blogCategory.findMany({
      where: { isActive: true, noindex: false, posts: { some: live(now) } },
      select: { slug: true, updatedAt: true },
    }),
  ]);
  const latest = await db.blogPost.findFirst({
    where: live(now),
    orderBy: { updatedAt: "desc" },
    select: { updatedAt: true },
  });
  return { posts, categories, latestUpdate: latest?.updatedAt ?? null };
}

// ───────── دسته ─────────

export function listCategoryRows(now = new Date()) {
  return db.blogCategory
    .findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { posts: true } },
      },
    })
    .then(async (rows) => {
      const liveCounts = await db.blogPost.groupBy({
        by: ["categoryId"],
        where: live(now),
        _count: { _all: true },
      });
      const byId = new Map(
        liveCounts.map((c) => [c.categoryId, c._count._all]),
      );
      return rows.map((row) => ({ ...row, liveCount: byId.get(row.id) ?? 0 }));
    });
}

export function findCategoryById(id: string) {
  return db.blogCategory.findUnique({ where: { id } });
}

export function findCategoryBySlug(slug: string) {
  return db.blogCategory.findUnique({ where: { slug } });
}

export function createCategoryRow(data: Prisma.BlogCategoryCreateInput) {
  return db.blogCategory.create({ data });
}

export function updateCategoryWithSlugHistory(
  id: string,
  data: Prisma.BlogCategoryUpdateInput,
  slugChange: { from: string; to: string } | null,
) {
  return db.$transaction(async (tx) => {
    await tx.blogCategory.update({ where: { id }, data });
    if (slugChange) {
      await recordSlugChange(tx, {
        entityType: "BLOG_CATEGORY",
        entityId: id,
        oldSlug: slugChange.from,
        newSlug: slugChange.to,
      });
    }
  });
}

/** حذف دسته: مقاله‌ها بدون دسته می‌مانند؛ آدرس دسته به فهرست وبلاگ می‌رود */
export function deleteCategoryWithRedirects(params: {
  id: string;
  fromPaths: string[];
}) {
  return db.$transaction(async (tx) => {
    await redirectRemovedEntity(tx, {
      entityType: "BLOG_CATEGORY",
      entityId: params.id,
      fromPaths: params.fromPaths,
      toPath: "/blog",
      note: "حذف دسته‌ی وبلاگ",
    });
    await tx.blogCategory.delete({ where: { id: params.id } });
  });
}
