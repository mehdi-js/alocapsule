import { cache } from "react";

import { BLOG_PAGE_SIZE } from "@/lib/blog";
import { isBuildWithoutDb } from "@/lib/build-phase";
import { parseFaq } from "@/lib/seo/faq";
import type { FaqItem } from "@/lib/validation/seo";
import {
  type BlogCardRow,
  findBlogSitemapEntries,
  findCategoryById,
  findCategoryBySlug,
  findPostById,
  findPostBySlug,
  listCategoryRows,
  listFeedPosts,
  listLatestPostCards,
  listLivePostCards,
  listRelatedPostCards,
} from "@/server/repositories/blog.repository";
import { findSlugHistoryTarget } from "@/server/repositories/catalog-page.repository";

import type { PageLookup } from "./catalog-page.service";

/** خواندن عمومی وبلاگ (فقط مقاله‌های منتشرشده و زمان‌رسیده) */

export interface BlogCardDto {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverUrl: string | null;
  coverAlt: string | null;
  authorName: string | null;
  publishedAt: Date;
  updatedAt: Date;
  category: { name: string; slug: string } | null;
}

export interface BlogPostPublicDto extends BlogCardDto {
  content: string;
  seoTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  faq: FaqItem[];
}

export interface BlogCategoryPublicDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  seoTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
}

export interface BlogCategoryLink {
  name: string;
  slug: string;
  count: number;
}

export function toCardDto(row: BlogCardRow): BlogCardDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    coverUrl: row.coverUrl,
    coverAlt: row.coverAlt,
    authorName: row.authorName,
    // مقاله‌ی زنده همیشه تاریخ دارد؛ این‌جا برای تایپ
    publishedAt: row.publishedAt ?? row.updatedAt,
    updatedAt: row.updatedAt,
    category:
      row.category && row.category.isActive
        ? { name: row.category.name, slug: row.category.slug }
        : null,
  };
}

export interface BlogListing {
  posts: BlogCardDto[];
  total: number;
  page: number;
  pageCount: number;
}

function listing(
  result: { items: BlogCardRow[]; total: number },
  page: number,
): BlogListing {
  return {
    posts: result.items.map(toCardDto),
    total: result.total,
    page,
    pageCount: Math.max(1, Math.ceil(result.total / BLOG_PAGE_SIZE)),
  };
}

export async function getBlogListing(page: number): Promise<BlogListing> {
  if (isBuildWithoutDb()) return listing({ items: [], total: 0 }, page);
  return listing(
    await listLivePostCards({ page, pageSize: BLOG_PAGE_SIZE }),
    page,
  );
}

/** دسته‌های فعال که مقاله‌ی زنده دارند (فیلتر بالای فهرست) */
export const getBlogCategoryLinks = cache(
  async (): Promise<BlogCategoryLink[]> => {
    if (isBuildWithoutDb()) return [];
    return (await listCategoryRows())
      .filter((row) => row.isActive && row.liveCount > 0)
      .map((row) => ({ name: row.name, slug: row.slug, count: row.liveCount }));
  },
);

export const getBlogCategoryListing = cache(
  async (
    slug: string,
    page: number,
  ): Promise<
    PageLookup<{ category: BlogCategoryPublicDto; listing: BlogListing }>
  > => {
    const row = await findCategoryBySlug(slug);
    if (row?.isActive) {
      const result = await listLivePostCards({
        categoryId: row.id,
        page,
        pageSize: BLOG_PAGE_SIZE,
      });
      return {
        kind: "found",
        data: {
          category: {
            id: row.id,
            name: row.name,
            slug: row.slug,
            description: row.description,
            seoTitle: row.seoTitle,
            metaDescription: row.metaDescription,
            noindex: row.noindex,
          },
          listing: listing(result, page),
        },
      };
    }
    if (row) return { kind: "missing" };
    const id = await findSlugHistoryTarget("BLOG_CATEGORY", slug);
    const target = id ? await findCategoryById(id) : null;
    return target?.isActive
      ? { kind: "redirect", to: `/blog/category/${target.slug}` }
      : { kind: "missing" };
  },
);

export const getLivePost = cache(
  async (slug: string): Promise<PageLookup<BlogPostPublicDto>> => {
    const row = await findPostBySlug(slug);
    if (row) {
      const live =
        row.isPublished &&
        row.publishedAt !== null &&
        row.publishedAt.getTime() <= Date.now();
      if (!live) return { kind: "missing" };
      return {
        kind: "found",
        data: {
          ...toCardDto({
            id: row.id,
            title: row.title,
            slug: row.slug,
            excerpt: row.excerpt,
            coverUrl: row.coverUrl,
            coverAlt: row.coverAlt,
            authorName: row.authorName,
            publishedAt: row.publishedAt,
            updatedAt: row.updatedAt,
            category: row.category ? { ...row.category, isActive: true } : null,
          }),
          content: row.content,
          seoTitle: row.seoTitle,
          metaDescription: row.metaDescription,
          noindex: row.noindex,
          faq: parseFaq(row.faq),
        },
      };
    }
    const id = await findSlugHistoryTarget("POST", slug);
    const target = id ? await findPostById(id) : null;
    return target?.isPublished
      ? { kind: "redirect", to: `/blog/${target.slug}` }
      : { kind: "missing" };
  },
);

export async function getRelatedPosts(
  postId: string,
  categorySlug: string | null,
  limit = 3,
): Promise<BlogCardDto[]> {
  const category = categorySlug ? await findCategoryBySlug(categorySlug) : null;
  const rows = await listRelatedPostCards({
    postId,
    categoryId: category?.id ?? null,
    limit,
  });
  return rows.map(toCardDto);
}

/** آخرین مقاله‌ها برای صفحه‌ی اصلی */
export const getLatestPosts = cache(
  async (limit: number): Promise<BlogCardDto[]> => {
    if (isBuildWithoutDb()) return [];
    return (await listLatestPostCards(limit)).map(toCardDto);
  },
);

export async function getBlogSitemap() {
  if (isBuildWithoutDb()) {
    return { posts: [], categories: [], latestUpdate: null };
  }
  return findBlogSitemapEntries();
}

export async function getFeedPosts(limit = 30) {
  if (isBuildWithoutDb()) return [];
  return (await listFeedPosts(limit)).map((row) => ({
    ...toCardDto(row),
    content: row.content,
  }));
}
