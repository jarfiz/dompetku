"use client";

import { create } from "zustand";

export type TransactionModalType = "INCOME" | "EXPENSE" | "TRANSFER";
export type TransactionCurrency = "IDR" | "USD";

export interface EditableTransaction {
  id: string;
  type: TransactionModalType;
  amount: string;
  currency?: TransactionCurrency;
  originalAmount?: string | null;
  exchangeRate?: string | null;
  walletId: string;
  toWalletId: string | null;
  categoryId: string | null;
  note: string | null;
  date: Date | string;
}

interface UIState {
  isMobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  isTransactionModalOpen: boolean;
  editingTransaction: EditableTransaction | null;
  defaultTransactionType: TransactionModalType;
  openTransactionModal: (options?: {
    type?: TransactionModalType;
    transaction?: EditableTransaction;
  }) => void;
  closeTransactionModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMobileNavOpen: false,
  setMobileNavOpen: (open) => set({ isMobileNavOpen: open }),
  isTransactionModalOpen: false,
  editingTransaction: null,
  defaultTransactionType: "EXPENSE",
  openTransactionModal: (options) =>
    set({
      isTransactionModalOpen: true,
      editingTransaction: options?.transaction ?? null,
      defaultTransactionType:
        options?.transaction?.type ?? options?.type ?? "EXPENSE",
    }),
  closeTransactionModal: () =>
    set({
      isTransactionModalOpen: false,
      editingTransaction: null,
    }),
}));
