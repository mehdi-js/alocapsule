import Link from "next/link";
import type { ComponentType, ReactNode } from "react";

import { BANNER_SLOTS, type BannerImages, HERO_SIZES } from "@/lib/banners";
import { splitHeroTitle } from "@/lib/hero-title";
import type { HomeSettings } from "@/lib/home-settings";
import type { QuoteService } from "@/lib/quick-quote";
import { SITE } from "@/lib/site-content";
import { phoneHref } from "@/lib/site-settings";
import { cn, toPersianDigits } from "@/lib/utils";
import type { BlogCardDto } from "@/server/services/blog.service";
import type { ProductCardDto } from "@/server/services/catalog.service";
import type { FeaturedCategoryDto } from "@/server/services/catalog-page.service";

import { BannerImage } from "./BannerImage";
import { BlogGrid } from "./BlogCard";
import { HeroArt } from "./HeroArt";
import {
  ArrowIcon,
  CardIcon,
  ClipboardIcon,
  CylinderIcon,
  FlameIcon,
  FlaskIcon,
  GearIcon,
  HeadsetIcon,
  PhoneIcon,
  RefillIcon,
  ShieldIcon,
  TruckIcon,
  WrenchIcon,
} from "./icons";
import { ProductCard } from "./ProductCard";
import { QuickQuote } from "./QuickQuote";
import { btnOutline, btnPrimary, panel } from "./styles";

/**
 * بخش‌های صفحه‌ی اصلی الو کپسول در تم صنعتی تیره (ریدیزاین). همه‌ی متن‌ها از
 * `home.*` در `Setting` می‌آیند و در پنل ادمین ویرایش می‌شوند؛ دسته‌ها و قیمت‌ها
 * از دیتابیس‌اند و هیچ ادعا یا عدد ساختگی نیست. هر بخش خودش کانتینر و فاصله‌ی
 * عمودی دارد تا بخش‌های تمام‌عرض (هیرو، محاسبه، دعوت) و کانتینری بتوانند
 * کنار هم بنشینند.
 */

type IconType = ComponentType<{ size?: number; className?: string }>;

function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[1400px] px-5 md:px-11", className)}
    >
      {children}
    </div>
  );
}

/** عنوان بخش با خط نارنجی دو طرف (طبق طراحی)؛ `link` سمت چپ می‌نشیند */
function SectionHeading({
  id,
  children,
  link,
}: {
  id: string;
  children: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex items-center gap-4 md:gap-6">
      <span aria-hidden className="bg-brand/70 hidden h-px flex-1 md:block" />
      <h2 id={id} className="text-2xl font-extrabold md:text-[32px]">
        {children}
      </h2>
      <span aria-hidden className="bg-brand/70 h-px flex-1" />
      {link ? (
        <Link
          href={link.href}
          className="text-brand-strong hover:text-brand-strong-hover flex shrink-0 items-center gap-2 text-sm font-bold transition"
        >
          {link.label}
          <ArrowIcon />
        </Link>
      ) : null}
    </div>
  );
}

export interface TrustItem {
  title: string;
  subtitle: string;
}

const TRUST_ICONS_ROW: IconType[] = [
  RefillIcon,
  TruckIcon,
  CardIcon,
  HeadsetIcon,
];

