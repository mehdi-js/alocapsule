import type { Metadata } from "next";

import { BlogCategoryForm } from "@/components/admin/blog/BlogCategoryForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "دسته‌ی جدید وبلاگ" };

export default async function NewBlogCategoryPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader
        title="دسته‌ی جدید"
        crumbs={[
          { label: "وبلاگ", href: "/admin/blog" },
          { label: "دسته‌ها", href: "/admin/blog/categories" },
          { label: "جدید" },
        ]}
      />
      <BlogCategoryForm category={null} />
    </>
  );
}
