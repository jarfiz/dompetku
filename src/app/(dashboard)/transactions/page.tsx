import { Suspense } from "react";
import { RecentActivityTable } from "@/components/transactions/recent-activity-table";
import { Skeleton } from "@/components/ui/skeleton";
import type { TransactionType } from "@/db/schema";
import { getPaginatedTransactions } from "@/lib/queries/transactions";
import { requireSession } from "@/lib/session";

type SearchParamsPromise = Promise<{
  page?: string;
  type?: string;
}>;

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

async function TransactionsContent({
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

  const data = await getPaginatedTransactions(session.user.id, {
    page,
    pageSize: 12,
    type: activeType,
  });

  return (
    <RecentActivityTable
      data={data}
      basePath="/transactions"
      activeType={activeType}
      title="Transaction History"
      description="Chronological log of all income, expenses, and inter-wallet transfers."
    />
  );
}

function TransactionsSkeleton() {
  return <Skeleton className="h-96 w-full rounded-xl" />;
}

export default function TransactionsPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
        <p className="text-sm text-muted-foreground">
          Review, filter, edit, or delete your recorded financial activity.
        </p>
      </div>
      <Suspense fallback={<TransactionsSkeleton />}>
        <TransactionsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
