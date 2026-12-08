import { jalaliToDate } from "@/lib/date";
import { richTextToPlain } from "@/lib/rich-text";
import { countWords } from "@/lib/seo/text";
import { toLatinDigits } from "@/lib/utils";

/**
 * قواعد خالص وبلاگ: نامک‌های رزرو، زمان مطالعه، زمان‌بندی انتشار (تاریخ شمسی
 * به وقت تهران) و مسیرها. بدون وابستگی به دیتابیس تا تست‌پذیر بماند.
 */

export const BLOG_PAGE_SIZE = 12;

/** نامک مقاله با مسیرهای ثابت زیر `/blog` تداخل نکند */
export const RESERVED_BLOG_SLUGS = new Set(["category", "feed", "page", "rss"]);

export const blogPostPath = (slug: string) => `/blog/${slug}`;
export const blogCategoryPath = (slug: string) => `/blog/category/${slug}`;

/** ~۱۸۰ کلمه در دقیقه برای متن فارسی؛ حداقل ۱ دقیقه */
export function readingMinutes(content: string | null | undefined): number {
  const words = countWords(richTextToPlain(content));
  return Math.max(1, Math.ceil(words / 180));
}

/** منتشرشده و زمانش رسیده (زمان‌بندی‌شده‌ها هنوز دیده نمی‌شوند) */
export function isPostLive(
  post: { isPublished: boolean; publishedAt: Date | null },
  now: Date = new Date(),
): boolean {
  return (
    post.isPublished &&
    post.publishedAt !== null &&
    post.publishedAt.getTime() <= now.getTime()
  );
}

/**
 * تاریخ شمسی `۱۴۰۵/۰۹/۱۸` و ساعت `۰۹:۳۰` (وقت تهران) ⇒ `Date`.
 * تاریخ خالی ⇒ `null` (یعنی «همین الان»)؛ ساعت خالی ⇒ ۰۸:۰۰. نامعتبر ⇒ RangeError.
 */
export function parsePublishInput(
  date: string | null | undefined,
  time: string | null | undefined,
): Date | null {
  const dateText = toLatinDigits(date ?? "").trim();
  if (!dateText) return null;
  const dateMatch = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(dateText);
  if (!dateMatch) throw new RangeError("تاریخ انتشار نامعتبر است");
  const timeText = toLatinDigits(time ?? "").trim();
  const timeMatch = timeText ? /^(\d{1,2}):(\d{2})$/.exec(timeText) : null;
  if (timeText && !timeMatch) throw new RangeError("ساعت انتشار نامعتبر است");
  return jalaliToDate(
    Number(dateMatch[1]),
    Number(dateMatch[2]),
    Number(dateMatch[3]),
    timeMatch ? Number(timeMatch[1]) : 8,
    timeMatch ? Number(timeMatch[2]) : 0,
  );
}
