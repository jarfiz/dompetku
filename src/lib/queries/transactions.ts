import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  categories,
  type Currency,
  type TransactionType,
  transactions,
  wallets,
} from "@/db/schema";
import type {
  TransactionFilters,
  TransactionSortOption,
} from "@/lib/filters/transactions";
import { toNumber } from "@/lib/format";

export interface TransactionListItem {
  id: string;
  type: TransactionType;
  amount: string;
  currency: Currency;
  originalAmount: string | null;
  exchangeRate: string | null;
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

export interface FilteredTransactionSummary {
  totalIncome: number;
  totalExpense: number;
  totalTransfer: number;
  net: number;
}

export interface PaginatedTransactions {
  items: TransactionListItem[];
  totalCount: number;
  totalPages: number;
  page: number;
  pageSize: number;
  summary: FilteredTransactionSummary;
}

const toWallets = alias(wallets, "to_wallets");

function buildTransactionWhereClause(
  userId: string,
  filters?: Partial<TransactionFilters>
): SQL | undefined {
  const conditions: SQL[] = [eq(transactions.userId, userId)];

  if (filters?.type && filters.type !== "ALL") {
    conditions.push(eq(transactions.type, filters.type));
  }

  if (filters?.walletId) {
    const walletMatch = or(
      eq(transactions.walletId, filters.walletId),
      eq(transactions.toWalletId, filters.walletId)
    );
    if (walletMatch) conditions.push(walletMatch);
  }

  if (filters?.categoryId && filters?.type !== "TRANSFER") {
    conditions.push(eq(transactions.categoryId, filters.categoryId));
  }

  if (filters?.dateFrom) {
    conditions.push(
      gte(transactions.date, new Date(`${filters.dateFrom}T00:00:00`))
    );
  }

  if (filters?.dateTo) {
    conditions.push(
      lte(transactions.date, new Date(`${filters.dateTo}T23:59:59.999`))
    );
  }

  if (filters?.minAmount) {
    const minStr = Number(filters.minAmount).toFixed(2);
    conditions.push(sql`${transactions.amount} >= ${minStr}::numeric`);
  }

  if (filters?.maxAmount) {
    const maxStr = Number(filters.maxAmount).toFixed(2);
    conditions.push(sql`${transactions.amount} <= ${maxStr}::numeric`);
  }

  if (filters?.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    const searchMatch = or(
      ilike(transactions.note, pattern),
      ilike(wallets.name, pattern),
      ilike(toWallets.name, pattern),
      ilike(categories.name, pattern)
    );
    if (searchMatch) conditions.push(searchMatch);
  }

  return and(...conditions);
}

function getOrderByColumns(sort: TransactionSortOption = "date_desc") {
  switch (sort) {
    case "date_asc":
      return [asc(transactions.date), asc(transactions.createdAt)];
    case "amount_desc":
      return [desc(transactions.amount), desc(transactions.date)];
    case "amount_asc":
      return [asc(transactions.amount), desc(transactions.date)];
    case "date_desc":
    default:
      return [desc(transactions.date), desc(transactions.createdAt)];
  }
}

function createTransactionBaseQuery(
  whereClause: SQL | undefined,
  sort: TransactionSortOption = "date_desc"
) {
  return db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      currency: transactions.currency,
      originalAmount: transactions.originalAmount,
      exchangeRate: transactions.exchangeRate,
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
    .orderBy(...getOrderByColumns(sort));
}

export async function getPaginatedTransactions(
  userId: string,
  options?: Partial<TransactionFilters> & {
    pageSize?: number;
  }
): Promise<PaginatedTransactions> {
  const pageSize = Math.max(1, Math.min(options?.pageSize ?? 10, 50));
  const requestedPage = Math.max(1, options?.page ?? 1);
  const whereClause = buildTransactionWhereClause(userId, options);
  const hasSearch = Boolean(options?.q?.trim());

  const aggregateSelection = {
    total: count(),
    totalIncome: sql<string>`coalesce(sum(case when ${transactions.type} = 'INCOME' then ${transactions.amount} else 0 end), 0)`,
    totalExpense: sql<string>`coalesce(sum(case when ${transactions.type} = 'EXPENSE' then ${transactions.amount} else 0 end), 0)`,
    totalTransfer: sql<string>`coalesce(sum(case when ${transactions.type} = 'TRANSFER' then ${transactions.amount} else 0 end), 0)`,
  };

  // Avoid joining wallets/categories during count+sum unless keyword search targets joined names
  const [agg] = hasSearch
    ? await db
        .select(aggregateSelection)
        .from(transactions)
        .innerJoin(wallets, eq(transactions.walletId, wallets.id))
        .leftJoin(toWallets, eq(transactions.toWalletId, toWallets.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .where(whereClause)
    : await db
        .select(aggregateSelection)
        .from(transactions)
        .where(whereClause);

  const totalCount = Number(agg?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(requestedPage, totalPages);
  const offset = (safePage - 1) * pageSize;

  const rows = await createTransactionBaseQuery(whereClause, options?.sort)
    .limit(pageSize)
    .offset(offset);

  const totalIncome = toNumber(agg?.totalIncome);
  const totalExpense = toNumber(agg?.totalExpense);
  const totalTransfer = toNumber(agg?.totalTransfer);

  return {
    items: rows,
    totalCount,
    totalPages,
    page: safePage,
    pageSize,
    summary: {
      totalIncome,
      totalExpense,
      totalTransfer,
      net: totalIncome - totalExpense,
    },
  };
}

export async function getAllTransactionsForExport(
  userId: string,
  filters?: Partial<TransactionFilters>
): Promise<TransactionListItem[]> {
  const whereClause = buildTransactionWhereClause(userId, filters);
  return createTransactionBaseQuery(whereClause, filters?.sort);
}
