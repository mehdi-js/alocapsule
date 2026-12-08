"use client";

import { useState } from "react";

import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import {
  BLOG_COVER_HEIGHT,
  BLOG_COVER_WIDTH,
  IMAGE_MIME_TYPES,
} from "@/lib/image/config";
import { cn, toPersianDigits } from "@/lib/utils";

/** آپلود تصویر وبلاگ؛ فقط آدرس برمی‌گردد و ثبت با «ذخیره»ی فرم است */
export async function uploadBlogImage(
  file: File,
  kind: "cover" | "inline",
): Promise<string> {
  const body = new FormData();
  body.set("file", file);
  body.set("kind", kind);
  const response = await fetch("/api/upload/blog-image", {
    method: "POST",
    body,
  });
  const result = (await response.json().catch(() => null)) as {
    ok: boolean;
    url?: string;
    message?: string;
  } | null;
  if (!result?.ok || !result.url) {
    throw new Error(result?.message ?? "آپلود تصویر ناموفق بود.");
  }
  return result.url;
}

/** تصویر شاخص ۱۶:۹ + توضیح (alt) */
export function BlogCoverField({
  url,
  alt,
  altError,
  onUrlChange,
  onAltChange,
}: {
  url: string | null;
  alt: string;
  altError?: string;
  onUrlChange: (url: string | null) => void;
  onAltChange: (alt: string) => void;
}) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  async function pick(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      onUrlChange(await uploadBlogImage(file, "cover"));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,320px)_1fr]">
      <div className="space-y-2">
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-lg border border-dashed border-neutral-300 bg-neutral-50"
          style={{ aspectRatio: `${BLOG_COVER_WIDTH} / ${BLOG_COVER_HEIGHT}` }}
        >
          {url ? (
            // پیش‌نمایش همان فایل WebP ذخیره‌شده
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-xs text-neutral-400">
              بدون تصویر شاخص
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label
            className={cn(
              "cursor-pointer font-medium underline underline-offset-4",
              uploading && "pointer-events-none opacity-60",
            )}
          >
            {uploading ? "در حال آپلود…" : url ? "تغییر تصویر" : "انتخاب تصویر"}
            <input
              type="file"
              accept={IMAGE_MIME_TYPES.join(",")}
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                void pick(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {url ? (
            <button
              type="button"
              onClick={() => onUrlChange(null)}
              className="text-red-600 hover:underline"
            >
              حذف
            </button>
          ) : null}
        </div>
        <p className="text-xs text-neutral-500">
          پیشنهادی: عرض {toPersianDigits(BLOG_COVER_WIDTH)} × ارتفاع{" "}
          {toPersianDigits(BLOG_COVER_HEIGHT)} پیکسل (۱۶:۹)؛ تصویر خودکار برش
          می‌خورد و برای اشتراک‌گذاری هم نسخه‌ی جدا ساخته می‌شود.
        </p>
      </div>
      <Field
        label="توضیح تصویر شاخص (alt)"
        htmlFor="blog-cover-alt"
        error={altError}
        hint="تصویر را برای کسی که آن را نمی‌بیند و برای گوگل توصیف کنید؛ اگر تصویر دارید خالی نگذارید."
      >
        <Input
          id="blog-cover-alt"
          value={alt}
          invalid={!!altError}
          onChange={(event) => onAltChange(event.target.value)}
        />
      </Field>
    </div>
  );
}
