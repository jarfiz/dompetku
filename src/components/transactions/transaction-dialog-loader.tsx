import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { getUserCategories } from "@/lib/queries/categories";
import { getUsdIdrRate } from "@/lib/queries/exchange-rate";
import { getUserWallets } from "@/lib/queries/wallets";
import { requireSession } from "@/lib/session";

export async function TransactionDialogLoader() {
  const session = await requireSession();
  const [wallets, categories, idrPerUsd] = await Promise.all([
    getUserWallets(session.user.id),
    getUserCategories(session.user.id),
    getUsdIdrRate(),
  ]);

  return (
    <TransactionDialog
      wallets={wallets}
      categories={categories}
      idrPerUsd={idrPerUsd}
    />
  );
}
