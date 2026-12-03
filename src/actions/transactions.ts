"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/actions/wallets";
import { db } from "@/db";
import {
  categories,
  transactions,
  type TransactionType,
  wallets,
} from "@/db/schema";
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
  walletId: string;
  toWalletId: string | null;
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

function resolveTransactionAmounts(data: TransactionFormInput) {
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
    exchangeRate: null,
    amount: toNumericString(data.amount),
  };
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
  const amount = Number(record.amount) * multiplier;

  if (record.type === "INCOME") {
    await applyWalletDelta(tx, userId, record.walletId, amount);
    return;
  }

  if (record.type === "EXPENSE") {
    await applyWalletDelta(tx, userId, record.walletId, -amount);
    return;
  }

  // TRANSFER: subtract from source, add to destination
  await applyWalletDelta(tx, userId, record.walletId, -amount);
  if (record.toWalletId) {
    await applyWalletDelta(tx, userId, record.toWalletId, amount);
  }
}

async function verifyTransactionReferences(
  tx: DbTx,
  userId: string,
  data: TransactionFormInput
): Promise<string | null> {
  const [sourceWallet] = await tx
    .select({ id: wallets.id })
    .from(wallets)
    .where(and(eq(wallets.id, data.walletId), eq(wallets.userId, userId)))
    .limit(1);

  if (!sourceWallet) {
    return "Source wallet not found.";
  }

  if (data.type === "TRANSFER") {
    if (!data.toWalletId) {
      return "Destination wallet is required for transfers.";
    }
    const [destWallet] = await tx
      .select({ id: wallets.id })
      .from(wallets)
      .where(and(eq(wallets.id, data.toWalletId), eq(wallets.userId, userId)))
      .limit(1);

    if (!destWallet) {
      return "Destination wallet not found.";
    }
  } else {
    if (!data.categoryId) {
      return "Category is required.";
    }
    const [category] = await tx
      .select({ id: categories.id, type: categories.type })
      .from(categories)
      .where(
        and(eq(categories.id, data.categoryId), eq(categories.userId, userId))
      )
      .limit(1);

    if (!category) {
      return "Category not found.";
    }
    if (category.type !== data.type) {
      return `Selected category does not match ${data.type.toLowerCase()} type.`;
    }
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
  const { amount: formattedAmount, currency, originalAmount, exchangeRate } =
    resolveTransactionAmounts(data);
  const toWalletId = data.type === "TRANSFER" ? data.toWalletId ?? null : null;
  const categoryId = data.type === "TRANSFER" ? null : data.categoryId ?? null;
  const note = data.note?.trim() || null;
  const date = parseTransactionDate(data.date);

  const outcome = await db.transaction(async (tx) => {
    const refError = await verifyTransactionReferences(tx, session.user.id, data);
    if (refError) {
      return { success: false as const, error: refError };
    }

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
        walletId: data.walletId,
        toWalletId,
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
  const { amount: formattedAmount, currency, originalAmount, exchangeRate } =
    resolveTransactionAmounts(data);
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

    const refError = await verifyTransactionReferences(tx, session.user.id, data);
    if (refError) {
      return { success: false as const, error: refError };
    }

    // 1. Reverse previous balance effect
    await applyWalletBalanceEffect(tx, session.user.id, existing, -1);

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

    // 3. Apply new balance effect
    await applyWalletBalanceEffect(
      tx,
      session.user.id,
      {
        type: data.type,
        amount: formattedAmount,
        walletId: data.walletId,
        toWalletId,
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

    await applyWalletBalanceEffect(tx, session.user.id, existing, -1);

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
