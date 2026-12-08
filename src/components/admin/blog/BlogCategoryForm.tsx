"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";

import { CharCount } from "@/components/admin/seo/CharCount";
import { SlugField } from "@/components/admin/seo/SlugField";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field } from "@/components/ui/Field";
import { Input, Textarea } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { SEO_LIMITS } from "@/lib/seo/analyze";
import {
  deleteBlogCategoryAction,
  saveBlogCategoryAction,
} from "@/server/actions/blog";
import type { BlogCategoryAdminDto } from "@/server/services/blog-admin.service";

const section = "space-y-4 rounded-xl border border-neutral-200 bg-white p-5";

interface State {
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  metaDescription: string;
  sortOrder: string;
  isActive: boolean;
  noindex: boolean;
}

function initial(category: BlogCategoryAdminDto | null): State {
  return {
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    seoTitle: category?.seoTitle ?? "",
    metaDescription: category?.metaDescription ?? "",
    sortOrder: String(category?.sortOrder ?? 0),
    isActive: category?.isActive ?? true,
    noindex: category?.noindex ?? false,
  };
}

/** فرم دسته‌ی وبلاگ (صفحه‌ی `/blog/category/[slug]`) */
export function BlogCategoryForm({
  category,
}: {
  category: BlogCategoryAdminDto | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [state, setState] = useState(() => initial(category));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const error = (field: string) => errors[field];

  function patch(update: Partial<State>) {
    setState((current) => ({ ...current, ...update }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    startTransition(async () => {
      const result = await saveBlogCategoryAction(category?.id ?? null, {
        ...state,
        sortOrder: Number(state.sortOrder),
      });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.message);
        return;
      }
      toast.success(category ? "دسته ذخیره شد." : "دسته ساخته شد.");
      router.push("/admin/blog/categories");
    });
  }

  function handleDelete() {
    if (!category) return;
    startTransition(async () => {
      const result = await deleteBlogCategoryAction(category.id);
      setConfirming(false);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("دسته حذف شد؛ مقاله‌هایش بدون دسته ماندند.");
      router.push("/admin/blog/categories");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section className={section}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="نام دسته"
            htmlFor="bc-name"
            error={error("name")}
            required
          >
            <Input
              id="bc-name"
              value={state.name}
              invalid={!!error("name")}
              onChange={(event) => patch({ name: event.target.value })}
            />
          </Field>
          <SlugField
            value={state.slug}
            originalSlug={category?.slug ?? null}
            pathPrefix="/blog/category/"
            example="safety"
            error={error("slug")}
            onChange={(slug) => patch({ slug })}
          />
        </div>
        <Field
          label="توضیح دسته"
          htmlFor="bc-description"
          error={error("description")}
          hint="بالای فهرست مقاله‌های این دسته نمایش داده می‌شود."
        >
          <Textarea
            id="bc-description"
            rows={3}
            value={state.description}
            invalid={!!error("description")}
            onChange={(event) => patch({ description: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="ترتیب نمایش"
            htmlFor="bc-sort"
            error={error("sortOrder")}
          >
            <Input
              id="bc-sort"
              dir="ltr"
              inputMode="numeric"
              value={state.sortOrder}
              invalid={!!error("sortOrder")}
              onChange={(event) => patch({ sortOrder: event.target.value })}
            />
          </Field>
          <label className="flex items-center gap-3 self-end pb-2 text-sm font-medium">
            فعال (نمایش در سایت)
            <Switch
              checked={state.isActive}
              label="فعال بودن دسته"
              onChange={(isActive) => patch({ isActive })}
            />
          </label>
        </div>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">سئو</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="عنوان سئو"
            htmlFor="bc-seoTitle"
            error={error("seoTitle")}
            hint="بدون نام برند؛ خالی ⇒ نام دسته"
          >
            <Input
              id="bc-seoTitle"
              value={state.seoTitle}
              invalid={!!error("seoTitle")}
              onChange={(event) => patch({ seoTitle: event.target.value })}
            />
          </Field>
          <div className="space-y-1">
            <Field
              label="توضیحات متا"
              htmlFor="bc-meta"
              error={error("metaDescription")}
            >
              <Textarea
                id="bc-meta"
                rows={3}
                value={state.metaDescription}
                invalid={!!error("metaDescription")}
                onChange={(event) =>
                  patch({ metaDescription: event.target.value })
                }
              />
            </Field>
            <CharCount
              value={state.metaDescription}
              min={SEO_LIMITS.metaMin}
              max={SEO_LIMITS.metaMax}
            />
          </div>
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">
          عدم نمایش در گوگل (noindex)
          <Switch
            checked={state.noindex}
            label="عدم نمایش در گوگل"
            onChange={(noindex) => patch({ noindex })}
          />
        </label>
      </section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap justify-between gap-3 border-t border-neutral-200 bg-neutral-100/95 px-4 py-4 backdrop-blur md:-mx-8 md:px-8">
        <div>
          {category ? (
            <Button
              variant="ghost"
              className="text-red-600"
              onClick={() => setConfirming(true)}
            >
              حذف دسته
            </Button>
          ) : null}
        </div>
        <div className="flex gap-3">
          <Link
            href="/admin/blog/categories"
            className={buttonClasses("secondary")}
          >
            انصراف
          </Link>
          <Button type="submit" loading={isPending}>
            {category ? "ذخیره‌ی تغییرات" : "ساخت دسته"}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        destructive
        loading={isPending}
        title="حذف دسته‌ی وبلاگ"
        confirmLabel="حذف"
        description={
          <>
            دسته‌ی «{state.name}» حذف شود؟ مقاله‌هایش حذف نمی‌شوند و بدون دسته
            می‌مانند؛ آدرس دسته به فهرست وبلاگ ریدایرکت می‌شود.
          </>
        }
        onConfirm={handleDelete}
        onCancel={() => setConfirming(false)}
      />
    </form>
  );
}
