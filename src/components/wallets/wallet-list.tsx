"use client";

import {
  Banknote,
  Landmark,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { deleteWallet } from "@/actions/wallets";
import { ExportExcelButton } from "@/components/export/export-excel-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { WalletDialog } from "@/components/wallets/wallet-dialog";
import type { Wallet, WalletType } from "@/db/schema";
import {
  DEFAULT_IDR_PER_USD,
  formatIDR,
  formatIDRFromUSD,
  formatUSD,
  formatUSDFromIDR,
  toNumber,
} from "@/lib/format";

const WALLET_TYPE_META: Record<
  WalletType,
  {
    label: string;
    icon: typeof Banknote;
    badgeClass: string;
    iconBgClass: string;
  }
> = {
  CASH: {
    label: "Cash",
    icon: Banknote,
    badgeClass:
      "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    iconBgClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  BANK: {
    label: "Bank",
    icon: Landmark,
    badgeClass:
      "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
    iconBgClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  E_WALLET: {
    label: "E-Wallet",
    icon: Smartphone,
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    iconBgClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

export function WalletList({
  wallets,
  idrPerUsd = DEFAULT_IDR_PER_USD,
}: {
  wallets: Wallet[];
  idrPerUsd?: number;
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { totalBalance, cashTotal, digitalTotal } = useMemo(() => {
    let total = 0;
    let cash = 0;
    let digital = 0;
    for (const w of wallets) {
      const rawBal = toNumber(w.balance);
      const bal = w.currency === "USD" ? rawBal * idrPerUsd : rawBal;
      total += bal;
      if (w.type === "CASH") {
        cash += bal;
      } else {
        digital += bal;
      }
    }
    return { totalBalance: total, cashTotal: cash, digitalTotal: digital };
  }, [wallets, idrPerUsd]);

  const handleCreate = () => {
    setEditingWallet(null);
    setDialogOpen(true);
  };

  const handleEdit = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingWallet) return;
    setIsDeleting(true);
    const result = await deleteWallet(deletingWallet.id);
    setIsDeleting(false);

    if (!result.success) {
      toast.error(result.error);
      setDeletingWallet(null);
      return;
    }

    toast.success(`Deleted "${deletingWallet.name}".`);
    setDeletingWallet(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Summary Row */}
      <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          <Card size="sm" className="col-span-2 sm:col-span-1">
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">
                Total Across Wallets
              </CardDescription>
              <CardTitle className="truncate text-lg font-bold tabular-nums sm:text-xl">
                {formatIDR(totalBalance)}
              </CardTitle>
              <p className="text-[11px] font-normal text-muted-foreground tabular-nums">
                {formatUSDFromIDR(totalBalance, idrPerUsd)}
              </p>
            </CardHeader>
          </Card>
          <Card size="sm" className="col-span-1">
            <CardHeader className="pb-1">
              <CardDescription className="truncate text-xs">
                Physical Cash
              </CardDescription>
              <CardTitle className="truncate text-base font-semibold text-amber-600 dark:text-amber-400 tabular-nums sm:text-lg">
                {formatIDR(cashTotal)}
              </CardTitle>
              <p className="truncate text-[11px] font-normal text-muted-foreground/80 tabular-nums">
                {formatUSDFromIDR(cashTotal, idrPerUsd)}
              </p>
            </CardHeader>
          </Card>
          <Card size="sm" className="col-span-1">
            <CardHeader className="pb-1">
              <CardDescription className="truncate text-xs">
                Digital Money
              </CardDescription>
              <CardTitle className="truncate text-base font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums sm:text-lg">
                {formatIDR(digitalTotal)}
              </CardTitle>
              <p className="truncate text-[11px] font-normal text-muted-foreground/80 tabular-nums">
                {formatUSDFromIDR(digitalTotal, idrPerUsd)}
              </p>
            </CardHeader>
          </Card>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <ExportExcelButton
            variant="single"
            scope="wallets"
            label="Export .xlsx"
            size="default"
          />
          <Button onClick={handleCreate} className="gap-2">
            <Plus className="size-4" />
            Add Wallet
          </Button>
        </div>
      </div>

      {/* Wallet Cards */}
      {wallets.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
              <WalletIcon className="size-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">No wallets yet</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Create your first wallet — such as Physical Cash, BCA, or DANA —
              to start tracking real-world balances.
            </p>
            <Button onClick={handleCreate} className="mt-4 gap-2">
              <Plus className="size-4" />
              Create Your First Wallet
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((wallet) => {
            const meta = WALLET_TYPE_META[wallet.type];
            const Icon = meta.icon;

            return (
              <Card
                key={wallet.id}
                className="group transition-shadow hover:shadow-md"
              >
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${meta.iconBgClass}`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base font-semibold">
                        {wallet.name}
                      </CardTitle>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-medium ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </Badge>
                        {wallet.currency === "USD" && (
                          <Badge
                            variant="secondary"
                            className="px-1.5 py-0 text-[10px] font-semibold"
                          >
                            USD
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${wallet.name}`}
                      onClick={() => handleEdit(wallet)}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${wallet.name}`}
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => setDeletingWallet(wallet)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Current Balance</p>
                  <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums">
                    {wallet.currency === "USD"
                      ? formatUSD(toNumber(wallet.balance))
                      : formatIDR(wallet.balance)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                    {wallet.currency === "USD"
                      ? formatIDRFromUSD(wallet.balance, idrPerUsd)
                      : formatUSDFromIDR(wallet.balance, idrPerUsd)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <WalletDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        wallet={editingWallet}
        idrPerUsd={idrPerUsd}
      />

      <AlertDialog
        open={Boolean(deletingWallet)}
        onOpenChange={(open) => {
          if (!open) setDeletingWallet(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete wallet?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deletingWallet?.name}
              </span>
              ? Wallets with existing transactions cannot be deleted until their
              transactions are removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
