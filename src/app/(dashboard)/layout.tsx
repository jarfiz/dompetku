import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { UserNavServer } from "@/components/layout/user-nav-server";
import { TransactionDialogLoader } from "@/components/transactions/transaction-dialog-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell
      userSlot={
        <Suspense
          fallback={<Skeleton className="h-9 w-28 rounded-full" />}
        >
          <UserNavServer />
        </Suspense>
      }
      transactionDialogSlot={
        <Suspense fallback={null}>
          <TransactionDialogLoader />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
