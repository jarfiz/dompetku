"use server";

import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { transactions, wallets } from "@/db/schema";
import { requireSession } from "@/lib/session";
import {
  toNumericString,
  type WalletFormInput,
  walletFormSchema,
} from "@/lib/validations/wallet";

export type ActionResult<T = undefined> =
  | { success: true; data?: T }
  | { success: false; error: string };

function revalidateFinancePaths() {
  revalidatePath("/");
  revalidatePath("/wallets");
  revalidatePath("/transactions");
}

async function hasLinkedTransactions(userId: string, walletId: string) {
  const [linkedTx] = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        or(eq(transactions.walletId, walletId), eq(transactions.toWalletId, walletId))
      )
    )
    .limit(1);

  return Boolean(linkedTx);
}

export async function createWallet(
  input: WalletFormInput
): Promise<ActionResult<{ id: string }>> {
  const session = await requireSession();
  const parsed = walletFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid wallet data.",
    };
  }

  const formattedBalance = toNumericString(parsed.data.balance);

  const [created] = await db
    .insert(wallets)
    .values({
      userId: session.user.id,
      name: parsed.data.name,
      type: parsed.data.type,
      currency: parsed.data.currency,
      balance: formattedBalance,
      initialBalance: formattedBalance,
      isActive: true,
    })
    .returning({ id: wallets.id });

  revalidateFinancePaths();
  return { success: true, data: created };
}

export async function updateWallet(
  id: string,
  input: WalletFormInput
): Promise<ActionResult> {
  const session = await requireSession();
  const parsed = walletFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid wallet data.",
    };
  }

  const [existing] = await db
    .select({ id: wallets.id, currency: wallets.currency })
    .from(wallets)
    .where(and(eq(wallets.id, id), eq(wallets.userId, session.user.id)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "Wallet not found." };
  }

  if (
    existing.currency !== parsed.data.currency &&
    (await hasLinkedTransactions(session.user.id, id))
  ) {
    return {
      success: false,
      error:
        "Cannot change currency of a wallet that has existing transactions.",
    };
  }

  const formattedBalance = toNumericString(parsed.data.balance);

  await db
    .update(wallets)
    .set({
      name: parsed.data.name,
      type: parsed.data.type,
      currency: parsed.data.currency,
      balance: formattedBalance,
      updatedAt: new Date(),
    })
    .where(and(eq(wallets.id, id), eq(wallets.userId, session.user.id)));

  revalidateFinancePaths();
  return { success: true };
}

export async function deleteWallet(id: string): Promise<ActionResult> {
  const session = await requireSession();

  const [existing] = await db
    .select({ id: wallets.id })
    .from(wallets)
    .where(and(eq(wallets.id, id), eq(wallets.userId, session.user.id)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "Wallet not found." };
  }

  if (await hasLinkedTransactions(session.user.id, id)) {
    return {
      success: false,
      error:
        "Cannot delete a wallet that has existing transactions. Delete its transactions first.",
    };
  }

  await db
    .delete(wallets)
    .where(and(eq(wallets.id, id), eq(wallets.userId, session.user.id)));

  revalidateFinancePaths();
  return { success: true };
}
