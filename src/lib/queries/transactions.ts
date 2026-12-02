import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  categories,
  type TransactionType,
  transactions,
  wallets,
} from "@/db/schema";

export interface TransactionListItem {
  id: string;
  type: TransactionType;
  amount: string;
  walletId: string;
  walletName: string;
  walletType: "CASH" | "BANK" | "E_WALLET";
  toWalletId: string | null;
  toWalletName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  note: string | null;
  date: Date;
}

export interface PaginatedTransactions {
  items: TransactionListItem[];
  totalCount: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export async function getPaginatedTransactions(
  userId: string,
  options?: {
    page?: number;
    pageSize?: number;
    type?: TransactionType | "ALL";
  }
): Promise<PaginatedTransactions> {
  const pageSize = Math.max(1, Math.min(options?.pageSize ?? 10, 50));
  const requestedPage = Math.max(1, options?.page ?? 1);
  const typeFilter =
    options?.type && options.type !== "ALL" ? options.type : undefined;

  const whereClause = typeFilter
    ? and(eq(transactions.userId, userId), eq(transactions.type, typeFilter))
    : eq(transactions.userId, userId);

  const [{ total }] = await db
    .select({ total: count() })
    .from(transactions)
    .where(whereClause);

  const totalCount = Number(total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const offset = (safePage - 1) * pageSize;

  const toWallets = alias(wallets, "to_wallets");

  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      walletId: transactions.walletId,
      walletName: wallets.name,
      walletType: wallets.type,
      toWalletId: transactions.toWalletId,
      toWalletName: toWallets.name,
      categoryId: transactions.categoryId,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      note: transactions.note,
      date: transactions.date,
    })
    .from(transactions)
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .leftJoin(toWallets, eq(transactions.toWalletId, toWallets.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(whereClause)
    .orderBy(desc(transactions.date), desc(transactions.createdAt))
    .limit(pageSize)
    .offset(offset);

  return {
    items: rows,
    totalCount,
    totalPages,
    page: safePage,
    pageSize,
  };
}
