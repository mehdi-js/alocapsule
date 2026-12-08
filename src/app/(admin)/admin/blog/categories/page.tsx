import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/admin/PageHeader";
import { buttonClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { toPersianDigits } from "@/lib/utils";
import { requireAdmin } from "@/server/auth/current-user";
import { listAdminBlogCategories } from "@/server/services/blog-admin.service";

export const metadata: Metadata = { title: "دسته‌های وبلاگ" };

export default async function BlogCategoriesPage() {
  await requireAdmin();
  const categories = await listAdminBlogCategories();
  return (
    <>
      <PageHeader
        title="دسته‌های وبلاگ"
        crumbs={[{ label: "وبلاگ", href: "/admin/blog" }, { label: "دسته‌ها" }]}
        actions={
          <Link
            href="/admin/blog/categories/new"
            className={buttonClasses("primary")}
          >
            دسته‌ی جدید
          </Link>
        }
      />
      {categories.length === 0 ? (
        <EmptyState
          title="هنوز دسته‌ای ساخته نشده است"
          description="دسته‌ها مقاله‌ها را در خوشه‌های موضوعی (مثل «ایمنی» یا «راهنمای خرید») کنار هم می‌گذارند و صفحه‌ی ایندکس‌شونده‌ی خودشان را دارند."
        />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>نام</TH>
              <TH>مقاله‌ها</TH>
              <TH>وضعیت</TH>
              <TH>ترتیب</TH>
              <TH>
                <span className="sr-only">عملیات</span>
              </TH>
            </tr>
          </THead>
          <TBody>
            {categories.map((category) => (
              <TR key={category.id}>
                <TD>
                  <span className="font-medium">{category.name}</span>
                  <div
                    dir="ltr"
                    className="text-start text-xs text-neutral-400"
                  >
                    /blog/category/{category.slug}
                  </div>
                </TD>
                <TD>
                  {toPersianDigits(category.liveCount)} منتشرشده از{" "}
                  {toPersianDigits(category.postCount)}
                </TD>
                <TD>
                  {category.isActive ? (
                    <span className="text-emerald-700">فعال</span>
                  ) : (
                    <span className="text-neutral-500">غیرفعال</span>
                  )}
                  {category.noindex ? (
                    <span className="ms-2 text-xs text-amber-700">noindex</span>
                  ) : null}
                </TD>
                <TD>{toPersianDigits(category.sortOrder)}</TD>
                <TD>
                  <Link
                    href={`/admin/blog/categories/${category.id}`}
                    className="font-medium underline underline-offset-4"
                  >
                    ویرایش
                  </Link>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </>
  );
}
