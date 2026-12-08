"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_LINKS } from "@/lib/site-content";
import { phoneHref } from "@/lib/site-settings";
import { cn, toPersianDigits } from "@/lib/utils";

import { useCart } from "./cart/CartProvider";
import { CartIcon, ChartIcon, PhoneIcon, SearchIcon, UserIcon } from "./icons";
import { Logo } from "./Logo";
import { type HeaderContact, MobileMenu } from "./MobileMenu";
import { iconButton } from "./styles";

/** لینک فعال: خود مسیر یا زیرمسیرهایش (به‌جز صفحه‌ی اصلی) */
export function isActiveLink(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNav({ contact }: { contact: HeaderContact }) {
  const pathname = usePathname();
  const { count: cartCount, openDrawer } = useCart();

  return (
    <header className="bg-surface-deep border-brand/40 relative border-b">
      {/* دسکتاپ */}
      <div className="mx-auto hidden w-full max-w-[1400px] items-center justify-between gap-3 px-5 py-4 md:flex lg:gap-8 lg:px-11">
        {/* لوگوی رسمی (آبی/نارنجی) روی زمینه‌ی تیره روی کاشی روشن؛ با نسخه‌ی سفید جایگزین می‌شود */}
        <Logo priority size={30} className="rounded-xl bg-white px-3 py-1.5" />

        <nav
          aria-label="منوی اصلی"
          className="flex items-center gap-4 text-[15px] whitespace-nowrap lg:gap-8"
        >
          {NAV_LINKS.map((link) => {
            const active = isActiveLink(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "pb-1.5 transition",
                  active
                    ? "border-brand-strong border-b-2 font-bold text-ink"
                    : "text-muted hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <a
            href={phoneHref(contact.phone)}
            className="text-brand-strong hover:text-brand-strong-hover me-2 hidden items-center gap-2 xl:flex text-[15px] font-bold whitespace-nowrap transition"
          >
            <PhoneIcon size={18} />
            <span dir="ltr">{toPersianDigits(contact.phone)}</span>
          </a>
          <Link
            href="/products"
            aria-label="جستجوی محصولات"
            className={iconButton}
          >
            <SearchIcon size={19} />
          </Link>
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`سبد خرید، ${toPersianDigits(cartCount)} عدد`}
            className={iconButton}
          >
            <CartIcon size={19} />
            {cartCount > 0 ? <CartBadge count={cartCount} /> : null}
          </button>
          <Link href="/account" aria-label="حساب کاربری" className={iconButton}>
            <UserIcon size={19} />
          </Link>
          <Link
            href="/#quick-quote"
            aria-label="استعلام قیمت"
            className="bg-action text-on-brand hover:bg-action-hover clip-chamfer ms-2 flex items-center gap-2 px-4 py-2.5 lg:px-5 text-sm font-extrabold whitespace-nowrap transition"
          >
            <ChartIcon size={17} />
            <span className="hidden lg:inline">استعلام قیمت</span>
          </Link>
        </div>
      </div>

      {/* موبایل */}
      <div className="flex items-center justify-between gap-3 px-5 py-3 md:hidden">
        <MobileMenu contact={contact} />
        <Logo size={22} className="rounded-lg bg-white px-2.5 py-1" />
        <Link href="/cart" aria-label="سبد خرید" className={iconButton}>
          <CartIcon size={18} />
          {cartCount > 0 ? <CartBadge count={cartCount} /> : null}
        </Link>
      </div>
    </header>
  );
}

function CartBadge({ count }: { count: number }) {
  return (
    <span /* در RTL سمت end همان چپ فیزیکی است (مطابق طراحی) */
      className="bg-action text-on-brand absolute top-[-5px] end-[-5px] flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold"
    >
      {toPersianDigits(count)}
    </span>
  );
}
