import type { Metadata } from "next";

import { JsonLd } from "@/components/seo/JsonLd";
import {
  FeaturedProducts,
  HomeAbout,
  HomeCategories,
  HomeCta,
  HomeCustomers,
  HomeHero,
  HomeLatestPosts,
  HomeQuickQuote,
  HomeStats,
  HomeSteps,
} from "@/components/shop/HomeSections";
import { HomeSeoContent } from "@/components/shop/HomeSeoContent";
import { SearchForm } from "@/components/shop/SearchForm";
import { applyContentTokens, applyTokensToFaq } from "@/lib/content-tokens";
import {
  faqPageJsonLd,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo/jsonld";
import { buildHomeMetadata } from "@/lib/seo/metadata";
import { BRAND_TAGLINE } from "@/lib/seo/settings";
import { socialLinks } from "@/lib/site-settings";
import { toPersianDigits } from "@/lib/utils";
import { getBanners } from "@/server/services/banner.service";
import { getLatestPosts } from "@/server/services/blog.service";
import {
  getLocalBusinessJsonLd,
  profileUrls,
} from "@/server/services/business-schema.service";
import { listFeaturedProducts } from "@/server/services/catalog.service";
import {
  getQuickQuoteServices,
  listFeaturedCategories,
} from "@/server/services/catalog-page.service";
import { getContentTokenValues } from "@/server/services/content-tokens.service";
import {
  getSeoContext,
  getSeoSettings,
} from "@/server/services/seo-settings.service";
import { getSiteSettings } from "@/server/services/site-settings.service";
import {
  getBusinessSettings,
  getHomeSettings,
} from "@/server/services/store-content.service";

/** بازسازی دوره‌ای؛ تغییر محصول در ادمین هم با revalidatePath فوراً اعمال می‌شود. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const [context, seo] = await Promise.all([getSeoContext(), getSeoSettings()]);
  return buildHomeMetadata(context, seo.home);
}

export default async function HomePage() {
  const [
    featured,
    categories,
    banners,
    seo,
    context,
    site,
    home,
    business,
    tokens,
    localBusiness,
    latestPosts,
  ] = await Promise.all([
    listFeaturedProducts(),
    listFeaturedCategories(),
    getBanners(),
    getSeoSettings(),
    getSeoContext(),
    getSiteSettings(),
    getHomeSettings(),
    getBusinessSettings(),
    getContentTokenValues(),
    getLocalBusinessJsonLd(),
    getLatestPosts(3),
  ]);
  const quoteServices = await getQuickQuoteServices({
    service: business.priceIncludesNote,
    product: business.priceIncludesNoteProducts,
  });
  // مقدارهای ارسال از تنظیمات جایگزین می‌شوند، نه متن ثابت (SEO.md §۱۰.۱)
  const homeContent = applyContentTokens(seo.home.content, tokens);
  const homeFaq = applyTokensToFaq(seo.home.faq, tokens);

  return (
    <div className="flex flex-col">
      <JsonLd
        data={[
          organizationJsonLd({
            siteUrl: context.siteUrl,
            brandName: seo.brandName,
            alternateNames: seo.alternateNames,
            description: BRAND_TAGLINE,
            legalName: seo.orgLegalName || null,
            logoUrl: seo.orgLogoUrl || null,
            phone: business.phone || null,
            email: site.contact.email || null,
            sameAs: profileUrls(socialLinks(site.social).map((s) => s.href)),
          }),
          localBusiness,
          websiteJsonLd({
            siteUrl: context.siteUrl,
            brandName: seo.brandName,
            alternateNames: seo.alternateNames,
          }),
          faqPageJsonLd(homeFaq),
        ]}
      />
      <div className="px-5 pt-4 md:hidden">
        <SearchForm />
      </div>
      <HomeHero
        h1={seo.home.h1}
        home={home}
        phone={business.phone}
        images={banners.heroSlides[0] ?? { desktop: null, mobile: null }}
        trust={[
          ...site.trustItems,
          {
            title: "پشتیبانی تلفنی",
            subtitle: toPersianDigits(business.phone),
          },
        ]}
      />
      <HomeCategories categories={categories} />
      <HomeQuickQuote
        services={quoteServices}
        phone={business.phone}
        images={banners.images.quickQuote}
      />
      <HomeSteps home={home} />
      <FeaturedProducts title={home.featuredTitle} products={featured} />
      <HomeLatestPosts posts={latestPosts} />
      <HomeAbout home={home} images={banners.images.story} />
      <HomeCustomers home={home} />
      <HomeStats home={home} />
      <HomeCta
        home={home}
        phone={business.phone}
        images={banners.images.promo}
      />
      <div className="mx-auto w-full max-w-[1400px] px-5 py-10 md:px-11 md:py-14">
        <HomeSeoContent content={homeContent} faq={homeFaq} />
      </div>
    </div>
  );
}
