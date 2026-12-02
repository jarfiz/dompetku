"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/actions/wallets";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireSession } from "@/lib/session";
import {
  type CategoryFormInput,
  categoryFormSchema,
} from "@/lib/validations/category";

function revalidateCategoryPaths() {
  revalidatePath("/");
  revalidatePath("/categories");
  revalidatePath("/transactions");
}

export async function createCategory(
  input: CategoryFormInput
): Promise<ActionResult<{ id: string }>> {
  const session = await requireSession();
  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid category data.",
    };
  }

  const [created] = await db
    .insert(categories)
    .values({
      userId: session.user.id,
      name: parsed.data.name,
      type: parsed.data.type,
      icon: parsed.data.icon,
      color: parsed.data.color,
    })
    .returning({ id: categories.id });

  revalidateCategoryPaths();
  return { success: true, data: created };
}

export async function updateCategory(
  id: string,
  input: CategoryFormInput
): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = categoryFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid category data.",
    };
  }

  const updated = await db
    .update(categories)
    .set({
      name: parsed.data.name,
      type: parsed.data.type,
      icon: parsed.data.icon,
      color: parsed.data.color,
      updatedAt: new Date(),
    })
    .where(and(eq(categories.id, id), eq(categories.userId, session.user.id)))
    .returning({ id: categories.id });

  if (updated.length === 0) {
    return { success: false, error: "Category not found." };
  }

  revalidateCategoryPaths();
  return { success: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const session = await requireSession();

  const deleted = await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.userId, session.user.id)))
    .returning({ id: categories.id });

  if (deleted.length === 0) {
    return { success: false, error: "Category not found." };
  }

  revalidateCategoryPaths();
  return { success: true };
}
