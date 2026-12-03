"use client";

import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  FilterX,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category, Wallet } from "@/db/schema";
import {
  buildTransactionFilterHref,
  countActiveFilters,
  type TransactionFilters,
  type TransactionSortOption,
  type TransactionTypeFilter,
} from "@/lib/filters/transactions";
import { formatIDR, toDateInputValue } from "@/lib/format";
import type { FilteredTransactionSummary } from "@/lib/queries/transactions";
import { cn } from "@/lib/utils";

interface TransactionFiltersBarProps {
  filters: TransactionFilters;
  wallets: Wallet[];
  categories: Category[];
  summary: FilteredTransactionSummary;
  totalCount: number;
}

const SORT_LABELS: Record<TransactionSortOption, string> = {
  date_desc: "Newest first",
  date_asc: "Oldest first",
  amount_desc: "Highest amount",
  amount_asc: "Lowest amount",
};

function getPresetRange(
  preset: "all" | "today" | "7d" | "month" | "30d"
): { dateFrom?: string; dateTo?: string } {
  if (preset === "all") return { dateFrom: undefined, dateTo: undefined };

  const now = new Date();
  const today = toDateInputValue(now);

  if (preset === "today") {
    return { dateFrom: today, dateTo: today };
  }
  if (preset === "7d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { dateFrom: toDateInputValue(start), dateTo: today };
  }
  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { dateFrom: toDateInputValue(start), dateTo: today };
  }
  const start = new Date(now);
  start.setDate(start.getDate() - 29);
  return { dateFrom: toDateInputValue(start), dateTo: today };
}

export function TransactionFiltersBar(props: TransactionFiltersBarProps) {
  const filterKey = JSON.stringify({
    q: props.filters.q ?? "",
    dateFrom: props.filters.dateFrom ?? "",
    dateTo: props.filters.dateTo ?? "",
    minAmount: props.filters.minAmount ?? "",
    maxAmount: props.filters.maxAmount ?? "",
    type: props.filters.type,
    walletId: props.filters.walletId ?? "",
    categoryId: props.filters.categoryId ?? "",
    sort: props.filters.sort,
  });

  return <TransactionFiltersBarInner key={filterKey} {...props} />;
}

