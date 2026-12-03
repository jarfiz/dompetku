import { Suspense } from "react";
import { RecentActivityTable } from "@/components/transactions/recent-activity-table";
import { TransactionFiltersBar } from "@/components/transactions/transaction-filters-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { parseTransactionFilters } from "@/lib/filters/transactions";
import { getUserCategories } from "@/lib/queries/categories";
import { getPaginatedTransactions } from "@/lib/queries/transactions";
import { getUserWallets } from "@/lib/queries/wallets";
import { requireSession } from "@/lib/session";

type SearchParamsPromise = Promise<{
  page?: string;
  type?: string;
  walletId?: string;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: string;
  maxAmount?: string;
  q?: string;
  sort?: string;
}>;

async function TransactionsContent({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const [session, resolvedParams] = await Promise.all([
    requireSession(),
    searchParams,
  ]);

  const filters = parseTransactionFilters(resolvedParams);

  const [data, wallets, categories] = await Promise.all([
    getPaginatedTransactions(session.user.id, {
      ...filters,
      pageSize: 12,
    }),
    getUserWallets(session.user.id),
    getUserCategories(session.user.id),
  ]);

  return (
    <div className="space-y-4">
      <TransactionFiltersBar
        filters={filters}
        wallets={wallets}
        categories={categories}
        summary={data.summary}
        totalCount={data.totalCount}
      />

      <RecentActivityTable
        data={data}
        basePath="/transactions"
        activeType={filters.type}
        filters={filters}
        showFilters={false}
        showExport={true}
        title="Transaction History"
        description="Chronological log matching your selected filters."
      />
    </div>
  );
}

function TransactionsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-44 w-full rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
      <Skeleton className="h-96 w-full rounded-xl" />
    </div>
  );
}

export default function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Transactions
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Filter by wallet, category, date range, amount, or keyword to inspect
          your financial activity.
        </p>
      </div>
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
