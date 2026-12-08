import type { Metadata } from "next";

import { BlogPostForm } from "@/components/admin/blog/BlogPostForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { SITE } from "@/lib/site-content";
import { requireAdmin } from "@/server/auth/current-user";
import { listAdminBlogCategories } from "@/server/services/blog-admin.service";
import { getTitleSettings } from "@/server/services/seo-settings.service";

export const metadata: Metadata = { title: "مقاله‌ی جدید" };

export default async function NewPostPage() {
  await requireAdmin();
  const [categories, titleSettings] = await Promise.all([
    listAdminBlogCategories(),
    getTitleSettings(),
  ]);
  return (
    <>
      <PageHeader
        title="مقاله‌ی جدید"
        crumbs={[{ label: "وبلاگ", href: "/admin/blog" }, { label: "جدید" }]}
      />
      <BlogPostForm
        post={null}
        categories={categories.map(({ id, name }) => ({ id, name }))}
        titleSettings={titleSettings}
        siteUrl={SITE.url}
      />
    </>
  );
}