function TransactionFiltersBarInner({
  filters,
  wallets,
  categories,
  summary,
  totalCount,
}: TransactionFiltersBarProps) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(filters.q ?? "");
  const [dateFrom, setDateFrom] = useState(filters.dateFrom ?? "");
  const [dateTo, setDateTo] = useState(filters.dateTo ?? "");
  const [minAmount, setMinAmount] = useState(filters.minAmount ?? "");
  const [maxAmount, setMaxAmount] = useState(filters.maxAmount ?? "");
  const [showMobileAdvanced, setShowMobileAdvanced] = useState(false);

  const navigateWith = (overrides: Partial<TransactionFilters>) => {
    const href = buildTransactionFilterHref("/transactions", filters, {
      ...overrides,
      page: 1,
    });
    router.push(href);
  };

  const handleApplyInputs = (e?: React.FormEvent) => {
    e?.preventDefault();
    navigateWith({
      q: searchText.trim() || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      minAmount: minAmount.trim() || undefined,
      maxAmount: maxAmount.trim() || undefined,
    });
  };

  const handleResetAll = () => {
    router.push("/transactions");
  };

  const availableCategories =
    filters.type === "INCOME" || filters.type === "EXPENSE"
      ? categories.filter((c) => c.type === filters.type)
      : categories;

  const activeCount = countActiveFilters(filters);
  const selectedWallet = wallets.find((w) => w.id === filters.walletId);
  const selectedCategory = categories.find((c) => c.id === filters.categoryId);

  const presets: {
    key: "all" | "today" | "7d" | "month" | "30d";
    label: string;
  }[] = [
    { key: "all", label: "All Time" },
    { key: "today", label: "Today" },
    { key: "7d", label: "7 Days" },
    { key: "month", label: "This Month" },
    { key: "30d", label: "30 Days" },
  ];

  const isPresetActive = (key: "all" | "today" | "7d" | "month" | "30d") => {
    const range = getPresetRange(key);
    return (
      (filters.dateFrom ?? undefined) === range.dateFrom &&
      (filters.dateTo ?? undefined) === range.dateTo
    );
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:space-y-4 sm:p-5">
          {/* Top Row: Search + Controls */}
          <form
            onSubmit={handleApplyInputs}
            className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search note, wallet, or category..."
                className="pl-8 pr-8"
                aria-label="Search transactions"
              />
              {searchText && (
                <button
                  type="button"
                  aria-label="Clear search text"
                  onClick={() => {
                    setSearchText("");
                    if (filters.q) {
                      navigateWith({ q: undefined });
                    }
                  }}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Mobile: Filters Toggle + Sort side-by-side */}
            <div className="grid grid-cols-2 gap-2 md:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 justify-between gap-1.5"
                onClick={() => setShowMobileAdvanced((prev) => !prev)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                  <span>Filters</span>
                  {activeCount > 0 && (
                    <Badge
                      variant="secondary"
                      className="px-1.5 py-0 text-[10px]"
                    >
                      {activeCount}
                    </Badge>
                  )}
                </span>
                {showMobileAdvanced ? (
                  <ChevronUp className="size-3.5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-3.5 text-muted-foreground" />
                )}
              </Button>

              <Select
                value={filters.sort}
                onValueChange={(val) =>
                  navigateWith({ sort: val as TransactionSortOption })
                }
              >
                <SelectTrigger className="w-full" aria-label="Sort by">
                  <ArrowUpDown className="size-3.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  {(Object.keys(SORT_LABELS) as TransactionSortOption[]).map(
                    (key) => (
                      <SelectItem key={key} value={key}>
                        {SORT_LABELS[key]}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Horizontal scrollable Quick Date Presets + Desktop Sort */}
            <div className="flex items-center gap-2">
              <div className="flex w-full items-center overflow-x-auto no-scrollbar rounded-lg border border-border bg-muted/40 p-0.5 lg:w-auto">
                {presets.map((preset) => {
                  const active = isPresetActive(preset.key);
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => navigateWith(getPresetRange(preset.key))}
                      className={cn(
                        "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="hidden md:block">
                <Select
                  value={filters.sort}
                  onValueChange={(val) =>
                    navigateWith({ sort: val as TransactionSortOption })
                  }
                >
                  <SelectTrigger className="w-[168px]" aria-label="Sort by">
                    <ArrowUpDown className="size-3.5 text-muted-foreground" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {(Object.keys(SORT_LABELS) as TransactionSortOption[]).map(
                      (key) => (
                        <SelectItem key={key} value={key}>
                          {SORT_LABELS[key]}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </form>

          {/* Advanced Filter Grid — collapsible on mobile, always shown on md+ */}
          <div
            className={cn(
              "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6",
              showMobileAdvanced ? "grid" : "hidden md:grid"
            )}
          >
            {/* Type */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Type</Label>
              <Select
                value={filters.type}
                onValueChange={(val) => {
                  const nextType = val as TransactionTypeFilter;
                  navigateWith({
                    type: nextType,
                    categoryId:
                      nextType === "TRANSFER" ? undefined : filters.categoryId,
                  });
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="EXPENSE">Expense</SelectItem>
                  <SelectItem value="INCOME">Income</SelectItem>
                  <SelectItem value="TRANSFER">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Wallet */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Wallet</Label>
              <Select
                value={filters.walletId ?? "ALL"}
                onValueChange={(val) =>
                  navigateWith({ walletId: val === "ALL" ? undefined : val })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Wallets" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="ALL">All Wallets</SelectItem>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Category */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Category</Label>
              <Select
                value={filters.categoryId ?? "ALL"}
                disabled={filters.type === "TRANSFER"}
                onValueChange={(val) =>
                  navigateWith({ categoryId: val === "ALL" ? undefined : val })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      filters.type === "TRANSFER"
                        ? "N/A for transfers"
                        : "All Categories"
                    }
                  />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="ALL">All Categories</SelectItem>
                  {availableCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      <span>
                        {cat.icon} {cat.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date From */}
            <div className="space-y-1">
              <Label
                htmlFor="filter-date-from"
                className="text-xs text-muted-foreground"
              >
                From Date
              </Label>
              <Input
                id="filter-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            {/* Date To */}
            <div className="space-y-1">
              <Label
                htmlFor="filter-date-to"
                className="text-xs text-muted-foreground"
              >
                To Date
              </Label>
              <Input
                id="filter-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>

            {/* Amount Range */}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">
                Amount (IDR)
              </Label>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min="0"
                  placeholder="Min"
                  aria-label="Minimum amount"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleApplyInputs();
                  }}
                />
                <span className="text-xs text-muted-foreground">–</span>
                <Input
                  type="number"
                  min="0"
                  placeholder="Max"
                  aria-label="Maximum amount"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleApplyInputs();
                  }}
                />
              </div>
            </div>
          </div>

          {/* Active Filter Chips + Apply / Reset */}
          {(activeCount > 0 || showMobileAdvanced) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {filters.q && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>Search: &ldquo;{filters.q}&rdquo;</span>
                    <button
                      type="button"
                      aria-label="Remove search filter"
                      onClick={() => navigateWith({ q: undefined })}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {filters.type !== "ALL" && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>Type: {filters.type}</span>
                    <button
                      type="button"
                      aria-label="Remove type filter"
                      onClick={() => navigateWith({ type: "ALL" })}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {selectedWallet && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>Wallet: {selectedWallet.name}</span>
                    <button
                      type="button"
                      aria-label="Remove wallet filter"
                      onClick={() => navigateWith({ walletId: undefined })}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {selectedCategory && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>
                      Category: {selectedCategory.icon} {selectedCategory.name}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove category filter"
                      onClick={() => navigateWith({ categoryId: undefined })}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {(filters.dateFrom || filters.dateTo) && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>
                      Date: {filters.dateFrom || "..."} →{" "}
                      {filters.dateTo || "..."}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove date filter"
                      onClick={() =>
                        navigateWith({ dateFrom: undefined, dateTo: undefined })
                      }
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {(filters.minAmount || filters.maxAmount) && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>
                      Amount:{" "}
                      {filters.minAmount ? formatIDR(filters.minAmount) : "0"} –{" "}
                      {filters.maxAmount ? formatIDR(filters.maxAmount) : "∞"}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove amount filter"
                      onClick={() =>
                        navigateWith({
                          minAmount: undefined,
                          maxAmount: undefined,
                        })
                      }
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
                {filters.sort !== "date_desc" && (
                  <Badge variant="secondary" className="gap-1 pr-1">
                    <span>Sort: {SORT_LABELS[filters.sort]}</span>
                    <button
                      type="button"
                      aria-label="Reset sort"
                      onClick={() => navigateWith({ sort: "date_desc" })}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {activeCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-muted-foreground"
                    onClick={handleResetAll}
                  >
                    <FilterX className="size-3.5" />
                    Clear all
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => handleApplyInputs()}
                >
                  <RotateCcw className="size-3.5" />
                  Apply
                </Button>
              </div>
            </div>
          )}

          {/* Desktop Apply button when no active filters yet */}
          {activeCount === 0 && !showMobileAdvanced && (
            <div className="hidden items-center justify-between pt-0.5 md:flex">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <SlidersHorizontal className="size-3.5" />
                Showing all transactions
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="gap-1.5"
                onClick={() => handleApplyInputs()}
              >
                <RotateCcw className="size-3.5" />
                Apply Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <Card size="sm">
          <CardContent className="px-3 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Matching Results
            </p>
            <p className="mt-0.5 truncate text-sm font-bold tabular-nums sm:text-base">
              {totalCount} {totalCount === 1 ? "item" : "items"}
            </p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="px-3 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Filtered Income
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums sm:text-base">
              +{formatIDR(summary.totalIncome)}
            </p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="px-3 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Filtered Expense
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums sm:text-base">
              -{formatIDR(summary.totalExpense)}
            </p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="px-3 py-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Net Cash Flow
            </p>
            <p
              className={cn(
                "mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base",
                summary.net >= 0
                  ? "text-foreground"
                  : "text-rose-600 dark:text-rose-400"
              )}
            >
              {summary.net > 0 ? "+" : ""}
              {formatIDR(summary.net)}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
