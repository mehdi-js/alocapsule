"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { CharCount } from "@/components/admin/seo/CharCount";
import { RichTextField } from "@/components/admin/seo/RichTextField";
import { SeoSection } from "@/components/admin/seo/SeoSection";
import { SlugField } from "@/components/admin/seo/SlugField";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field } from "@/components/ui/Field";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { readingMinutes } from "@/lib/blog";
import { IMAGE_MIME_TYPES } from "@/lib/image/config";
import { richTextToPlain } from "@/lib/rich-text";
import { countWords } from "@/lib/seo/text";
import type { TitleSettings } from "@/lib/seo/title";
import { toPersianDigits } from "@/lib/utils";
import { deletePostAction, savePostAction } from "@/server/actions/blog";
import type { BlogPostAdminDto } from "@/server/services/blog-admin.service";

import {
  blogImages,
  blogPostFormFrom,
  type BlogPostFormState,
  toBlogPostInput,
} from "./blog-form-state";
import { BlogCoverField, uploadBlogImage } from "./BlogCoverField";

const section = "space-y-4 rounded-xl border border-neutral-200 bg-white p-5";

/** فرم کامل مقاله: اطلاعات، تصویر شاخص، متن، انتشار/زمان‌بندی و سئو */
export function BlogPostForm({
  post,
  categories,
  titleSettings,
  siteUrl,
}: {
  /** `null` ⇒ مقاله‌ی جدید */
  post: BlogPostAdminDto | null;
  categories: { id: string; name: string }[];
  titleSettings: TitleSettings;
  siteUrl: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [state, setState] = useState(() => blogPostFormFrom(post));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = (field: string) => errors[field];

  function patch(update: Partial<BlogPostFormState>) {
    setState((current) => ({ ...current, ...update }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    startTransition(async () => {
      const result = await savePostAction(
        post?.id ?? null,
        toBlogPostInput(state),
      );
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.message);
        return;
      }
      toast.success(post ? "مقاله ذخیره شد." : "مقاله ساخته شد.");
      router.push("/admin/blog");
    });
  }

  function handleDelete() {
    if (!post) return;
    startTransition(async () => {
      const result = await deletePostAction(post.id);
      setConfirming(false);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("مقاله حذف شد و آدرسش به فهرست وبلاگ ریدایرکت می‌شود.");
      router.push("/admin/blog");
    });
  }

  /** تصویر داخل متن: آپلود و افزودن `![توضیح](آدرس)` به انتهای متن */
  async function insertInlineImage(file: File | undefined) {
    if (!file) return;
    const alt = window
      .prompt("توضیح کوتاه تصویر (alt) را بنویسید؛ برای سئو مهم است:")
      ?.trim();
    if (alt === undefined) return;
    setUploadingInline(true);
    try {
      const url = await uploadBlogImage(file, "inline");
      setState((current) => ({
        ...current,
        content: `${current.content.trimEnd()}\n\n![${alt.replace(/[\]\n]/g, " ")}](${url})\n`,
      }));
      toast.success(
        "تصویر به انتهای متن اضافه شد؛ در صورت نیاز جابه‌جایش کنید.",
      );
    } catch (uploadError) {
      toast.error((uploadError as Error).message);
    } finally {
      setUploadingInline(false);
    }
  }

  const words = countWords(richTextToPlain(state.content));

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section className={section}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="عنوان مقاله (H1)"
            htmlFor="post-title"
            error={error("title")}
            required
          >
            <Input
              id="post-title"
              value={state.title}
              invalid={!!error("title")}
              onChange={(event) => patch({ title: event.target.value })}
            />
          </Field>
          <SlugField
            value={state.slug}
            originalSlug={post?.slug ?? null}
            pathPrefix="/blog/"
            example="difference-persi-butane"
            error={error("slug")}
            onChange={(slug) => patch({ slug })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="دسته"
            htmlFor="post-category"
            error={error("categoryId")}
            hint="مقاله‌های هم‌دسته در بخش «مقاله‌های مرتبط» کنار هم می‌آیند."
          >
            <Select
              id="post-category"
              value={state.categoryId}
              onChange={(event) => patch({ categoryId: event.target.value })}
            >
              <option value="">بدون دسته</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="نام نویسنده"
            htmlFor="post-author"
            error={error("authorName")}
            hint="اختیاری؛ در صفحه‌ی مقاله و اسکیمای Article می‌آید."
          >
            <Input
              id="post-author"
              value={state.authorName}
              invalid={!!error("authorName")}
              onChange={(event) => patch({ authorName: event.target.value })}
            />
          </Field>
        </div>
        <div className="space-y-1">
          <Field
            label="چکیده"
            htmlFor="post-excerpt"
            error={error("excerpt")}
            hint="دو سه جمله؛ در کارت مقاله در فهرست وبلاگ نمایش داده می‌شود. خالی ⇒ از ابتدای متن ساخته می‌شود."
          >
            <Textarea
              id="post-excerpt"
              rows={3}
              value={state.excerpt}
              invalid={!!error("excerpt")}
              onChange={(event) => patch({ excerpt: event.target.value })}
            />
          </Field>
          <CharCount value={state.excerpt} min={0} max={300} />
        </div>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">تصویر شاخص</h2>
        <BlogCoverField
          url={state.coverUrl}
          alt={state.coverAlt}
          altError={error("coverAlt")}
          onUrlChange={(coverUrl) => patch({ coverUrl })}
          onAltChange={(coverAlt) => patch({ coverAlt })}
        />
        {error("coverUrl") ? (
          <p role="alert" className="text-xs text-red-600">
            {error("coverUrl")}
          </p>
        ) : null}
      </section>

      <section className={section}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">متن مقاله</h2>
          <span className="text-xs text-neutral-500">
            {toPersianDigits(words)} کلمه · حدود{" "}
            {toPersianDigits(readingMinutes(state.content))} دقیقه مطالعه
          </span>
        </div>
        <RichTextField
          id="post-content"
          label="متن"
          rows={26}
          value={state.content}
          error={error("content")}
          hint="با ## سرتیتر بسازید (فهرست مطالب خودکار از آن‌ها ساخته می‌شود). به صفحه‌های فروش لینک بدهید: [شارژ کپسول گاز](/category/gas-capsule-refill). نقل‌قول: خطی که با > شروع شود."
          onChange={(content) => patch({ content })}
        />
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium underline underline-offset-4">
          {uploadingInline ? "در حال آپلود…" : "درج تصویر در متن"}
          <input
            type="file"
            accept={IMAGE_MIME_TYPES.join(",")}
            className="sr-only"
            disabled={uploadingInline}
            onChange={(event) => {
              void insertInlineImage(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">انتشار</h2>
        <label className="flex items-center gap-3 text-sm font-medium">
          منتشر شود
          <Switch
            checked={state.isPublished}
            label="انتشار مقاله"
            onChange={(isPublished) => patch({ isPublished })}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="تاریخ انتشار (شمسی)"
            htmlFor="post-publish-date"
            error={error("publishDate")}
            hint="خالی ⇒ همین الان. تاریخ آینده ⇒ مقاله زمان‌بندی می‌شود و تا آن زمان دیده نمی‌شود. مثل ۱۴۰۵/۰۹/۱۸"
          >
            <Input
              id="post-publish-date"
              dir="ltr"
              inputMode="numeric"
              placeholder="1405/09/18"
              value={state.publishDate}
              invalid={!!error("publishDate")}
              onChange={(event) => patch({ publishDate: event.target.value })}
            />
          </Field>
          <Field
            label="ساعت انتشار"
            htmlFor="post-publish-time"
            error={error("publishTime")}
            hint="به وقت تهران؛ خالی ⇒ ۰۸:۰۰"
          >
            <Input
              id="post-publish-time"
              dir="ltr"
              inputMode="numeric"
              placeholder="09:30"
              value={state.publishTime}
              invalid={!!error("publishTime")}
              onChange={(event) => patch({ publishTime: event.target.value })}
            />
          </Field>
        </div>
      </section>

      <SeoSection
        state={state.seo}
        onChange={(update) =>
          setState((current) => ({
            ...current,
            seo: { ...current.seo, ...update },
          }))
        }
        error={error}
        context={{
          kind: "post",
          id: post?.id ?? null,
          name: state.title,
          path: `/blog/${state.slug.trim()}`,
          text: `${state.excerpt}\n\n${state.content}`,
          images: blogImages(state),
          titleSettings,
          siteUrl,
        }}
      />

      <div className="sticky bottom-0 -mx-4 flex flex-wrap justify-between gap-3 border-t border-neutral-200 bg-neutral-100/95 px-4 py-4 backdrop-blur md:-mx-8 md:px-8">
        <div className="flex gap-2">
          {post ? (
            <Button
              variant="ghost"
              className="text-red-600"
              onClick={() => setConfirming(true)}
            >
              حذف مقاله
            </Button>
          ) : null}
          {post && post.isPublished ? (
            <Link
              href={`/blog/${post.slug}`}
              target="_blank"
              className={buttonClasses("ghost")}
            >
              مشاهده در سایت
            </Link>
          ) : null}
        </div>
        <div className="flex gap-3">
          <Link href="/admin/blog" className={buttonClasses("secondary")}>
            انصراف
          </Link>
          <Button type="submit" loading={isPending}>
            {post ? "ذخیره‌ی تغییرات" : "ساخت مقاله"}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        destructive
        loading={isPending}
        title="حذف مقاله"
        confirmLabel="حذف"
        description={
          <>
            مقاله‌ی «{state.title}» حذف شود؟ آدرسش به فهرست وبلاگ ریدایرکت
            می‌شود.
          </>
        }
        onConfirm={handleDelete}
        onCancel={() => setConfirming(false)}
      />
    </form>
  );
}
