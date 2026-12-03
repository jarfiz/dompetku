import "server-only";
import { asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { type Category, categories } from "@/db/schema";

export const getUserCategories = cache(
  async (userId: string): Promise<Category[]> => {
    return db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(asc(categories.type), asc(categories.name));
  }
);
