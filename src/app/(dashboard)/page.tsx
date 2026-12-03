import { Banknote, Landmark, Smartphone, Wallet } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CashFlowChart } from "@/components/dashboard/cash-flow-chart";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { RecentActivityTable } from "@/components/transactions/recent-activity-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TransactionType, WalletType } from "@/db/schema";
import {
  formatIDR,
  formatIDRFromUSD,
  formatUSD,
  formatUSDFromIDR,
  toNumber,
} from "@/lib/format";
import {
  getDashboardSummary,
  getMonthlyCashFlow,
} from "@/lib/queries/analytics";
import { getUsdIdrRate } from "@/lib/queries/exchange-rate";
import { getPaginatedTransactions } from "@/lib/queries/transactions";
import { getUserWallets } from "@/lib/queries/wallets";
import { requireSession } from "@/lib/session";

type SearchParamsPromise = Promise<{
  page?: string;
  type?: string;
}>;

const WALLET_BADGE: Record<
  WalletType,
  { label: string; icon: typeof Banknote; className: string }
> = {
  CASH: {
    label: "Cash",
    icon: Banknote,
    className: "text-amber-600 dark:text-amber-400",
  },
  BANK: {
    label: "Bank",
    icon: Landmark,
    className: "text-blue-600 dark:text-blue-400",
  },
  E_WALLET: {
    label: "E-Wallet",
    icon: Smartphone,
    className: "text-emerald-600 dark:text-emerald-400",
  },
};

function parseTypeFilter(raw?: string): TransactionType | "ALL" {
  if (raw === "INCOME" || raw === "EXPENSE" || raw === "TRANSFER") {
    return raw;
  }
  return "ALL";
}

function parsePageNumber(raw?: string): number {
  const num = Number.parseInt(raw ?? "1", 10);
  return Number.isFinite(num) && num >= 1 ? num : 1;
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const activeType = parseTypeFilter(resolvedParams.type);
  const page = parsePageNumber(resolvedParams.page);

  const [summary, cashFlow, wallets, recentTransactions, idrPerUsd] =
    await Promise.all([
      getDashboardSummary(session.user.id),
      getMonthlyCashFlow(session.user.id, 6),
      getUserWallets(session.user.id),
      getPaginatedTransactions(session.user.id, {
        page,
        pageSize: 8,
        type: activeType,
      }),
      getUsdIdrRate(),
    ]);

  const topWallets = wallets.slice(0, 5);

  return (
    <div className="space-y-6">
      <SummaryCards summary={summary} idrPerUsd={idrPerUsd} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CashFlowChart data={cashFlow} />
        </div>

        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Wallets</CardTitle>
              <CardDescription>Active funding sources</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/wallets">Manage all</Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1">
            {topWallets.length === 0 ? (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border p-4 text-center">
                <Wallet className="mb-2 size-6 text-muted-foreground" />
                <p className="text-sm font-medium">No wallets added</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add Cash, Bank, or E-Wallet accounts to track balances.
                </p>
                <Button size="sm" className="mt-3" asChild>
                  <Link href="/wallets">Add Wallet</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {topWallets.map((w) => {
                  const meta = WALLET_BADGE[w.type];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon className={`size-4 shrink-0 ${meta.className}`} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {w.name}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1">
                            <Badge
                              variant="secondary"
                              className="px-1.5 py-0 text-[10px]"
                            >
                              {meta.label}
                            </Badge>
                            {w.currency === "USD" && (
                              <Badge
                                variant="outline"
                                className="px-1.5 py-0 text-[10px] font-semibold"
                              >
                                USD
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="block text-sm font-semibold tabular-nums">
                          {w.currency === "USD"
                            ? formatUSD(toNumber(w.balance))
                            : formatIDR(w.balance)}
                        </span>
                        <span className="block text-[11px] text-muted-foreground tabular-nums">
                          {w.currency === "USD"
                            ? formatIDRFromUSD(w.balance, idrPerUsd)
                            : formatUSDFromIDR(w.balance, idrPerUsd)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {wallets.length > 5 && (
                  <p className="pt-1 text-center text-xs text-muted-foreground">
                    +{wallets.length - 5} more{" "}
                    {wallets.length - 5 === 1 ? "wallet" : "wallets"}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <RecentActivityTable
        data={recentTransactions}
        basePath="/"
        activeType={activeType}
        title="Recent Activity"
        description="Your latest income, expenses, and transfers."
        viewAllHref="/transactions"
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
      <Skeleton className="h-14 rounded-xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Financial Overview
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Real-time net worth, liquidity split, and monthly cash flow.
        </p>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
