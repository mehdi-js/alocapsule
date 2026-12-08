import type { BlogCategory, BlogPost } from "@prisma/client";

import { parsePublishInput } from "@/lib/blog";
import { formatJalali, toJalaliDateInput } from "@/lib/date";
import { parseFaq } from "@/lib/seo/faq";
import { autoMetaDescription } from "@/lib/seo/title";
import type { BlogCategoryInput, BlogPostInput } from "@/lib/validation/blog";
import type { FaqItem } from "@/lib/validation/seo";
import { getUniqueViolationTarget, UserFacingError } from "@/server/errors";
import {
  type AdminPostFilter,
  createCategoryRow,
  createPostRow,
  deleteCategoryWithRedirects,
  deletePostWithRedirects,
  findCategoryById,
  findPostById,
  listAdminPostRows,
  listCategoryRows,
  updateCategoryWithSlugHistory,
  updatePostWithSlugHistory,
} from "@/server/repositories/blog.repository";
import { listSlugHistory } from "@/server/repositories/seo.repository";

import { assertOwnBlogImage, deleteUnusedCover } from "./blog-cover.service";
import { clearRedirectCache } from "./redirect.service";

/** مدیریت مقاله و دسته‌ی وبلاگ در پنل ادمین */

export const ADMIN_POST_PAGE_SIZE = 20;

export interface BlogPostAdminDto {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverUrl: string | null;
  coverAlt: string | null;
  categoryId: string | null;
  authorName: string | null;
  isPublished: boolean;
  /** تاریخ/ساعت شمسی برای فرم (خالی ⇒ هنوز تاریخی ندارد) */
  publishDate: string;
  publishTime: string;
  seoTitle: string | null;
  metaDescription: string | null;
  focusKeyword: string | null;
  secondaryKeywords: string[];
  noindex: boolean;
  faq: FaqItem[];
  updatedAt: Date;
}

export type PostStatus = "draft" | "scheduled" | "published";

export interface BlogPostListItem {
  id: string;
  title: string;
  slug: string;
  categoryName: string | null;
  status: PostStatus;
  publishedAt: Date | null;
  updatedAt: Date;
  noindex: boolean;
}

export function postStatus(
  post: { isPublished: boolean; publishedAt: Date | null },
  now = new Date(),
): PostStatus {
  if (!post.isPublished) return "draft";
  return post.publishedAt && post.publishedAt.getTime() > now.getTime()
    ? "scheduled"
    : "published";
}

function toDto(row: BlogPost): BlogPostAdminDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    coverUrl: row.coverUrl,
    coverAlt: row.coverAlt,
    categoryId: row.categoryId,
    authorName: row.authorName,
    isPublished: row.isPublished,
    publishDate: toJalaliDateInput(row.publishedAt),
    publishTime: row.publishedAt
      ? formatJalali(row.publishedAt, "HH:mm", { digits: "en" })
      : "",
    seoTitle: row.seoTitle,
    metaDescription: row.metaDescription,
    focusKeyword: row.focusKeyword,
    secondaryKeywords: row.secondaryKeywords,
    noindex: row.noindex,
    faq: parseFaq(row.faq),
    updatedAt: row.updatedAt,
  };
}

export async function listAdminPosts(filter: AdminPostFilter, page: number) {
  const { items, total } = await listAdminPostRows(
    filter,
    page,
    ADMIN_POST_PAGE_SIZE,
  );
  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_POST_PAGE_SIZE)),
    items: items.map((row): BlogPostListItem => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      categoryName: row.category?.name ?? null,
      status: postStatus(row),
      publishedAt: row.publishedAt,
      updatedAt: row.updatedAt,
      noindex: row.noindex,
    })),
  };
}

export async function getAdminPost(
  id: string,
): Promise<BlogPostAdminDto | null> {
  const row = await findPostById(id);
  return row ? toDto(row) : null;
}

function translateConflict(error: unknown, label: string): never {
  if (getUniqueViolationTarget(error)?.includes("slug")) {
    throw new UserFacingError(
      `این نامک قبلاً برای ${label} دیگری استفاده شده است.`,
    );
  }
  throw error;
}

async function assertCategoryExists(categoryId: string | null) {
  if (categoryId && !(await findCategoryById(categoryId))) {
    throw new UserFacingError("دسته‌ی انتخاب‌شده وجود ندارد.");
  }
}

/**
 * تاریخ انتشار: تاریخ صریح فرم؛ وگرنه برای مقاله‌ی منتشرشده «همین الان»
 * (یا تاریخ قبلی اگر قبلاً منتشر شده)؛ پیش‌نویس تاریخ قبلی‌اش را نگه می‌دارد.
 */
export function resolvePublishedAt(
  input: Pick<BlogPostInput, "isPublished" | "publishDate" | "publishTime">,
  existing: Date | null,
  now = new Date(),
): Date | null {
  const explicit = parsePublishInput(input.publishDate, input.publishTime);
  if (explicit) return explicit;
  if (!input.isPublished) return existing;
  return existing && existing.getTime() <= now.getTime() ? existing : now;
}

