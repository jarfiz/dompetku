import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/session";

async function DashboardWelcome() {
  const session = await requireSession();

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">
        Welcome back, {session.user.name}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your dashboard analytics and recent activity feed will appear here.
      </p>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Financial Overview</h1>
        <p className="text-sm text-muted-foreground">
          Monitor your net worth, liquidity split, and monthly cash flow.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-32 w-full rounded-xl" />}>
        <DashboardWelcome />
      </Suspense>
    </div>
  );
}
