"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { createTransaction, updateTransaction } from "@/actions/transactions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Category, Currency, TransactionType, Wallet } from "@/db/schema";
import {
  DEFAULT_IDR_PER_USD,
  formatIDR,
  formatUSD,
  formatWalletBalance,
  toDateInputValue,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  CURRENCIES,
  type TransactionFormInput,
  transactionFormSchema,
} from "@/lib/validations/transaction";
import { useUIStore } from "@/stores/ui-store";

interface TransactionDialogProps {
  wallets: Wallet[];
  categories: Category[];
  idrPerUsd?: number;
}

const TYPE_OPTIONS: {
  value: TransactionType;
  label: string;
  icon: typeof ArrowUpRight;
  activeClass: string;
}[] = [
  {
    value: "EXPENSE",
    label: "Expense",
    icon: ArrowUpRight,
    activeClass:
      "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  },
  {
    value: "INCOME",
    label: "Income",
    icon: ArrowDownLeft,
    activeClass:
      "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  {
    value: "TRANSFER",
    label: "Transfer",
    icon: ArrowLeftRight,
    activeClass:
      "border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-400",
  },
];

export function TransactionDialog({
  wallets,
  categories,
  idrPerUsd = DEFAULT_IDR_PER_USD,
}: TransactionDialogProps) {
  const router = useRouter();
  const {
    isTransactionModalOpen,
    editingTransaction,
    defaultTransactionType,
    closeTransactionModal,
  } = useUIStore();

  const isEditing = Boolean(editingTransaction);
  const defaultRateStr = String(Math.round(idrPerUsd));

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormInput>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: defaultTransactionType,
      currency: "IDR",
      amount: "",
      exchangeRate: defaultRateStr,
      walletId: wallets[0]?.id ?? "",
      toWalletId: null,
      categoryId: null,
      date: toDateInputValue(new Date()),
      note: "",
    },
  });

  const watchedType = useWatch({ control, name: "type" });
  const watchedCurrency = useWatch({ control, name: "currency" });
  const watchedAmount = useWatch({ control, name: "amount" });
  const watchedExchangeRate = useWatch({ control, name: "exchangeRate" });
  const watchedWalletId = useWatch({ control, name: "walletId" });
  const watchedCategoryId = useWatch({ control, name: "categoryId" });
  const watchedToWalletId = useWatch({ control, name: "toWalletId" });

  const filteredCategories = categories.filter((c) => c.type === watchedType);
  const destinationWallets = wallets.filter((w) => w.id !== watchedWalletId);

  const selectedSourceWallet = wallets.find((w) => w.id === watchedWalletId);
  const selectedDestWallet =
    watchedType === "TRANSFER"
      ? wallets.find((w) => w.id === watchedToWalletId)
      : undefined;

  const involvesUsd =
    watchedCurrency === "USD" ||
    selectedSourceWallet?.currency === "USD" ||
    selectedDestWallet?.currency === "USD";

  const conversionSummary = (() => {
    const rawAmount = Number(watchedAmount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) return null;

    const rate = Number(watchedExchangeRate);
    if (involvesUsd && (!Number.isFinite(rate) || rate <= 0)) return null;

    const idrAmount = watchedCurrency === "USD" ? rawAmount * rate : rawAmount;
    const usdAmount =
      watchedCurrency === "USD" ? rawAmount : rawAmount / rate;

    return {
      idrAmount,
      usdAmount,
      sourceWalletAmount:
        selectedSourceWallet?.currency === "USD" ? usdAmount : idrAmount,
      destWalletAmount:
        selectedDestWallet?.currency === "USD" ? usdAmount : idrAmount,
    };
  })();

  useEffect(() => {
    if (!isTransactionModalOpen) return;

    if (editingTransaction) {
      const isUsd =
        editingTransaction.currency === "USD" &&
        editingTransaction.originalAmount != null;
      reset({
        type: editingTransaction.type,
        currency: isUsd ? "USD" : "IDR",
        amount: isUsd
          ? String(Number(editingTransaction.originalAmount))
          : String(Number(editingTransaction.amount)),
        exchangeRate:
          isUsd && editingTransaction.exchangeRate
            ? String(Number(editingTransaction.exchangeRate))
            : defaultRateStr,
        walletId: editingTransaction.walletId,
        toWalletId: editingTransaction.toWalletId ?? null,
        categoryId: editingTransaction.categoryId ?? null,
        date: toDateInputValue(editingTransaction.date),
        note: editingTransaction.note ?? "",
      });
      return;
    }

    const firstWallet = wallets[0];
    const firstWalletId = firstWallet?.id ?? "";
    const matchingCategories = categories.filter(
      (c) => c.type === defaultTransactionType
    );

    reset({
      type: defaultTransactionType,
      currency: firstWallet?.currency ?? "IDR",
      amount: "",
      exchangeRate: defaultRateStr,
      walletId: firstWalletId,
      toWalletId:
        defaultTransactionType === "TRANSFER"
          ? wallets.find((w) => w.id !== firstWalletId)?.id ?? null
          : null,
      categoryId:
        defaultTransactionType === "TRANSFER"
          ? null
          : matchingCategories[0]?.id ?? null,
      date: toDateInputValue(new Date()),
      note: "",
    });
  }, [
    isTransactionModalOpen,
    editingTransaction,
    defaultTransactionType,
    defaultRateStr,
    wallets,
    categories,
    reset,
  ]);

  const handleTypeChange = (nextType: TransactionType) => {
    setValue("type", nextType, { shouldValidate: false });
    if (nextType === "TRANSFER") {
      setValue("categoryId", null, { shouldValidate: false });
      if (!watchedToWalletId || watchedToWalletId === watchedWalletId) {
        const nextDest = wallets.find((w) => w.id !== watchedWalletId)?.id ?? null;
        setValue("toWalletId", nextDest, { shouldValidate: false });
      }
    } else {
      setValue("toWalletId", null, { shouldValidate: false });
      const matching = categories.filter((c) => c.type === nextType);
      const stillValid = matching.some((c) => c.id === watchedCategoryId);
      if (!stillValid) {
        setValue("categoryId", matching[0]?.id ?? null, {
          shouldValidate: false,
        });
      }
    }
  };

  const handleCurrencyChange = (nextCurrency: Currency) => {
    setValue("currency", nextCurrency, { shouldValidate: false });
    if (nextCurrency === "USD" && !watchedExchangeRate) {
      setValue("exchangeRate", defaultRateStr, { shouldValidate: false });
    }
  };

  const onSubmit = async (values: TransactionFormInput) => {
    const payload: TransactionFormInput = {
      ...values,
      exchangeRate: involvesUsd ? values.exchangeRate : null,
      toWalletId: values.type === "TRANSFER" ? values.toWalletId : null,
      categoryId: values.type === "TRANSFER" ? null : values.categoryId,
    };

    const result =
      isEditing && editingTransaction
        ? await updateTransaction(editingTransaction.id, payload)
        : await createTransaction(payload);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(
      isEditing
        ? "Transaction updated successfully."
        : "Transaction recorded successfully."
    );
    closeTransactionModal();
    router.refresh();
  };

  const hasNoWallets = wallets.length === 0;
  const needsSecondWallet = watchedType === "TRANSFER" && wallets.length < 2;
  const needsCategory =
    watchedType !== "TRANSFER" && filteredCategories.length === 0;

  return (
    <Dialog
      open={isTransactionModalOpen}
      onOpenChange={(open) => {
        if (!open) closeTransactionModal();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Transaction" : "New Transaction"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Editing a transaction automatically reconciles your wallet balances."
              : "Log income, an expense, or move money between your wallets."}
          </DialogDescription>
        </DialogHeader>

        {hasNoWallets ? (
          <div className="space-y-4 py-4 text-center">
            <p className="text-sm text-muted-foreground">
              You need at least one wallet before recording transactions.
            </p>
            <Button asChild onClick={closeTransactionModal}>
              <Link href="/wallets">Go to Wallets</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Transaction Type Switcher */}
            <div className="grid grid-cols-3 gap-2">
              {TYPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = watchedType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleTypeChange(opt.value)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? opt.activeClass
                        : "border-border bg-background text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <Icon className="size-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Amount, Currency & Date */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="tx-amount">
                    Amount ({watchedCurrency})
                  </Label>
                  <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5">
                    {CURRENCIES.map((curr) => {
                      const active = watchedCurrency === curr;
                      return (
                        <button
                          key={curr}
                          type="button"
                          onClick={() => handleCurrencyChange(curr)}
                          className={cn(
                            "rounded px-2 py-0.5 text-[11px] font-semibold transition-colors",
                            active
                              ? "bg-background text-foreground shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {curr}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Input
                  id="tx-amount"
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder={watchedCurrency === "USD" ? "100.00" : "50000"}
                  aria-invalid={Boolean(errors.amount)}
                  {...register("amount")}
                />
                {errors.amount && (
                  <p className="text-xs text-destructive">
                    {errors.amount.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-date">Date</Label>
                <Input
                  id="tx-date"
                  type="date"
                  aria-invalid={Boolean(errors.date)}
                  {...register("date")}
                />
                {errors.date && (
                  <p className="text-xs text-destructive">
                    {errors.date.message}
                  </p>
                )}
              </div>
            </div>

            {/* USD Exchange Rate & Live Conversion Preview */}
            {involvesUsd && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
                  <div className="space-y-1">
                    <Label
                      htmlFor="tx-exchange-rate"
                      className="text-xs text-muted-foreground"
                    >
                      Exchange Rate (1 USD → IDR)
                    </Label>
                    <Input
                      id="tx-exchange-rate"
                      type="number"
                      step="any"
                      min="1"
                      placeholder={defaultRateStr}
                      aria-invalid={Boolean(errors.exchangeRate)}
                      {...register("exchangeRate")}
                    />
                  </div>
                  <div className="rounded-md border border-border/70 bg-background px-3 py-1.5">
                    <p className="text-[11px] text-muted-foreground">
                      {watchedType === "TRANSFER"
                        ? "Wallet conversion"
                        : selectedSourceWallet?.currency === "USD" &&
                            watchedCurrency === "IDR"
                          ? "Wallet impact (USD)"
                          : "IDR equivalent"}
                    </p>
                    <p className="text-sm font-semibold text-foreground tabular-nums">
                      {!conversionSummary
                        ? "—"
                        : watchedType === "TRANSFER" &&
                            selectedSourceWallet &&
                            selectedDestWallet
                          ? `${formatWalletBalance(conversionSummary.sourceWalletAmount, selectedSourceWallet.currency)} → ${formatWalletBalance(conversionSummary.destWalletAmount, selectedDestWallet.currency)}`
                          : selectedSourceWallet?.currency === "USD" &&
                              watchedCurrency === "IDR"
                            ? formatUSD(conversionSummary.sourceWalletAmount)
                            : formatIDR(conversionSummary.idrAmount)}
                    </p>
                  </div>
                </div>
                {errors.exchangeRate && (
                  <p className="text-xs text-destructive">
                    {errors.exchangeRate.message}
                  </p>
                )}
              </div>
            )}

            {/* Wallet Selection */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tx-wallet">
                  {watchedType === "TRANSFER" ? "From Wallet" : "Wallet"}
                </Label>
                <Controller
                  control={control}
                  name="walletId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val);
                        const chosen = wallets.find((w) => w.id === val);
                        if (!isEditing && !watchedAmount && chosen) {
                          handleCurrencyChange(chosen.currency);
                        }
                        if (watchedType === "TRANSFER" && watchedToWalletId === val) {
                          const nextDest =
                            wallets.find((w) => w.id !== val)?.id ?? null;
                          setValue("toWalletId", nextDest);
                        }
                      }}
                    >
                      <SelectTrigger id="tx-wallet" className="w-full">
                        <SelectValue placeholder="Select wallet" />
                      </SelectTrigger>
                      <SelectContent position="popper">
                        {wallets.map((wallet) => (
                          <SelectItem key={wallet.id} value={wallet.id}>
                            <span className="truncate">
                              {wallet.name} (
                              {formatWalletBalance(
                                wallet.balance,
                                wallet.currency
                              )}
                              )
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.walletId && (
                  <p className="text-xs text-destructive">
                    {errors.walletId.message}
                  </p>
                )}
              </div>

              {watchedType === "TRANSFER" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-to-wallet">To Wallet</Label>
                  {needsSecondWallet ? (
                    <div className="rounded-lg border border-dashed border-border p-2 text-xs text-muted-foreground">
                      Add a second wallet to transfer funds.{" "}
                      <Link
                        href="/wallets"
                        onClick={closeTransactionModal}
                        className="font-medium text-primary underline"
                      >
                        Add wallet
                      </Link>
                    </div>
                  ) : (
                    <Controller
                      control={control}
                      name="toWalletId"
                      render={({ field }) => (
                        <Select
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger id="tx-to-wallet" className="w-full">
                            <SelectValue placeholder="Select destination" />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {destinationWallets.map((wallet) => (
                              <SelectItem key={wallet.id} value={wallet.id}>
                                <span className="truncate">
                                  {wallet.name} (
                                  {formatWalletBalance(
                                    wallet.balance,
                                    wallet.currency
                                  )}
                                  )
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  )}
                  {errors.toWalletId && (
                    <p className="text-xs text-destructive">
                      {errors.toWalletId.message}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-category">Category</Label>
                  {needsCategory ? (
                    <div className="rounded-lg border border-dashed border-border p-2 text-xs text-muted-foreground">
                      No {watchedType.toLowerCase()} categories yet.{" "}
                      <Link
                        href="/categories"
                        onClick={closeTransactionModal}
                        className="font-medium text-primary underline"
                      >
                        Create one
                      </Link>
                    </div>
                  ) : (
                    <Controller
                      control={control}
                      name="categoryId"
                      render={({ field }) => (
                        <Select
                          value={field.value ?? ""}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger id="tx-category" className="w-full">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent position="popper">
                            {filteredCategories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.id}>
                                <span className="flex items-center gap-2">
                                  <span>{cat.icon}</span>
                                  <span>{cat.name}</span>
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  )}
                  {errors.categoryId && (
                    <p className="text-xs text-destructive">
                      {errors.categoryId.message}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Contextual Note */}
            <div className="space-y-1.5">
              <Label htmlFor="tx-note">Note (optional)</Label>
              <Textarea
                id="tx-note"
                rows={2}
                placeholder="e.g., Lunch with team, ATM cash withdrawal, Monthly salary"
                {...register("note")}
              />
              {errors.note && (
                <p className="text-xs text-destructive">{errors.note.message}</p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeTransactionModal}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || needsSecondWallet || needsCategory}
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                )}
                {isEditing ? "Save Changes" : "Save Transaction"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
