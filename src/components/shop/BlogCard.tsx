import Image from "next/image";
import Link from "next/link";

import { blogCategoryPath, blogPostPath } from "@/lib/blog";
import { formatJalaliLong } from "@/lib/date";
import type { BlogCardDto } from "@/server/services/blog.service";

import { ArrowIcon, CylinderIcon } from "./icons";

/**
 * کارت مقاله (فهرست وبلاگ، دسته، مقاله‌های مرتبط و صفحه‌ی اصلی). تصویر ۱۶:۹؛
 * بدون تصویر شاخص یک نمای صنعتی جایگزین می‌شود. `headingLevel`: سطح تیتر کارت
 * با توجه به جای قرارگیری (۲ زیر H1 صفحه، ۳ داخل بخشی که خودش H2 دارد).
 */
export function BlogCard({
  post,
  headingLevel = 2,
  priority = false,
}: {
  post: BlogCardDto;
  headingLevel?: 2 | 3;
  priority?: boolean;
}) {
  const Heading = `h${headingLevel}` as "h2" | "h3";
  return (
    <article className="bg-card border-control hover:border-brand/60 group relative flex flex-col overflow-hidden rounded-[22px] border transition">
      <Link
        href={blogPostPath(post.slug)}
        tabIndex={-1}
        aria-hidden
        className="relative block aspect-video overflow-hidden"
      >
        {post.coverUrl ? (
          <Image
            src={post.coverUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="bg-industrial text-brand/60 flex size-full items-center justify-center">
            <CylinderIcon size={54} />
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="text-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {post.category ? (
            <Link
              href={blogCategoryPath(post.category.slug)}
              className="text-brand-strong font-bold hover:underline"
            >
              {post.category.name}
            </Link>
          ) : null}
          <time dateTime={post.publishedAt.toISOString()}>
            {formatJalaliLong(post.publishedAt)}
          </time>
        </div>
        <Heading className="text-lg leading-8 font-extrabold">
          <Link
            href={blogPostPath(post.slug)}
            className="hover:text-brand-strong transition"
          >
            {post.title}
          </Link>
        </Heading>
        {post.excerpt ? (
          <p className="text-ink-soft line-clamp-3 text-sm leading-7">
            {post.excerpt}
          </p>
        ) : null}
        <Link
          href={blogPostPath(post.slug)}
          className="text-brand-strong mt-auto flex items-center gap-2 pt-1 text-sm font-bold"
        >
          ادامه‌ی مطلب
          <ArrowIcon />
        </Link>
      </div>
    </article>
  );
}

export function BlogGrid({
  posts,
  headingLevel = 2,
}: {
  posts: BlogCardDto[];
  headingLevel?: 2 | 3;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, index) => (
        <BlogCard
          key={post.id}
          post={post}
          headingLevel={headingLevel}
          priority={index < 3}
        />
      ))}
    </div>
  );
}
