"use client";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteTransaction } from "@/actions/transactions";
import { ExportExcelButton } from "@/components/export/export-excel-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { TransactionType } from "@/db/schema";
import {
  buildTransactionFilterHref,
  type TransactionFilters,
} from "@/lib/filters/transactions";
import { formatDate, formatIDR, formatUSD, toNumber } from "@/lib/format";
import type {
  PaginatedTransactions,
  TransactionListItem,
} from "@/lib/queries/transactions";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";

type FilterType = TransactionType | "ALL";

interface RecentActivityTableProps {
  data: PaginatedTransactions;
  basePath: string;
  activeType: FilterType;
  filters?: Partial<TransactionFilters>;
  title?: string;
  description?: string;
  showFilters?: boolean;
  showExport?: boolean;
  viewAllHref?: string;
}

const FILTER_OPTIONS: { value: FilterType; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "EXPENSE", label: "Expense" },
  { value: "INCOME", label: "Income" },
  { value: "TRANSFER", label: "Transfer" },
];

function getAmountStyle(type: TransactionType) {
  if (type === "INCOME") {
    return {
      prefix: "+",
      textClass: "text-emerald-600 dark:text-emerald-400",
      icon: ArrowDownLeft,
      iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    };
  }
  if (type === "EXPENSE") {
    return {
      prefix: "-",
      textClass: "text-rose-600 dark:text-rose-400",
      icon: ArrowUpRight,
      iconBg: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    };
  }
  return {
    prefix: "",
    textClass: "text-blue-600 dark:text-blue-400",
    icon: ArrowLeftRight,
    iconBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  };
}

