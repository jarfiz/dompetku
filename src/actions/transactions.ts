"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/actions/wallets";
import { db } from "@/db";
import {
  categories,
  type Currency,
  transactions,
  type TransactionType,
  wallets,
} from "@/db/schema";
import { DEFAULT_IDR_PER_USD } from "@/lib/format";
import { requireSession } from "@/lib/session";
import {
  type TransactionFormInput,
  transactionFormSchema,
} from "@/lib/validations/transaction";
import { toNumericString } from "@/lib/validations/wallet";

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

interface BalanceRecord {
  type: TransactionType;
  amount: string;
  currency: Currency;
  originalAmount: string | null;
  exchangeRate: string | null;
  walletId: string;
  walletCurrency: Currency;
  toWalletId: string | null;
  toWalletCurrency: Currency | null;
}

function revalidateTransactionPaths() {
  revalidatePath("/");
  revalidatePath("/wallets");
  revalidatePath("/transactions");
}

function parseTransactionDate(dateStr: string): Date {
  // Append local noon if a date-only string is supplied to avoid UTC day-shift.
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T12:00:00`);
  }
  return new Date(dateStr);
}

function resolveTransactionAmounts(
  data: TransactionFormInput,
  involvesUsd: boolean
) {
  if (data.currency === "USD") {
    const usdAmount = Number(data.amount);
    const rate = Number(data.exchangeRate);
    return {
      currency: "USD" as const,
      originalAmount: toNumericString(usdAmount),
      exchangeRate: toNumericString(rate),
      amount: toNumericString(usdAmount * rate),
    };
  }

  return {
    currency: "IDR" as const,
    originalAmount: null,
    exchangeRate:
      involvesUsd && data.exchangeRate
        ? toNumericString(data.exchangeRate)
        : null,
    amount: toNumericString(data.amount),
  };
}

function getWalletAmount(
  walletCurrency: Currency,
  record: BalanceRecord
): number {
  if (walletCurrency === "IDR") {
    return Number(record.amount);
  }
  if (record.currency === "USD" && record.originalAmount != null) {
    return Number(record.originalAmount);
  }
  const rate = Number(record.exchangeRate);
  if (Number.isFinite(rate) && rate > 0) {
    return Number(record.amount) / rate;
  }
  return Number(record.amount) / DEFAULT_IDR_PER_USD;
}

async function applyWalletDelta(
  tx: DbTx,
  userId: string,
  walletId: string,
  delta: number
) {
  const deltaStr = delta.toFixed(2);
  await tx
    .update(wallets)
    .set({
      balance: sql`${wallets.balance} + ${deltaStr}::numeric`,
      updatedAt: new Date(),
    })
    .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)));
}

async function applyWalletBalanceEffect(
  tx: DbTx,
  userId: string,
  record: BalanceRecord,
  multiplier: 1 | -1
) {
  const sourceDelta =
    getWalletAmount(record.walletCurrency, record) * multiplier;

  if (record.type === "INCOME") {
    await applyWalletDelta(tx, userId, record.walletId, sourceDelta);
    return;
  }

  if (record.type === "EXPENSE") {
    await applyWalletDelta(tx, userId, record.walletId, -sourceDelta);
    return;
  }

  // TRANSFER: subtract native currency from source, add native currency to destination
  await applyWalletDelta(tx, userId, record.walletId, -sourceDelta);
  if (record.toWalletId) {
    const destCurrency = record.toWalletCurrency ?? "IDR";
    const destDelta = getWalletAmount(destCurrency, record) * multiplier;
    await applyWalletDelta(tx, userId, record.toWalletId, destDelta);
  }
}

async function getWalletCurrencyMap(
  tx: DbTx,
  userId: string,
  ids: (string | null | undefined)[]
): Promise<Map<string, Currency>> {
  const uniqueIds = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  if (uniqueIds.length === 0) return new Map();

  const rows = await tx
    .select({ id: wallets.id, currency: wallets.currency })
    .from(wallets)
    .where(and(eq(wallets.userId, userId), inArray(wallets.id, uniqueIds)));

  return new Map(rows.map((r) => [r.id, r.currency]));
}

async function verifyTransactionReferences(
  tx: DbTx,
  userId: string,
  data: TransactionFormInput
): Promise<{
  error: string | null;
  walletCurrency?: Currency;
  toWalletCurrency?: Currency | null;
}> {
  const [sourceWallet] = await tx
    .select({ id: wallets.id, currency: wallets.currency })
    .from(wallets)
    .where(and(eq(wallets.id, data.walletId), eq(wallets.userId, userId)))
    .limit(1);

  if (!sourceWallet) {
    return { error: "Source wallet not found." };
  }

  let toWalletCurrency: Currency | null = null;

  if (data.type === "TRANSFER") {
    if (!data.toWalletId) {
      return { error: "Destination wallet is required for transfers." };
    }
    const [destWallet] = await tx
      .select({ id: wallets.id, currency: wallets.currency })
      .from(wallets)
      .where(and(eq(wallets.id, data.toWalletId), eq(wallets.userId, userId)))
      .limit(1);

    if (!destWallet) {
      return { error: "Destination wallet not found." };
    }
    toWalletCurrency = destWallet.currency;
  } else {
    if (!data.categoryId) {
      return { error: "Category is required." };
    }
    const [category] = await tx
      .select({ id: categories.id, type: categories.type })
      .from(categories)
      .where(
        and(eq(categories.id, data.categoryId), eq(categories.userId, userId))
      )
      .limit(1);

    if (!category) {
      return { error: "Category not found." };
    }
    if (category.type !== data.type) {
      return {
        error: `Selected category does not match ${data.type.toLowerCase()} type.`,
      };
    }
  }

  return {
    error: null,
    walletCurrency: sourceWallet.currency,
    toWalletCurrency,
  };
}

function validateExchangeRateIfNeeded(
  data: TransactionFormInput,
  walletCurrency: Currency,
  toWalletCurrency: Currency | null
): string | null {
  const involvesUsd =
    data.currency === "USD" ||
    walletCurrency === "USD" ||
    toWalletCurrency === "USD";

  if (!involvesUsd) return null;

  const rate = Number(data.exchangeRate);
  if (!data.exchangeRate || !Number.isFinite(rate) || rate <= 0) {
    return "Exchange rate is required when using a USD wallet or USD amount.";
  }
  if (rate > 1_000_000) {
    return "Exchange rate exceeds the maximum supported value.";
  }
  return null;
}

export async function createTransaction(
  input: TransactionFormInput
): Promise<ActionResult<{ id: string }>> {
  const session = await requireSession();
  const parsed = transactionFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid transaction data.",
    };
  }

  const data = parsed.data;
  const toWalletId = data.type === "TRANSFER" ? data.toWalletId ?? null : null;
  const categoryId = data.type === "TRANSFER" ? null : data.categoryId ?? null;
  const note = data.note?.trim() || null;
  const date = parseTransactionDate(data.date);

  const outcome = await db.transaction(async (tx) => {
    const ref = await verifyTransactionReferences(tx, session.user.id, data);
    if (ref.error || !ref.walletCurrency) {
      return {
        success: false as const,
        error: ref.error || "Invalid wallet reference.",
      };
    }

    const rateError = validateExchangeRateIfNeeded(
      data,
      ref.walletCurrency,
      ref.toWalletCurrency ?? null
    );
    if (rateError) {
      return { success: false as const, error: rateError };
    }

    const involvesUsd =
      data.currency === "USD" ||
      ref.walletCurrency === "USD" ||
      ref.toWalletCurrency === "USD";
    const { amount: formattedAmount, currency, originalAmount, exchangeRate } =
      resolveTransactionAmounts(data, involvesUsd);

    const [created] = await tx
      .insert(transactions)
      .values({
        userId: session.user.id,
        type: data.type,
        amount: formattedAmount,
        currency,
        originalAmount,
        exchangeRate,
        walletId: data.walletId,
        toWalletId,
        categoryId,
        note,
        date,
      })
      .returning({ id: transactions.id });

    await applyWalletBalanceEffect(
      tx,
      session.user.id,
      {
        type: data.type,
        amount: formattedAmount,
        currency,
        originalAmount,
        exchangeRate,
        walletId: data.walletId,
        walletCurrency: ref.walletCurrency,
        toWalletId,
        toWalletCurrency: ref.toWalletCurrency ?? null,
      },
      1
    );

    return { success: true as const, data: created };
  });

  if (outcome.success) {
    revalidateTransactionPaths();
  }
  return outcome;
}

export async function updateTransaction(
  id: string,
  input: TransactionFormInput
): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = transactionFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid transaction data.",
    };
  }

  const data = parsed.data;
  const toWalletId = data.type === "TRANSFER" ? data.toWalletId ?? null : null;
  const categoryId = data.type === "TRANSFER" ? null : data.categoryId ?? null;
  const note = data.note?.trim() || null;
  const date = parseTransactionDate(data.date);

  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: transactions.id,
        type: transactions.type,
        amount: transactions.amount,
        currency: transactions.currency,
        originalAmount: transactions.originalAmount,
        exchangeRate: transactions.exchangeRate,
        walletId: transactions.walletId,
        toWalletId: transactions.toWalletId,
      })
      .from(transactions)
      .where(
        and(eq(transactions.id, id), eq(transactions.userId, session.user.id))
      )
      .limit(1);

    if (!existing) {
      return { success: false as const, error: "Transaction not found." };
    }

    const ref = await verifyTransactionReferences(tx, session.user.id, data);
    if (ref.error || !ref.walletCurrency) {
      return {
        success: false as const,
        error: ref.error || "Invalid wallet reference.",
      };
    }

    const rateError = validateExchangeRateIfNeeded(
      data,
      ref.walletCurrency,
      ref.toWalletCurrency ?? null
    );
    if (rateError) {
      return { success: false as const, error: rateError };
    }

    const existingWalletCurrencies = await getWalletCurrencyMap(
      tx,
      session.user.id,
      [existing.walletId, existing.toWalletId]
    );

    // 1. Reverse previous balance effect in the original wallets' native currencies
    await applyWalletBalanceEffect(
      tx,
      session.user.id,
      {
        ...existing,
        walletCurrency: existingWalletCurrencies.get(existing.walletId) ?? "IDR",
        toWalletCurrency: existing.toWalletId
          ? (existingWalletCurrencies.get(existing.toWalletId) ?? "IDR")
          : null,
      },
      -1
    );

    const involvesUsd =
      data.currency === "USD" ||
      ref.walletCurrency === "USD" ||
      ref.toWalletCurrency === "USD";
    const { amount: formattedAmount, currency, originalAmount, exchangeRate } =
      resolveTransactionAmounts(data, involvesUsd);

    // 2. Update transaction row
    await tx
      .update(transactions)
      .set({
        type: data.type,
        amount: formattedAmount,
        currency,
        originalAmount,
        exchangeRate,
        walletId: data.walletId,
        toWalletId,
        categoryId,
        note,
        date,
        updatedAt: new Date(),
      })
      .where(
        and(eq(transactions.id, id), eq(transactions.userId, session.user.id))
      );

    // 3. Apply new balance effect in the new wallets' native currencies
    await applyWalletBalanceEffect(
      tx,
      session.user.id,
      {
        type: data.type,
        amount: formattedAmount,
        currency,
        originalAmount,
        exchangeRate,
        walletId: data.walletId,
        walletCurrency: ref.walletCurrency,
        toWalletId,
        toWalletCurrency: ref.toWalletCurrency ?? null,
      },
      1
    );

    return { success: true as const };
  });

  if (outcome.success) {
    revalidateTransactionPaths();
  }
  return outcome;
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const session = await requireSession();

  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: transactions.id,
        type: transactions.type,
        amount: transactions.amount,
        currency: transactions.currency,
        originalAmount: transactions.originalAmount,
        exchangeRate: transactions.exchangeRate,
        walletId: transactions.walletId,
        toWalletId: transactions.toWalletId,
      })
      .from(transactions)
      .where(
        and(eq(transactions.id, id), eq(transactions.userId, session.user.id))
      )
      .limit(1);

    if (!existing) {
      return { success: false as const, error: "Transaction not found." };
    }

    const existingWalletCurrencies = await getWalletCurrencyMap(
      tx,
      session.user.id,
      [existing.walletId, existing.toWalletId]
    );

    await applyWalletBalanceEffect(
      tx,
      session.user.id,
      {
        ...existing,
        walletCurrency: existingWalletCurrencies.get(existing.walletId) ?? "IDR",
        toWalletCurrency: existing.toWalletId
          ? (existingWalletCurrencies.get(existing.toWalletId) ?? "IDR")
          : null,
      },
      -1
    );

    await tx
      .delete(transactions)
      .where(
        and(eq(transactions.id, id), eq(transactions.userId, session.user.id))
      );

    return { success: true as const };
  });

  if (outcome.success) {
    revalidateTransactionPaths();
  }
  return outcome;
}
