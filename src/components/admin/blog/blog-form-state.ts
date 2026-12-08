import { richTextImages } from "@/lib/rich-text";
import type { BlogPostFormInput } from "@/lib/validation/blog";
import type { BlogPostAdminDto } from "@/server/services/blog-admin.service";

import {
  emptySeoForm,
  seoFormFrom,
  type SeoFormState,
  toSeoInput,
} from "../seo/seo-form-state";

export interface BlogPostFormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverUrl: string | null;
  coverAlt: string;
  categoryId: string;
  authorName: string;
  isPublished: boolean;
  publishDate: string;
  publishTime: string;
  seo: SeoFormState;
}

export function blogPostFormFrom(
  post: BlogPostAdminDto | null,
): BlogPostFormState {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    excerpt: post?.excerpt ?? "",
    content: post?.content ?? "",
    coverUrl: post?.coverUrl ?? null,
    coverAlt: post?.coverAlt ?? "",
    categoryId: post?.categoryId ?? "",
    authorName: post?.authorName ?? "",
    isPublished: post?.isPublished ?? false,
    publishDate: post?.publishDate ?? "",
    publishTime: post?.publishTime ?? "",
    seo: post ? seoFormFrom(post) : emptySeoForm(false),
  };
}

export function toBlogPostInput(state: BlogPostFormState): BlogPostFormInput {
  return {
    title: state.title,
    slug: state.slug,
    excerpt: state.excerpt,
    content: state.content,
    coverUrl: state.coverUrl,
    coverAlt: state.coverAlt,
    categoryId: state.categoryId,
    authorName: state.authorName,
    isPublished: state.isPublished,
    publishDate: state.publishDate,
    publishTime: state.publishTime,
    ...toSeoInput(state.seo),
  };
}

/** تصاویر مقاله برای تحلیلگر سئو: شاخص + تصاویر داخل متن (بررسی alt) */
export function blogImages(
  state: BlogPostFormState,
): { alt: string; isPrimary: boolean }[] {
  const inline = richTextImages(state.content).map((image) => ({
    alt: image.alt,
    isPrimary: false,
  }));
  return state.coverUrl
    ? [{ alt: state.coverAlt, isPrimary: true }, ...inline]
    : inline;
}
