import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { type Wallet, wallets } from "@/db/schema";

export async function getUserWallets(userId: string): Promise<Wallet[]> {
  return db
    .select()
    .from(wallets)
    .where(eq(wallets.userId, userId))
    .orderBy(asc(wallets.createdAt), asc(wallets.name));
}
