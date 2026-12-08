import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BlogPostForm } from "@/components/admin/blog/BlogPostForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { SITE } from "@/lib/site-content";
import { requireAdmin } from "@/server/auth/current-user";
import {
  getAdminPost,
  listAdminBlogCategories,
} from "@/server/services/blog-admin.service";
import { getTitleSettings } from "@/server/services/seo-settings.service";

export const metadata: Metadata = { title: "ویرایش مقاله" };

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const [post, categories, titleSettings] = await Promise.all([
    getAdminPost((await params).id),
    listAdminBlogCategories(),
    getTitleSettings(),
  ]);
  if (!post) notFound();
  return (
    <>
      <PageHeader
        title={post.title}
        crumbs={[{ label: "وبلاگ", href: "/admin/blog" }, { label: "ویرایش" }]}
      />
      <BlogPostForm
        key={post.id}
        post={post}
        categories={categories.map(({ id, name }) => ({ id, name }))}
        titleSettings={titleSettings}
        siteUrl={SITE.url}
      />
    </>
  );
}
