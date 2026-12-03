import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { WalletList } from "@/components/wallets/wallet-list";
import { getUsdIdrRate } from "@/lib/queries/exchange-rate";
import { getUserWallets } from "@/lib/queries/wallets";
import { requireSession } from "@/lib/session";

async function WalletsContent() {
  const session = await requireSession();
  const [wallets, idrPerUsd] = await Promise.all([
    getUserWallets(session.user.id),
    getUsdIdrRate(),
  ]);
  return <WalletList wallets={wallets} idrPerUsd={idrPerUsd} />;
}

function WalletsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
    </div>
  );
}

export default function WalletsPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          Wallets
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Manage your physical cash, bank accounts, and e-wallets.
        </p>
      </div>
      <Suspense fallback={<WalletsSkeleton />}>
        <WalletsContent />
      </Suspense>
    </div>
  );
}