function postFields(input: BlogPostInput, publishedAt: Date | null) {
  return {
    title: input.title,
    slug: input.slug,
    // چکیده‌ی خالی ⇒ از ابتدای متن (کارت‌های فهرست متن کامل را نمی‌خوانند)
    excerpt: input.excerpt ?? (autoMetaDescription(input.content) || null),
    content: input.content,
    coverUrl: input.coverUrl,
    coverAlt: input.coverAlt,
    categoryId: input.categoryId,
    authorName: input.authorName,
    isPublished: input.isPublished,
    publishedAt,
    seoTitle: input.seoTitle,
    metaDescription: input.metaDescription,
    focusKeyword: input.focusKeyword,
    secondaryKeywords: input.secondaryKeywords,
    noindex: input.noindex,
    faq: input.faq,
  };
}

export async function createPost(
  input: BlogPostInput,
): Promise<{ id: string }> {
  assertOwnBlogImage(input.coverUrl);
  await assertCategoryExists(input.categoryId);
  try {
    const { id } = await createPostRow(
      postFields(input, resolvePublishedAt(input, null)),
    );
    return { id };
  } catch (error) {
    return translateConflict(error, "مقاله‌ی");
  }
}

export async function updatePost(
  id: string,
  input: BlogPostInput,
): Promise<{ id: string }> {
  const existing = await findPostById(id);
  if (!existing) throw new UserFacingError("مقاله یافت نشد.");
  assertOwnBlogImage(input.coverUrl);
  await assertCategoryExists(input.categoryId);
  const slugChanged = input.slug !== existing.slug;
  try {
    await updatePostWithSlugHistory(
      id,
      postFields(input, resolvePublishedAt(input, existing.publishedAt)),
      slugChanged ? { from: existing.slug, to: input.slug } : null,
    );
  } catch (error) {
    return translateConflict(error, "مقاله‌ی");
  }
  if (existing.coverUrl && existing.coverUrl !== input.coverUrl) {
    await deleteUnusedCover(existing.coverUrl, id);
  }
  return { id };
}

/** حذف مقاله ⇒ آدرس (و نامک‌های قبلی) به فهرست وبلاگ ریدایرکت می‌شود */
export async function deletePost(id: string): Promise<void> {
  const existing = await findPostById(id);
  if (!existing) throw new UserFacingError("مقاله یافت نشد.");
  const history = await listSlugHistory("POST", id);
  await deletePostWithRedirects({
    id,
    fromPaths: [existing.slug, ...history.map((h) => h.oldSlug)].map(
      (slug) => `/blog/${slug}`,
    ),
    toPath: "/blog",
  });
  clearRedirectCache();
  await deleteUnusedCover(existing.coverUrl, id);
}

// ───────── دسته‌ها ─────────

export interface BlogCategoryAdminDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  sortOrder: number;
  isActive: boolean;
  noindex: boolean;
  postCount: number;
  liveCount: number;
}

function toCategoryDto(
  row: BlogCategory & { _count?: { posts: number }; liveCount?: number },
): BlogCategoryAdminDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    seoTitle: row.seoTitle,
    metaDescription: row.metaDescription,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    noindex: row.noindex,
    postCount: row._count?.posts ?? 0,
    liveCount: row.liveCount ?? 0,
  };
}

export async function listAdminBlogCategories(): Promise<
  BlogCategoryAdminDto[]
> {
  return (await listCategoryRows()).map(toCategoryDto);
}

export async function createBlogCategory(
  input: BlogCategoryInput,
): Promise<{ id: string }> {
  try {
    const { id } = await createCategoryRow(input);
    return { id };
  } catch (error) {
    return translateConflict(error, "دسته‌ی");
  }
}

export async function updateBlogCategory(
  id: string,
  input: BlogCategoryInput,
): Promise<{ id: string }> {
  const existing = await findCategoryById(id);
  if (!existing) throw new UserFacingError("دسته یافت نشد.");
  const slugChanged = input.slug !== existing.slug;
  try {
    await updateCategoryWithSlugHistory(
      id,
      input,
      slugChanged ? { from: existing.slug, to: input.slug } : null,
    );
  } catch (error) {
    return translateConflict(error, "دسته‌ی");
  }
  return { id };
}

/** حذف دسته: مقاله‌هایش بدون دسته می‌مانند و آدرس دسته به `/blog` ریدایرکت می‌شود */
export async function deleteBlogCategory(id: string): Promise<void> {
  const existing = await findCategoryById(id);
  if (!existing) throw new UserFacingError("دسته یافت نشد.");
  const history = await listSlugHistory("BLOG_CATEGORY", id);
  await deleteCategoryWithRedirects({
    id,
    fromPaths: [existing.slug, ...history.map((h) => h.oldSlug)].map(
      (slug) => `/blog/category/${slug}`,
    ),
  });
  clearRedirectCache();
}
