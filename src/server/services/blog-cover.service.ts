import { randomUUID } from "node:crypto";

import { INVALID_IMAGE_MESSAGE, MAX_IMAGE_BYTES } from "@/lib/image/config";
import { BLOG_INLINE_MAX_WIDTH } from "@/lib/image/config";
import { processBannerImage, processBlogCover } from "@/lib/image/process";
import { detectImageType } from "@/lib/image/sniff";
import { blogImageKey, ogImageKey } from "@/lib/image/urls";
import { logger } from "@/lib/logger";
import { getStorage, type StorageDriver } from "@/lib/storage";
import { toPersianDigits } from "@/lib/utils";
import { UserFacingError } from "@/server/errors";
import { isCoverUsedByOthers } from "@/server/repositories/blog.repository";

/**
 * تصاویر وبلاگ: «شاخص» (۱۶:۹ + برش OG) و «داخل متن» (فقط کوچک‌سازی). آپلود فقط
 * آدرس برمی‌گرداند؛ ثبت روی مقاله با «ذخیره»ی فرم است. فایل شاخصِ جایگزین‌شده
 * یا حذف‌شده، اگر مقاله‌ی دیگری از آن استفاده نکند، پاک می‌شود.
 */

function assertUploadable(file: Buffer): void {
  if (file.length === 0 || file.length > MAX_IMAGE_BYTES) {
    throw new UserFacingError(
      file.length === 0
        ? "فایل خالی است."
        : `حجم فایل بیشتر از ${toPersianDigits(MAX_IMAGE_BYTES / 1024 / 1024)} مگابایت است.`,
    );
  }
  if (detectImageType(file) === null) {
    throw new UserFacingError(INVALID_IMAGE_MESSAGE);
  }
}

export type BlogImageKind = "cover" | "inline";

export async function uploadBlogImage(
  file: Buffer,
  kind: BlogImageKind,
  storage: StorageDriver = getStorage(),
): Promise<string> {
  assertUploadable(file);
  const key = blogImageKey(randomUUID());
  try {
    if (kind === "cover") {
      const { main, og } = await processBlogCover(file);
      await storage.put({ key, body: main, contentType: "image/webp" });
      await storage.put({
        key: ogImageKey(key),
        body: og,
        contentType: "image/jpeg",
      });
    } else {
      const body = await processBannerImage(file, BLOG_INLINE_MAX_WIDTH);
      await storage.put({ key, body, contentType: "image/webp" });
    }
  } catch (error) {
    if (error instanceof UserFacingError) throw error;
    // فایل خراب (sharp) و خطای ذخیره‌سازی را از هم جدا نمی‌کنیم؛ لاگ برای دومی
    logger.error("blog_image_failed", error, { key });
    throw new UserFacingError(INVALID_IMAGE_MESSAGE);
  }
  return storage.publicUrl(key);
}

/** فقط تصویری که خود سایت در پوشه‌ی `blog/` ساخته پذیرفته می‌شود */
export function assertOwnBlogImage(
  url: string | null,
  storage: StorageDriver = getStorage(),
): void {
  if (url && !storage.keyFromUrl(url)?.startsWith("blog/")) {
    throw new UserFacingError(
      "تصویر شاخص نامعتبر است؛ دوباره آن را آپلود کنید.",
    );
  }
}

/** حذف بی‌خطای فایل‌های شاخصی که دیگر هیچ مقاله‌ای به آن‌ها اشاره نمی‌کند */
export async function deleteUnusedCover(
  url: string | null | undefined,
  exceptPostId: string,
  storage: StorageDriver = getStorage(),
): Promise<void> {
  if (!url) return;
  const key = storage.keyFromUrl(url);
  if (!key?.startsWith("blog/")) return;
  if (await isCoverUsedByOthers(url, exceptPostId)) return;
  for (const target of [key, ogImageKey(key)]) {
    await storage.delete(target).catch((error: unknown) => {
      logger.error("blog_image_delete_failed", error, { key: target });
    });
  }
}
