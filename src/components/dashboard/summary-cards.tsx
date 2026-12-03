import {
  Banknote,
  Landmark,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DEFAULT_IDR_PER_USD,
  formatIDR,
  formatUSDFromIDR,
} from "@/lib/format";
import type { DashboardSummary } from "@/lib/queries/analytics";

export function SummaryCards({
  summary,
  idrPerUsd = DEFAULT_IDR_PER_USD,
}: {
  summary: DashboardSummary;
  idrPerUsd?: number;
}) {
  const netPositive = summary.monthlyNet >= 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {/* Total Net Worth — full width hero on mobile, 1/3 on md+ */}
        <Card className="col-span-2 border-primary/20 bg-gradient-to-br from-card to-accent/20 md:col-span-1">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
            <div className="min-w-0">
              <CardDescription className="text-xs font-medium sm:text-sm">
                Total Net Worth
              </CardDescription>
              <CardTitle className="mt-1 truncate text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                {formatIDR(summary.totalNetWorth)}
              </CardTitle>
              <p className="mt-0.5 text-xs font-normal text-muted-foreground tabular-nums">
                {formatUSDFromIDR(summary.totalNetWorth, idrPerUsd)}
              </p>
            </div>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary sm:size-10">
              <Wallet className="size-4 sm:size-5" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-muted-foreground">
              {summary.walletCount}{" "}
              {summary.walletCount === 1 ? "active wallet" : "active wallets"}
            </span>
            <Badge
              variant="outline"
              className={
                netPositive
                  ? "gap-1 border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-400"
                  : "gap-1 border-rose-500/30 bg-rose-500/10 text-[11px] text-rose-700 dark:text-rose-400"
              }
            >
              {netPositive ? (
                <TrendingUp className="size-3" />
              ) : (
                <TrendingDown className="size-3" />
              )}
              <span className="tabular-nums">
                {netPositive ? "+" : ""}
                {formatIDR(summary.monthlyNet)} mo
              </span>
            </Badge>
          </CardContent>
        </Card>

        {/* Physical Cash — side-by-side with Digital Money on mobile */}
        <Card className="col-span-1">
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-1.5 sm:pb-2">
            <div className="min-w-0">
              <CardDescription className="truncate text-xs font-medium sm:text-sm">
                Physical Cash
              </CardDescription>
              <CardTitle className="mt-1 truncate text-base font-bold tracking-tight tabular-nums sm:text-xl md:text-2xl">
                {formatIDR(summary.physicalCash)}
              </CardTitle>
              <p className="mt-0.5 truncate text-[11px] font-normal text-muted-foreground/80 tabular-nums">
                {formatUSDFromIDR(summary.physicalCash, idrPerUsd)}
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 sm:size-10 sm:rounded-xl">
              <Banknote className="size-4 sm:size-5" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-0.5 pt-1 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:text-xs">
            <span>Cash on hand</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
              {summary.cashPercentage}% share
            </span>
          </CardContent>
        </Card>

        {/* Digital Money — side-by-side with Physical Cash on mobile */}
        <Card className="col-span-1">
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-1.5 sm:pb-2">
            <div className="min-w-0">
              <CardDescription className="truncate text-xs font-medium sm:text-sm">
                Digital Money
              </CardDescription>
              <CardTitle className="mt-1 truncate text-base font-bold tracking-tight tabular-nums sm:text-xl md:text-2xl">
                {formatIDR(summary.digitalMoney)}
              </CardTitle>
              <p className="mt-0.5 truncate text-[11px] font-normal text-muted-foreground/80 tabular-nums">
                {formatUSDFromIDR(summary.digitalMoney, idrPerUsd)}
              </p>
            </div>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 sm:size-10 sm:rounded-xl">
              <Landmark className="size-4 sm:size-5" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-0.5 pt-1 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:text-xs">
            <span className="truncate tabular-nums">
              Bank {formatIDR(summary.bankTotal)} • E-Wallet{" "}
              {formatIDR(summary.eWalletTotal)}
            </span>
            <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary.digitalPercentage}% share
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Liquidity Split Bar */}
      <Card size="sm">
        <CardContent className="space-y-2 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">Liquidity Split</span>
            <div className="flex items-center gap-3 text-muted-foreground sm:gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-amber-500" />
                Cash ({summary.cashPercentage}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Digital ({summary.digitalPercentage}%)
              </span>
            </div>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
            {summary.cashPercentage > 0 && (
              <div
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${summary.cashPercentage}%` }}
              />
            )}
            {summary.digitalPercentage > 0 && (
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${summary.digitalPercentage}%` }}
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
