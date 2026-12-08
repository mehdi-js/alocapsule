"use server";

import { z } from "zod";

import {
  type BlogCategoryFormInput,
  blogCategoryInputSchema,
  type BlogPostFormInput,
  blogPostInputSchema,
} from "@/lib/validation/blog";
import { requireAdmin } from "@/server/auth/current-user";
import {
  createBlogCategory,
  createPost,
  deleteBlogCategory,
  deletePost,
  updateBlogCategory,
  updatePost,
} from "@/server/services/blog-admin.service";

import {
  type ActionResult,
  INVALID_INPUT_MESSAGE,
  revalidateCatalog,
  runAction,
  validationFailure,
} from "./types";

/**
 * مقاله و دسته‌ی وبلاگ. ترتیب: نقش ادمین ← Zod ← service ← revalidate.
 */

const idSchema = z.string().min(1);

export async function savePostAction(
  id: string | null,
  input: BlogPostFormInput,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = blogPostInputSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return runAction(async () => {
    const result = id
      ? await updatePost(id, parsed.data)
      : await createPost(parsed.data);
    revalidateCatalog();
    return result;
  });
}

export async function deletePostAction(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) {
    return { ok: false, message: INVALID_INPUT_MESSAGE };
  }
  return runAction(async () => {
    await deletePost(id);
    revalidateCatalog();
    return {};
  });
}

export async function saveBlogCategoryAction(
  id: string | null,
  input: BlogCategoryFormInput,
): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = blogCategoryInputSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return runAction(async () => {
    const result = id
      ? await updateBlogCategory(id, parsed.data)
      : await createBlogCategory(parsed.data);
    revalidateCatalog();
    return result;
  });
}

export async function deleteBlogCategoryAction(
  id: string,
): Promise<ActionResult> {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) {
    return { ok: false, message: INVALID_INPUT_MESSAGE };
  }
  return runAction(async () => {
    await deleteBlogCategory(id);
    revalidateCatalog();
    return {};
  });
}
