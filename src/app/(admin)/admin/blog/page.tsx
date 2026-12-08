import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/admin/PageHeader";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { formatJalaliDateTime } from "@/lib/date";
import { toPersianDigits } from "@/lib/utils";
import { requireAdmin } from "@/server/auth/current-user";
import {
  listAdminBlogCategories,
  listAdminPosts,
  type PostStatus,
} from "@/server/services/blog-admin.service";

export const metadata: Metadata = { title: "وبلاگ" };

const STATUS_LABELS: Record<PostStatus, { label: string; className: string }> =
  {
    published: { label: "منتشر شده", className: "text-emerald-700" },
    scheduled: { label: "زمان‌بندی‌شده", className: "text-sky-700" },
    draft: { label: "پیش‌نویس", className: "text-neutral-500" },
  };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function BlogAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();
  const raw = await searchParams;
  const q = first(raw.q).trim();
  const categoryId = first(raw.category);
  const statusParam = first(raw.status);
  const status =
    statusParam === "published" ||
    statusParam === "draft" ||
    statusParam === "scheduled"
      ? statusParam
      : undefined;
  const page = Math.max(1, Number.parseInt(first(raw.page), 10) || 1);

  const [{ items, total, pageCount }, categories] = await Promise.all([
    listAdminPosts({ q, status, categoryId: categoryId || undefined }, page),
    listAdminBlogCategories(),
  ]);

  const buildHref = (target: number) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (categoryId) query.set("category", categoryId);
    if (status) query.set("status", status);
    if (target > 1) query.set("page", String(target));
    const search = query.toString();
    return search ? `/admin/blog?${search}` : "/admin/blog";
  };

  return (
    <>
      <PageHeader
        title="وبلاگ"
        crumbs={[{ label: "وبلاگ" }]}
        actions={
          <div className="flex gap-2">
            <Link
              href="/admin/blog/categories"
              className={buttonClasses("secondary")}
            >
              دسته‌های وبلاگ
            </Link>
            <Link href="/admin/blog/new" className={buttonClasses("primary")}>
              مقاله‌ی جدید
            </Link>
          </div>
        }
      />
      <form
        method="get"
        className="mb-4 grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]"
      >
        <Input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="جستجوی عنوان یا نامک…"
          aria-label="جستجوی مقاله"
        />
        <Select name="category" defaultValue={categoryId} aria-label="دسته">
          <option value="">همه‌ی دسته‌ها</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status ?? ""} aria-label="وضعیت">
          <option value="">همه‌ی وضعیت‌ها</option>
          <option value="published">منتشر شده</option>
          <option value="scheduled">زمان‌بندی‌شده</option>
          <option value="draft">پیش‌نویس</option>
        </Select>
        <button type="submit" className={buttonClasses("secondary")}>
          اعمال
        </button>
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={
            q || status || categoryId
              ? "مقاله‌ای با این فیلتر پیدا نشد"
              : "هنوز مقاله‌ای نوشته نشده است"
          }
          description="مقاله‌های اطلاعاتی (مثل «فرق کپسول پرسی و بوتان» یا «نکات ایمنی کپسول گاز») ورودی تازه‌ی گوگل‌اند."
        />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>عنوان</TH>
              <TH>دسته</TH>
              <TH>وضعیت</TH>
              <TH>تاریخ انتشار</TH>
              <TH>
                <span className="sr-only">عملیات</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {items.map((post) => {
              const state = STATUS_LABELS[post.status];
              return (
                <TR key={post.id}>
                  <TD>
                    <span className="font-medium">{post.title}</span>
                    <div
                      dir="ltr"
                      className="text-start text-xs text-neutral-400"
                    >
                      /blog/{post.slug}
                    </div>
                  </TD>
                  <TD>{post.categoryName ?? "—"}</TD>
                  <TD>
                    <span className={state.className}>{state.label}</span>
                    {post.noindex ? (
                      <span className="ms-2 text-xs text-amber-700">
                        noindex
                      </span>
                    ) : null}
                  </TD>
                  <TD>
                    {post.publishedAt
                      ? formatJalaliDateTime(post.publishedAt)
                      : "—"}
                  </TD>
                  <TD>
                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="font-medium underline underline-offset-4"
                    >
                      ویرایش
                    </Link>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
      <p className="mt-3 text-xs text-neutral-500">
        {toPersianDigits(total)} مقاله
      </p>
      <div className="mt-4">
        <Pagination page={page} pageCount={pageCount} buildHref={buildHref} />
      </div>
    </>
  );
}
