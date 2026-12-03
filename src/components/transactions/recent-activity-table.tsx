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
import { formatDate, formatIDR } from "@/lib/format";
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
  const { openTransactionModal } = useUIStore();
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
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showFilters && (
            <div className="flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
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
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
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
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-12 text-center">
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
            <div className="rounded-lg border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activity</TableHead>
                    <TableHead className="hidden sm:table-cell">Wallet</TableHead>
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
                                    className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400 text-[11px]"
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
                                {formatDate(tx.date)} •{" "}
                                {tx.type === "TRANSFER"
                                  ? `${tx.walletName} → ${tx.toWalletName ?? "Wallet"}`
                                  : tx.walletName}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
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

                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground whitespace-nowrap">
                          {formatDate(tx.date)}
                        </TableCell>

                        <TableCell
                          className={cn(
                            "text-right text-sm font-semibold tabular-nums whitespace-nowrap",
                            style.textClass
                          )}
                        >
                          {style.prefix}
                          {formatIDR(tx.amount)}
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
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
              <p>
                Page <span className="font-medium text-foreground">{data.page}</span>{" "}
                of{" "}
                <span className="font-medium text-foreground">
                  {data.totalPages}
                </span>{" "}
                ({data.totalCount}{" "}
                {data.totalCount === 1 ? "transaction" : "transactions"})
              </p>

              <div className="flex items-center gap-2">
                {data.page > 1 ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link
                      href={buildTransactionFilterHref(basePath, effectiveFilters, {
                        page: data.page - 1,
                      })}
                      className="gap-1"
                    >
                      <ChevronLeft className="size-3.5" />
                      Previous
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" disabled className="gap-1">
                    <ChevronLeft className="size-3.5" />
                    Previous
                  </Button>
                )}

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
