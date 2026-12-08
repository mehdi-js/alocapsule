import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogCategoryForm } from "@/components/admin/blog/BlogCategoryForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireAdmin } from "@/server/auth/current-user";
import { listAdminBlogCategories } from "@/server/services/blog-admin.service";

export const metadata: Metadata = { title: "ویرایش دسته‌ی وبلاگ" };

export default async function EditBlogCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const category = (await listAdminBlogCategories()).find(
    (item) => item.id === id,
  );
  if (!category) notFound();
  return (
    <>
      <PageHeader
        title={category.name}
        crumbs={[
          { label: "وبلاگ", href: "/admin/blog" },
          { label: "دسته‌ها", href: "/admin/blog/categories" },
          { label: "ویرایش" },
        ]}
      />
      <BlogCategoryForm key={category.id} category={category} />
    </>
  );
}
