import Link from "next/link";
import type { ReactNode } from "react";

import { cn, toPersianDigits } from "@/lib/utils";
import type { BlogCategoryLink } from "@/server/services/blog.service";

import { ArrowIcon } from "./icons";
import { btnPrimary } from "./styles";

/** پوسته‌ی صفحه‌های وبلاگ: کانتینر و فاصله‌ی ثابت */
export function BlogContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-5 pt-6 pb-4 md:px-11 md:pt-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** فیلتر دسته‌ها: لینک‌های واقعی (ایندکس‌پذیر)، نه دکمه‌ی جاوااسکریپتی */
export function BlogCategoryNav({
  categories,
  activeSlug,
}: {
  categories: BlogCategoryLink[];
  activeSlug?: string;
}) {
  if (categories.length === 0) return null;
  const chip =
    "rounded-full border px-4 py-2 text-sm font-bold transition border-control hover:border-strong";
  return (
    <nav aria-label="دسته‌های وبلاگ" className="flex flex-wrap gap-2.5">
      <Link
        href="/blog"
        aria-current={activeSlug ? undefined : "page"}
        className={cn(
          chip,
          !activeSlug && "border-action bg-action text-on-brand",
        )}
      >
        همه‌ی مقاله‌ها
      </Link>
      {categories.map((category) => (
        <Link
          key={category.slug}
          href={`/blog/category/${category.slug}`}
          aria-current={activeSlug === category.slug ? "page" : undefined}
          className={cn(
            chip,
            activeSlug === category.slug &&
              "border-action bg-action text-on-brand",
          )}
        >
          {category.name}
          <span className="ms-1.5 text-xs opacity-70">
            {toPersianDigits(category.count)}
          </span>
        </Link>
      ))}
    </nav>
  );
}

/** دعوت به خرید در انتهای مقاله: لینک به صفحه‌های فروش (لینک داخلی، بدون ادعای ساختگی) */
export function BlogShopCta({
  links,
}: {
  links: { name: string; path: string }[];
}) {
  return (
    <aside
      aria-labelledby="blog-cta"
      className="bg-industrial border-brand/40 relative flex flex-col gap-4 overflow-hidden rounded-[22px] border p-6 md:p-8"
    >
      <h2 id="blog-cta" className="text-xl font-extrabold md:text-2xl">
        قیمت و سفارش آنلاین کپسول گاز
      </h2>
      <p className="text-ink-soft max-w-[640px] text-sm leading-8">
        قیمت روز هر اندازه و نوع را ببینید و همین‌جا سفارش بدهید، یا در بخش
        استعلام سریع صفحه‌ی اصلی قیمت را محاسبه کنید.
      </p>
      <div className="flex flex-wrap gap-3">
        {links.map((link) => (
          <Link
            key={link.path}
            href={link.path}
            className="border-outline hover:bg-card inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold transition"
          >
            {link.name}
            <ArrowIcon />
          </Link>
        ))}
        <Link href="/#quick-quote" className={btnPrimary}>
          استعلام سریع قیمت
        </Link>
      </div>
    </aside>
  );
}

/** فهرست مطالب مقاله (از سرتیترهای `##`)؛ لینک‌های لنگر با HTML ساده کار می‌کنند */
export function ArticleToc({
  items,
}: {
  items: { id: string; text: string }[];
}) {
  if (items.length < 2) return null;
  return (
    <nav
      aria-labelledby="toc-title"
      className="bg-card border-control rounded-[18px] border p-5"
    >
      <p id="toc-title" className="mb-3 text-sm font-extrabold">
        فهرست مطالب
      </p>
      <ol className="text-ink-soft flex list-decimal flex-col gap-2 ps-5 text-sm leading-7">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className="hover:text-brand-strong">
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
