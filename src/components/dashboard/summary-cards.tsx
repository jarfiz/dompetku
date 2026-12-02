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
import { formatIDR } from "@/lib/format";
import type { DashboardSummary } from "@/lib/queries/analytics";

export function SummaryCards({ summary }: { summary: DashboardSummary }) {
  const netPositive = summary.monthlyNet >= 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Total Net Worth */}
        <Card className="border-primary/20 bg-gradient-to-br from-card to-accent/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardDescription className="font-medium">
                Total Net Worth
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                {formatIDR(summary.totalNetWorth)}
              </CardTitle>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Wallet className="size-5" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-muted-foreground">
              Across {summary.walletCount}{" "}
              {summary.walletCount === 1 ? "active wallet" : "active wallets"}
            </span>
            <Badge
              variant="outline"
              className={
                netPositive
                  ? "gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "gap-1 border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
              }
            >
              {netPositive ? (
                <TrendingUp className="size-3" />
              ) : (
                <TrendingDown className="size-3" />
              )}
              <span className="tabular-nums">
                {netPositive ? "+" : ""}
                {formatIDR(summary.monthlyNet)} this mo
              </span>
            </Badge>
          </CardContent>
        </Card>

        {/* Physical Cash */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardDescription className="font-medium">
                Physical Cash
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                {formatIDR(summary.physicalCash)}
              </CardTitle>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Banknote className="size-5" />
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
            <span>Cash on hand</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
              {summary.cashPercentage}% of liquidity
            </span>
          </CardContent>
        </Card>

        {/* Digital Money */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div>
              <CardDescription className="font-medium">
                Digital Money
              </CardDescription>
              <CardTitle className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                {formatIDR(summary.digitalMoney)}
              </CardTitle>
            </div>
            <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Landmark className="size-5" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
            <span className="tabular-nums">
              Bank {formatIDR(summary.bankTotal)} • E-Wallet{" "}
              {formatIDR(summary.eWalletTotal)}
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary.digitalPercentage}%
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Liquidity Split Bar */}
      <Card size="sm">
        <CardContent className="space-y-2 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">Liquidity Split</span>
            <div className="flex items-center gap-4 text-muted-foreground">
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