/** ۱) هیرو: تیتر، دو دکمه، تصویرسازی/عکس سیلندرها و نوار مزیت‌ها */
export function HomeHero({
  h1,
  home,
  phone,
  images,
  trust,
}: {
  /** تنها H1 صفحه (از تنظیمات سئو)؛ متن کوچک بالای تیتر بزرگ */
  h1: string;
  home: HomeSettings;
  phone: string;
  images: BannerImages;
  trust: TrustItem[];
}) {
  const title = splitHeroTitle(home.heroTitle);
  const hasImage = Boolean(images.desktop ?? images.mobile);
  return (
    <section className="bg-industrial relative overflow-hidden pb-10 md:pb-14">
      <span
        aria-hidden
        className="bg-brand/80 absolute inset-x-0 bottom-0 h-px"
      />
      <Container className="grid items-center gap-8 pt-8 md:grid-cols-[1fr_1.05fr] md:gap-10 md:pt-14">
        <div className="flex flex-col gap-4 [animation:rise-in_600ms_ease_both] md:gap-5">
          <h1 className="text-brand-strong text-[15px] font-bold">{h1}</h1>
          <p className="text-[34px] leading-[1.35] font-extrabold md:text-[54px] md:leading-[1.3]">
            {title.plain.split("\n").map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
            {title.accent ? (
              <span className="text-brand-strong block">{title.accent}</span>
            ) : null}
          </p>
          <p className="text-ink-soft max-w-[520px] text-base leading-[2] md:text-[17px]">
            {home.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href={home.heroPrimaryHref} className={btnPrimary}>
              {home.heroPrimaryCta}
              <ArrowIcon />
            </Link>
            <a href={phoneHref(phone)} className={btnOutline}>
              <PhoneIcon size={18} />
              {home.heroSecondaryCta}
              <span dir="ltr" className="text-muted text-sm font-medium">
                {toPersianDigits(phone)}
              </span>
            </a>
          </div>
        </div>

        {hasImage ? (
          <div className="relative mx-auto aspect-[4/3] w-full max-w-[600px] md:aspect-[6/5]">
            <div className="bg-brand/15 absolute inset-[10%] animate-[glow-pulse_4s_ease-in-out_infinite] rounded-full blur-3xl" />
            <BannerImage
              images={images}
              alt=""
              priority
              fit="contain"
              placeholderSize={HERO_SIZES.desktop}
              placeholderLabel="تصویر هیرو"
              className="relative h-full w-full"
            />
          </div>
        ) : (
          <HeroArt />
        )}
      </Container>

      {trust.length > 0 ? (
        <Container className="mt-8 md:mt-12">
          <ul className="clip-chamfer border-control bg-panel/80 grid grid-cols-2 gap-px border backdrop-blur md:grid-cols-4">
            {trust.map((item, index) => {
              const TrustIcon =
                TRUST_ICONS_ROW[index % TRUST_ICONS_ROW.length]!;
              return (
                <li
                  key={item.title}
                  className="bg-panel/60 flex items-center gap-3.5 p-4 md:p-5"
                >
                  <span className="text-brand flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand/40">
                    <TrustIcon size={24} />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[13px] font-bold md:text-base">
                      {item.title}
                    </span>
                    <span className="text-muted text-[11px] leading-5 md:text-[13px]">
                      {item.subtitle}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Container>
      ) : null}
    </section>
  );
}

/** آیکون هر دسته (بر اساس نامک)؛ نامک ناشناخته ⇒ سیلندر */
export function categoryIcon(slug: string): IconType {
  if (slug.includes("refill") || slug.includes("charge")) return RefillIcon;
  if (slug.includes("used")) return WrenchIcon;
  if (slug.includes("picnic")) return FlameIcon;
  if (slug.includes("other") || slug.includes("gases")) return FlaskIcon;
  return CylinderIcon;
}

/** ۲) خدمات و محصولات: کارت‌های دسته‌های دارای پرچم `isFeatured` از دیتابیس */
export function HomeCategories({
  categories,
}: {
  categories: FeaturedCategoryDto[];
}) {
  if (categories.length === 0) return null;
  return (
    <section
      aria-labelledby="home-categories"
      className="py-10 md:py-16"
      id="services"
    >
      <Container className="flex flex-col gap-8">
        <SectionHeading id="home-categories">خدمات و محصولات</SectionHeading>
        <ul
          className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(var(--cols),minmax(0,1fr))] md:gap-5"
          style={{ ["--cols" as string]: Math.min(categories.length, 4) }}
        >
          {categories.map((category) => {
            const CategoryIcon = categoryIcon(category.slug);
            return (
              <li key={category.id}>
                <Link
                  href={category.path}
                  className="corner-mark clip-chamfer border-control bg-panel hover:border-brand group flex h-full flex-col items-center gap-3 border p-5 text-center transition hover:-translate-y-0.5 md:p-6"
                >
                  <span className="text-ink flex size-16 items-center justify-center">
                    <CategoryIcon size={52} className="stroke-[1.2]" />
                  </span>
                  <span className="text-base font-bold md:text-lg">
                    {category.name}
                  </span>
                  {category.description ? (
                    <span className="text-muted text-xs leading-6 md:text-sm md:leading-7">
                      {category.description}
                    </span>
                  ) : null}
                  <span
                    aria-hidden
                    className="border-brand text-brand group-hover:bg-brand group-hover:text-on-brand mt-auto flex size-8 items-center justify-center rounded-full border transition"
                  >
                    <ArrowIcon size={14} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/** ۳) محاسبه و استعلام سریع: نوار روشن تمام‌عرض با فرم قیمت واقعی */
export function HomeQuickQuote({
  services,
  phone,
  images,
}: {
  services: QuoteService[];
  phone: string;
  images: BannerImages;
}) {
  if (services.length === 0) return null;
  return (
    <section
      id="quick-quote"
      aria-labelledby="home-quote"
      className="theme-light bg-surface-alt text-ink relative scroll-mt-24 overflow-hidden"
    >
      {(images.desktop ?? images.mobile) ? (
        <div
          aria-hidden
          className="absolute inset-y-0 start-0 w-2/3 opacity-35 [mask-image:linear-gradient(to_right,black,transparent)] max-md:w-full"
        >
          <BannerImage
            images={images}
            alt=""
            placeholderSize={BANNER_SLOTS.quickQuote.desktop}
            placeholderLabel=""
            className="h-full w-full"
          />
        </div>
      ) : null}
      <span
        aria-hidden
        className="bg-brand/70 absolute inset-x-0 bottom-0 h-px"
      />
      <Container className="relative flex flex-col gap-6 py-10 md:py-14">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="bg-brand mt-1.5 h-9 w-2 shrink-0 -skew-x-[20deg] rounded-[1px]"
          />
          <div className="flex flex-col gap-1.5">
            <h2
              id="home-quote"
              className="text-2xl font-extrabold md:text-[30px]"
            >
              محاسبه و استعلام سریع
            </h2>
            <p className="text-muted text-sm leading-7">
              برای دیدن قیمت واقعی هر اندازه، موارد زیر را انتخاب کنید.
            </p>
          </div>
        </div>
        <QuickQuote services={services} phone={phone} />
      </Container>
    </section>
  );
}

const STEP_ICONS: IconType[] = [ClipboardIcon, GearIcon, TruckIcon, ShieldIcon];

/** ۴) مراحل سفارش تا تحویل: خط چین متحرک بین مرحله‌ها */
export function HomeSteps({ home }: { home: HomeSettings }) {
  const count = home.steps.length;
  return (
    <section aria-labelledby="home-steps" className="py-10 md:py-16">
      <Container className="flex flex-col gap-10">
        <SectionHeading id="home-steps">{home.stepsTitle}</SectionHeading>
        <ol
          className="grid gap-8 sm:grid-cols-2 md:grid-cols-[repeat(var(--steps),minmax(0,1fr))] md:gap-6"
          style={{ ["--steps" as string]: count }}
        >
          {home.steps.map((step, index) => {
            const StepIcon = STEP_ICONS[index % STEP_ICONS.length]!;
            const last = index === count - 1;
            return (
              <li
                key={`${step.title}-${index}`}
                className="relative flex flex-col items-center gap-3 text-center md:items-start md:text-start"
              >
                <span className="relative flex shrink-0 items-center justify-center">
                  <span className="border-brand bg-panel text-brand flex size-16 items-center justify-center rounded-full border-2">
                    <StepIcon size={28} />
                  </span>
                  <span className="bg-action text-on-brand absolute -top-1 -end-1 flex size-7 items-center justify-center rounded-full text-sm font-extrabold">
                    {toPersianDigits(index + 1)}
                  </span>
                </span>
                <h3 className="text-base font-bold">{step.title}</h3>
                <p className="text-muted text-sm leading-7">{step.text}</p>
                {!last ? (
                  <span
                    aria-hidden
                    className="flow-line absolute top-8 hidden md:block"
                    style={{
                      insetInlineStart: "4.75rem",
                      width: "calc(100% - 4.25rem + 1.5rem)",
                    }}
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/** ۵) محصولات منتخب: کارت با برچسب «خدمت» و حالت «استعلام قیمت» */
export function FeaturedProducts({
  title,
  products,
}: {
  title: string;
  products: ProductCardDto[];
}) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="home-featured" className="py-10 md:py-14">
      <Container className="flex flex-col gap-8">
        <SectionHeading
          id="home-featured"
          link={{ href: "/products", label: "مشاهده همه محصولات" }}
        >
          {title}
        </SectionHeading>
        <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </Container>
    </section>
  );
}

/** آخرین مقاله‌های وبلاگ (فقط وقتی مقاله‌ی منتشرشده هست) */
export function HomeLatestPosts({ posts }: { posts: BlogCardDto[] }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="home-blog" className="py-10 md:py-14">
      <Container className="flex flex-col gap-8">
        <SectionHeading
          id="home-blog"
          link={{ href: "/blog", label: "همه‌ی مقاله‌ها" }}
        >
          آخرین مقاله‌ها
        </SectionHeading>
        <BlogGrid posts={posts} headingLevel={3} />
      </Container>
    </section>
  );
}

/** ۶) درباره ما (خلاصه) + لینک به `/about` */
export function HomeAbout({
  home,
  images,
}: {
  home: HomeSettings;
  images: BannerImages;
}) {
  return (
    <section aria-labelledby="home-about" className="py-6 md:py-10">
      <Container>
        <div
          className={cn(
            panel,
            "clip-chamfer grid items-center gap-8 p-5 md:grid-cols-2 md:p-8",
          )}
        >
          <div className="flex flex-col items-start gap-4">
            <h2
              id="home-about"
              className="text-2xl font-extrabold md:text-[32px]"
            >
              {home.aboutTitle}
            </h2>
            <p className="text-ink-soft text-[15px] leading-[2]">
              {home.aboutText}
            </p>
            <Link href="/about" className={btnOutline}>
              درباره‌ی {SITE.name}
              <ArrowIcon />
            </Link>
          </div>
          <BannerImage
            images={images}
            alt=""
            placeholderSize={BANNER_SLOTS.story.desktop}
            placeholderLabel="تصویر نمونه"
            className="aspect-[2/1] w-full rounded-2xl"
          />
        </div>
      </Container>
    </section>
  );
}

/** ۷) مشتریان ما: خانگی / تجاری / صنعتی */
export function HomeCustomers({ home }: { home: HomeSettings }) {
  return (
    <section aria-labelledby="home-customers" className="py-10 md:py-14">
      <Container className="flex flex-col gap-8">
        <SectionHeading id="home-customers">
          {home.customersTitle}
        </SectionHeading>
        <ul className="grid gap-4 md:grid-cols-3 md:gap-5">
          {home.customers.map((customer) => (
            <li
              key={customer.title}
              className="bg-panel border-control clip-chamfer flex flex-col gap-2 border p-5"
            >
              <h3 className="text-brand-strong text-lg font-extrabold">
                {customer.title}
              </h3>
              <p className="text-muted text-sm leading-7">{customer.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** ۸) آمار: فقط عددهای واقعی؛ خالی ⇒ کل بخش پنهان (عدد صفر/ساختگی نمی‌گذاریم) */
export function HomeStats({ home }: { home: HomeSettings }) {
  if (home.stats.length === 0) return null;
  return (
    <section aria-label="آمار" className="py-6 md:py-10">
      <Container>
        <div className="bg-brand-soft border-brand/30 clip-chamfer grid grid-cols-2 gap-6 border p-6 md:grid-cols-4 md:p-8">
          {home.stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center gap-1 text-center"
            >
              <span className="text-brand-strong text-[30px] font-extrabold md:text-4xl">
                {stat.value}
              </span>
              <span className="text-muted text-sm">{stat.label}</span>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

/** ۹) دعوت پایانی به تماس: بنر تمام‌عرض با پرده‌ی تیره و دکمه‌ی تماس */
export function HomeCta({
  home,
  phone,
  images,
}: {
  home: HomeSettings;
  phone: string;
  images: BannerImages;
}) {
  const hasImage = Boolean(images.desktop ?? images.mobile);
  return (
    <section
      aria-labelledby="home-cta"
      className="bg-deep text-on-media border-brand/60 bg-industrial relative mt-6 overflow-hidden border-y md:mt-10"
    >
      {hasImage ? (
        <>
          <BannerImage
            images={images}
            alt=""
            placeholderSize={BANNER_SLOTS.promo.desktop}
            placeholderLabel=""
            className="absolute inset-0 h-full w-full"
          />
          <div className="from-deep via-deep/85 absolute inset-0 bg-gradient-to-l to-transparent max-md:bg-gradient-to-t" />
        </>
      ) : null}
      <Container className="relative flex flex-col items-start gap-6 py-12 md:flex-row md:items-center md:justify-between md:py-16">
        <div className="flex max-w-[640px] flex-col gap-2.5">
          <h2 id="home-cta" className="text-2xl font-extrabold md:text-[34px]">
            {home.ctaTitle}
          </h2>
          <p className="text-on-media/80 text-[15px] leading-8">
            {home.ctaText}
          </p>
        </div>
        <a
          href={phoneHref(phone)}
          className={cn(btnPrimary, "shrink-0 text-lg")}
        >
          <PhoneIcon size={20} />
          <span dir="ltr">{toPersianDigits(phone)}</span>
        </a>
      </Container>
    </section>
  );
}
