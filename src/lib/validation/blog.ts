import { z } from "zod";

import { parsePublishInput, RESERVED_BLOG_SLUGS } from "@/lib/blog";

import { latinSlugSchema, seoFieldsSchema } from "./seo";

/** فرم مقاله و دسته‌ی وبلاگ (سئو: همان فیلدهای مشترک محصول/دسته) */

function optionalText(label: string, max: number) {
  return z
    .string()
    .trim()
    .max(max, `${label} حداکثر ${max} کاراکتر باشد`)
    .nullish()
    .transform((value) => value || null);
}

const blogSlugSchema = latinSlugSchema.refine(
  (slug) => !RESERVED_BLOG_SLUGS.has(slug),
  { message: "این نامک برای بخش دیگری از وبلاگ رزرو است" },
);

/** تصویر فقط از پوشه‌ی `blog/` خود سایت (بررسی نهایی در سرویس) */
const blogImageUrl = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((value) => value || null);

export const blogPostInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "عنوان مقاله حداقل ۳ کاراکتر باشد")
      .max(120, "عنوان مقاله حداکثر ۱۲۰ کاراکتر باشد"),
    slug: blogSlugSchema,
    excerpt: optionalText("چکیده", 300),
    content: z
      .string()
      .trim()
      .max(100_000, "متن مقاله حداکثر ۱۰۰۰۰۰ کاراکتر باشد"),
    coverUrl: blogImageUrl,
    coverAlt: optionalText("توضیح تصویر", 150),
    categoryId: z
      .string()
      .nullish()
      .transform((value) => value || null),
    authorName: optionalText("نام نویسنده", 80),
    isPublished: z.boolean().default(false),
    /** تاریخ شمسی انتشار (خالی ⇒ همین الان)؛ تاریخ آینده ⇒ زمان‌بندی */
    publishDate: z.string().trim().max(20).nullish(),
    publishTime: z.string().trim().max(10).nullish(),
    ...seoFieldsSchema,
  })
  .superRefine((input, ctx) => {
    try {
      parsePublishInput(input.publishDate, input.publishTime);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        path: [input.publishDate ? "publishDate" : "publishTime"],
        message:
          error instanceof RangeError
            ? `${error.message}؛ مثل ۱۴۰۵/۰۹/۱۸ و ۰۹:۳۰`
            : "تاریخ انتشار نامعتبر است",
      });
    }
  });

export type BlogPostInput = z.output<typeof blogPostInputSchema>;
export type BlogPostFormInput = z.input<typeof blogPostInputSchema>;

export const blogCategoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "نام دسته حداقل ۲ کاراکتر باشد")
    .max(80, "نام دسته حداکثر ۸۰ کاراکتر باشد"),
  slug: blogSlugSchema,
  description: optionalText("توضیح دسته", 600),
  seoTitle: optionalText("عنوان سئو", 70),
  metaDescription: optionalText("توضیحات متا", 160),
  sortOrder: z
    .number({ error: "ترتیب نمایش باید عدد صحیح باشد" })
    .int("ترتیب نمایش باید عدد صحیح باشد")
    .min(0)
    .max(9999)
    .default(0),
  isActive: z.boolean().default(true),
  noindex: z.boolean().default(false),
});

export type BlogCategoryInput = z.output<typeof blogCategoryInputSchema>;
export type BlogCategoryFormInput = z.input<typeof blogCategoryInputSchema>;
