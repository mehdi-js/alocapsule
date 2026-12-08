import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

import { JsonLd } from "@/components/seo/JsonLd";
import { BlogGrid } from "@/components/shop/BlogCard";
import {
  ArticleToc,
  BlogContainer,
  BlogShopCta,
} from "@/components/shop/BlogChrome";
import { Breadcrumb } from "@/components/shop/Breadcrumb";
import { FaqSection } from "@/components/shop/FaqSection";
import { RichText } from "@/components/ui/RichText";
import { blogCategoryPath, blogPostPath, readingMinutes } from "@/lib/blog";
import { applyContentTokens, applyTokensToFaq } from "@/lib/content-tokens";
import { formatJalaliLong } from "@/lib/date";
import { ogImageKey } from "@/lib/image/urls";
import { richTextOutline, richTextToPlain } from "@/lib/rich-text";
import {
  blogPostingJsonLd,
  breadcrumbJsonLd,
  faqPageJsonLd,
} from "@/lib/seo/jsonld";
import { buildArticleMetadata } from "@/lib/seo/metadata";
import { countWords } from "@/lib/seo/text";
import { safeDecode, toPersianDigits } from "@/lib/utils";
import { getLivePost, getRelatedPosts } from "@/server/services/blog.service";
import { listFeaturedCategories } from "@/server/services/catalog-page.service";
import { getContentTokenValues } from "@/server/services/content-tokens.service";
import { getSeoContext } from "@/server/services/seo-settings.service";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const lookup = await getLivePost(safeDecode((await params).slug));
  if (lookup.kind !== "found") return {};
  const post = lookup.data;
  return buildArticleMetadata(await getSeoContext(), {
    title: post.title,
    slug: post.slug,
    seoTitle: post.seoTitle,
    metaDescription: post.metaDescription,
    text: post.excerpt || post.content,
    noindex: post.noindex,
    image: post.coverUrl
      ? {
          url: ogImageKey(post.coverUrl),
          width: 1200,
          height: 630,
          alt: post.coverAlt,
        }
      : null,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    authorName: post.authorName,
    categoryName: post.category?.name ?? null,
  });
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const lookup = await getLivePost(safeDecode((await params).slug));
  if (lookup.kind === "redirect") permanentRedirect(lookup.to);
  if (lookup.kind === "missing") notFound();

  const [context, tokens, related, featured] = await Promise.all([
    getSeoContext(),
    getContentTokenValues(),
    getRelatedPosts(lookup.data.id, lookup.data.category?.slug ?? null),
    listFeaturedCategories(),
  ]);
  // زمان تحویل و ساعت‌ها از تنظیمات (مثل صفحه‌های ثابت)
  const post = {
    ...lookup.data,
    content: applyContentTokens(lookup.data.content, tokens),
    faq: applyTokensToFaq(lookup.data.faq, tokens),
  };
  const path = blogPostPath(post.slug);
  const crumbs = [
    { name: "خانه", path: "/" },
    { name: "وبلاگ", path: "/blog" },
    ...(post.category
      ? [
          {
            name: post.category.name,
            path: blogCategoryPath(post.category.slug),
          },
        ]
      : []),
    { name: post.title, path },
  ];
  const outline = richTextOutline(post.content);
  const words = countWords(richTextToPlain(post.content));
  const ctaLinks = featured.slice(0, 3).map(({ name, path: href }) => ({
    name,
    path: href,
  }));

  return (
    <BlogContainer>
      <JsonLd
        data={[
          blogPostingJsonLd({
            siteUrl: context.siteUrl,
            title: post.title,
            description: post.metaDescription || post.excerpt,
            path,
            imageUrl: post.coverUrl ? ogImageKey(post.coverUrl) : null,
            publishedAt: post.publishedAt,
            modifiedAt: post.updatedAt,
            authorName: post.authorName,
            section: post.category?.name ?? null,
            wordCount: words,
          }),
          breadcrumbJsonLd(crumbs, context.siteUrl),
          faqPageJsonLd(post.faq),
        ]}
      />
      <Breadcrumb
        items={crumbs.map((crumb, index) => ({
          label: crumb.name,
          href: index < crumbs.length - 1 ? crumb.path : undefined,
        }))}
      />
      <header className="flex max-w-[860px] flex-col gap-4">
        {post.category ? (
          <Link
            href={blogCategoryPath(post.category.slug)}
            className="text-brand-strong w-fit text-sm font-bold hover:underline"
          >
            {post.category.name}
          </Link>
        ) : null}
        <h1 className="text-3xl leading-[1.5] font-extrabold md:text-[40px]">
          {post.title}
        </h1>
        <p className="text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {post.authorName ? <span>{post.authorName}</span> : null}
          <time dateTime={post.publishedAt.toISOString()}>
            {formatJalaliLong(post.publishedAt)}
          </time>
          <span>
            زمان مطالعه: {toPersianDigits(readingMinutes(post.content))} دقیقه
          </span>
          {post.updatedAt.getTime() - post.publishedAt.getTime() >
          24 * 3_600_000 ? (
            <span>به‌روزرسانی: {formatJalaliLong(post.updatedAt)}</span>
          ) : null}
        </p>
      </header>
      {post.coverUrl ? (
        <Image
          src={post.coverUrl}
          alt={post.coverAlt ?? ""}
          width={1600}
          height={900}
          priority
          sizes="(min-width: 1200px) 1100px, 100vw"
          className="border-control aspect-video w-full rounded-[22px] border object-cover"
        />
      ) : null}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="min-w-0 max-w-[760px]">
          <RichText
            text={post.content}
            anchorHeadings
            className="gap-5 text-[17px] leading-9"
          />
        </article>
        {outline.length >= 2 ? (
          <div className="order-first lg:sticky lg:top-24 lg:order-none lg:self-start">
            <ArticleToc items={outline} />
          </div>
        ) : null}
      </div>
      <FaqSection items={post.faq} id="post-faq" />
      <BlogShopCta links={ctaLinks} />
      {related.length > 0 ? (
        <section aria-labelledby="related" className="flex flex-col gap-5">
          <h2 id="related" className="text-2xl font-extrabold">
            مقاله‌های مرتبط
          </h2>
          <BlogGrid posts={related} headingLevel={3} />
        </section>
      ) : null}
    </BlogContainer>
  );
}
