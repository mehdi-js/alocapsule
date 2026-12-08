import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";

import { JsonLd } from "@/components/seo/JsonLd";
import { BlogGrid } from "@/components/shop/BlogCard";
import { BlogCategoryNav, BlogContainer } from "@/components/shop/BlogChrome";
import { Breadcrumb } from "@/components/shop/Breadcrumb";
import { ShopPagination } from "@/components/shop/ShopPagination";
import { blogCategoryPath } from "@/lib/blog";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { safeDecode } from "@/lib/utils";
import {
  getBlogCategoryLinks,
  getBlogCategoryListing,
} from "@/server/services/blog.service";
import { getSeoContext } from "@/server/services/seo-settings.service";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function pageNumber(searchParams: SearchParams): Promise<number> {
  const raw = (await searchParams).page;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return Math.max(1, Number.parseInt(value ?? "", 10) || 1);
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const [{ slug }, page] = await Promise.all([
    params,
    pageNumber(searchParams),
  ]);
  const lookup = await getBlogCategoryListing(safeDecode(slug), page);
  if (lookup.kind !== "found") return {};
  const { category, listing } = lookup.data;
  return buildPageMetadata(await getSeoContext(), {
    title: category.seoTitle || `${category.name}؛ مقاله‌های وبلاگ`,
    description: category.metaDescription || category.description,
    path: blogCategoryPath(category.slug),
    noindex: category.noindex || listing.total === 0,
    listing: { page, filtered: false, search: false },
  });
}

export default async function BlogCategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ slug }, page] = await Promise.all([
    params,
    pageNumber(searchParams),
  ]);
  const lookup = await getBlogCategoryListing(safeDecode(slug), page);
  if (lookup.kind === "redirect") permanentRedirect(lookup.to);
  if (lookup.kind === "missing") notFound();
  const { category, listing } = lookup.data;
  const basePath = blogCategoryPath(category.slug);
  if (listing.posts.length === 0 && page > listing.pageCount) {
    redirect(
      listing.pageCount > 1
        ? `${basePath}?page=${listing.pageCount}`
        : basePath,
    );
  }

  const [context, categories] = await Promise.all([
    getSeoContext(),
    getBlogCategoryLinks(),
  ]);
  const crumbs = [
    { name: "خانه", path: "/" },
    { name: "وبلاگ", path: "/blog" },
    { name: category.name, path: basePath },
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
      <Breadcrumb
        items={[
          { label: "خانه", href: "/" },
          { label: "وبلاگ", href: "/blog" },
          { label: category.name },
        ]}
      />
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold md:text-[40px]">
          {category.name}
        </h1>
        {category.description && page === 1 ? (
          <p className="text-ink-soft max-w-[720px] leading-8">
            {category.description}
          </p>
        ) : null}
      </header>
      <BlogCategoryNav categories={categories} activeSlug={category.slug} />
      <BlogGrid posts={listing.posts} />
      <ShopPagination
        page={listing.page}
        pageCount={listing.pageCount}
        buildHref={(target) =>
          target > 1 ? `${basePath}?page=${target}` : basePath
        }
      />
    </BlogContainer>
  );
}