export function RecentActivityTable({
  data,
  basePath,
  activeType,
  filters,
  title = "Recent Activity",
  description,
  showFilters = true,
  showExport = true,
  viewAllHref,
}: RecentActivityTableProps) {
  const router = useRouter();
  const openTransactionModal = useUIStore((s) => s.openTransactionModal);
  const effectiveFilters: Partial<TransactionFilters> = filters ?? {
    type: activeType,
  };
  const [deletingTx, setDeletingTx] = useState<TransactionListItem | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEdit = (tx: TransactionListItem) => {
    openTransactionModal({
      transaction: {
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        currency: tx.currency,
        originalAmount: tx.originalAmount,
        exchangeRate: tx.exchangeRate,
        walletId: tx.walletId,
        toWalletId: tx.toWalletId,
        categoryId: tx.categoryId,
        note: tx.note,
        date: tx.date,
      },
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setIsDeleting(true);
    const result = await deleteTransaction(deletingTx.id);
    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      setDeletingTx(null);
      return;
    }

    toast.success("Transaction deleted and wallet balance reconciled.");
    setDeletingTx(null);
    router.refresh();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {description && (
            <CardDescription className="text-xs sm:text-sm">
              {description}
            </CardDescription>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showFilters && (
            <div className="flex max-w-full items-center overflow-x-auto no-scrollbar rounded-lg border border-border bg-muted/40 p-0.5">
              {FILTER_OPTIONS.map((opt) => {
                const active = activeType === opt.value;
                return (
                  <Link
                    key={opt.value}
                    href={buildTransactionFilterHref(basePath, effectiveFilters, {
                      page: 1,
                      type: opt.value,
                    })}
                    className={cn(
                      "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      active
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </Link>
                );
              })}
            </div>
          )}

          {showExport && (
            <ExportExcelButton
              variant="single"
              scope="transactions"
              transactionType={activeType}
              transactionFilters={effectiveFilters}
              label="Export .xlsx"
            />
          )}

          {viewAllHref && (
            <Button variant="outline" size="sm" asChild>
              <Link href={viewAllHref}>View all</Link>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {data.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center sm:py-12">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
              <ReceiptText className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold">No transactions found</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              {activeType === "ALL"
                ? "Record your first income, expense, or wallet transfer to see it here."
                : `No ${activeType.toLowerCase()} transactions recorded yet.`}
            </p>
            <Button
              size="sm"
              className="mt-4 gap-1.5"
              onClick={() => openTransactionModal()}
            >
              <Plus className="size-3.5" />
              Add Transaction
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Mobile Compact Card List */}
            <div className="divide-y divide-border rounded-lg border border-border sm:hidden">
              {data.items.map((tx) => {
                const style = getAmountStyle(tx.type);
                const TypeIcon = style.icon;
                const walletLabel =
                  tx.type === "TRANSFER"
                    ? `${tx.walletName} → ${tx.toWalletName ?? "Wallet"}`
                    : tx.walletName;

                return (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-3 p-3"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <div
                        className={cn(
                          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg",
                          style.iconBg
                        )}
                      >
                        {tx.type === "TRANSFER" ? (
                          <TypeIcon className="size-4" />
                        ) : tx.categoryIcon ? (
                          <span className="text-base leading-none">
                            {tx.categoryIcon}
                          </span>
                        ) : (
                          <TypeIcon className="size-4" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {tx.type === "TRANSFER" ? (
                            <Badge
                              variant="outline"
                              className="border-blue-500/30 bg-blue-500/10 px-1.5 py-0 text-[10px] text-blue-700 dark:text-blue-400"
                            >
                              Transfer
                            </Badge>
                          ) : (
                            <span className="truncate text-sm font-medium">
                              {tx.categoryName || "Uncategorized"}
                            </span>
                          )}
                        </div>
                        {tx.note && (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {tx.note}
                          </p>
                        )}
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {formatDate(tx.date)} • {walletLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <div className="text-right">
                        <span
                          className={cn(
                            "block text-sm font-semibold tabular-nums whitespace-nowrap",
                            style.textClass
                          )}
                        >
                          {style.prefix}
                          {formatIDR(tx.amount)}
                        </span>
                        {tx.currency === "USD" && tx.originalAmount && (
                          <span className="block text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
                            {formatUSD(toNumber(tx.originalAmount))}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Edit transaction"
                          onClick={() => handleEdit(tx)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Delete transaction"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeletingTx(tx)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activity</TableHead>
                    <TableHead>Wallet</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-[84px] text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((tx) => {
                    const style = getAmountStyle(tx.type);
                    const TypeIcon = style.icon;

                    return (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "flex size-9 shrink-0 items-center justify-center rounded-lg",
                                style.iconBg
                              )}
                            >
                              {tx.type === "TRANSFER" ? (
                                <TypeIcon className="size-4" />
                              ) : tx.categoryIcon ? (
                                <span className="text-base leading-none">
                                  {tx.categoryIcon}
                                </span>
                              ) : (
                                <TypeIcon className="size-4" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {tx.type === "TRANSFER" ? (
                                  <Badge
                                    variant="outline"
                                    className="border-blue-500/30 bg-blue-500/10 text-[11px] text-blue-700 dark:text-blue-400"
                                  >
                                    Transfer
                                  </Badge>
                                ) : (
                                  <span className="truncate text-sm font-medium">
                                    {tx.categoryName || "Uncategorized"}
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-muted-foreground">
                                {tx.note
                                  ? tx.note
                                  : tx.type === "TRANSFER"
                                    ? `${tx.walletName} → ${tx.toWalletName ?? "Wallet"}`
                                    : tx.walletName}
                              </p>
                              <p className="mt-0.5 text-[11px] text-muted-foreground md:hidden">
                                {formatDate(tx.date)}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {tx.type === "TRANSFER" ? (
                            <span className="inline-flex items-center gap-1 text-foreground/90">
                              <span>{tx.walletName}</span>
                              <span className="text-muted-foreground">→</span>
                              <span>{tx.toWalletName ?? "Wallet"}</span>
                            </span>
                          ) : (
                            tx.walletName
                          )}
                        </TableCell>

                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                          {formatDate(tx.date)}
                        </TableCell>

                        <TableCell
                          className={cn(
                            "whitespace-nowrap text-right text-sm font-semibold tabular-nums",
                            style.textClass
                          )}
                        >
                          <div>
                            {style.prefix}
                            {formatIDR(tx.amount)}
                          </div>
                          {tx.currency === "USD" && tx.originalAmount && (
                            <div className="text-[11px] font-normal text-muted-foreground">
                              {formatUSD(toNumber(tx.originalAmount))}
                              {tx.exchangeRate
                                ? ` @ ${formatIDR(tx.exchangeRate)}`
                                : ""}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label="Edit transaction"
                              onClick={() => handleEdit(tx)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label="Delete transaction"
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() => setDeletingTx(tx)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Footer */}
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              {data.page > 1 ? (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={buildTransactionFilterHref(basePath, effectiveFilters, {
                      page: data.page - 1,
                    })}
                    className="gap-1"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span className="hidden sm:inline">Previous</span>
                    <span className="sm:hidden">Prev</span>
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled className="gap-1">
                  <ChevronLeft className="size-3.5" />
                  <span className="hidden sm:inline">Previous</span>
                  <span className="sm:hidden">Prev</span>
                </Button>
              )}

              <p className="text-center tabular-nums">
                <span className="sm:hidden">
                  {data.page} / {data.totalPages} ({data.totalCount})
                </span>
                <span className="hidden sm:inline">
                  Page{" "}
                  <span className="font-medium text-foreground">
                    {data.page}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-foreground">
                    {data.totalPages}
                  </span>{" "}
                  ({data.totalCount}{" "}
                  {data.totalCount === 1 ? "transaction" : "transactions"})
                </span>
              </p>

              {data.page < data.totalPages ? (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={buildTransactionFilterHref(basePath, effectiveFilters, {
                      page: data.page + 1,
                    })}
                    className="gap-1"
                  >
                    Next
                    <ChevronRight className="size-3.5" />
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled className="gap-1">
                  Next
                  <ChevronRight className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => {
          if (!open) setDeletingTx(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the transaction of{" "}
              <span className="font-medium text-foreground">
                {deletingTx ? formatIDR(deletingTx.amount) : ""}
              </span>{" "}
              and automatically restore the affected wallet balance(s).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
