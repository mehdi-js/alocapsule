import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { JsonLd } from "@/components/seo/JsonLd";
import { BlogGrid } from "@/components/shop/BlogCard";
import { BlogCategoryNav, BlogContainer } from "@/components/shop/BlogChrome";
import { Breadcrumb } from "@/components/shop/Breadcrumb";
import { ShopPagination } from "@/components/shop/ShopPagination";
import { panel } from "@/components/shop/styles";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SITE } from "@/lib/site-content";
import {
  getBlogCategoryLinks,
  getBlogListing,
} from "@/server/services/blog.service";
import { getSeoContext } from "@/server/services/seo-settings.service";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const TITLE = "وبلاگ؛ راهنمای کپسول گاز";
const DESCRIPTION = `مقاله‌ها و راهنماهای ${SITE.name}: انتخاب اندازه‌ی کپسول، ایمنی، نکات خرید و شارژ کپسول گاز.`;

async function pageNumber(searchParams: SearchParams): Promise<number> {
  const raw = (await searchParams).page;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return Math.max(1, Number.parseInt(value ?? "", 10) || 1);
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const page = await pageNumber(searchParams);
  const [context, listing] = await Promise.all([
    getSeoContext(),
    getBlogListing(page),
  ]);
  const metadata = buildPageMetadata(context, {
    title: page > 1 ? `${TITLE} (صفحه‌ی ${page})` : TITLE,
    description: DESCRIPTION,
    path: "/blog",
    // وبلاگ خالی صفحه‌ی بی‌محتواست؛ تا اولین مقاله ایندکس نشود
    noindex: listing.total === 0,
    listing: { page, filtered: false, search: false },
  });
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { "application/rss+xml": "/blog/feed.xml" },
    },
  };
}

export default async function BlogIndexPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const page = await pageNumber(searchParams);
  const [context, listing, categories] = await Promise.all([
    getSeoContext(),
    getBlogListing(page),
    getBlogCategoryLinks(),
  ]);
  if (listing.posts.length === 0 && page > listing.pageCount) {
    redirect(
      listing.pageCount > 1 ? `/blog?page=${listing.pageCount}` : "/blog",
    );
  }

  const crumbs = [
    { name: "خانه", path: "/" },
    { name: "وبلاگ", path: "/blog" },
  ];

  return (
    <BlogContainer>
      <JsonLd
        data={[
          breadcrumbJsonLd(crumbs, context.siteUrl),
          itemListJsonLd(
            listing.posts.map((post) => ({
              name: post.title,
              path: `/blog/${post.slug}`,
            })),
            context.siteUrl,
          ),
        ]}
      />
      <Breadcrumb items={[{ label: "خانه", href: "/" }, { label: "وبلاگ" }]} />
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold md:text-[40px]">
          وبلاگ {SITE.name}
        </h1>
        <p className="text-ink-soft max-w-[720px] leading-8">{DESCRIPTION}</p>
      </header>
      <BlogCategoryNav categories={categories} />
      {listing.posts.length > 0 ? (
        <BlogGrid posts={listing.posts} />
      ) : (
        <div
          className={`${panel} flex flex-col items-center gap-3 px-6 py-16 text-center`}
        >
          <p className="text-lg font-bold">هنوز مقاله‌ای منتشر نشده است</p>
          <p className="text-muted text-sm">
            به‌زودی راهنماهای کپسول گاز اینجا قرار می‌گیرد.
          </p>
        </div>
      )}
      <ShopPagination
        page={listing.page}
        pageCount={listing.pageCount}
        buildHref={(target) => (target > 1 ? `/blog?page=${target}` : "/blog")}
      />
    </BlogContainer>
  );
}
