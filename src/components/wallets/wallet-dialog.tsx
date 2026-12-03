"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Landmark, Loader2, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { createWallet, updateWallet } from "@/actions/wallets";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Currency, Wallet, WalletType } from "@/db/schema";
import { DEFAULT_IDR_PER_USD, formatIDRFromUSD } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CURRENCIES } from "@/lib/validations/transaction";
import {
  type WalletFormInput,
  walletFormSchema,
} from "@/lib/validations/wallet";

interface WalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallet?: Wallet | null;
  idrPerUsd?: number;
}

const LIQUIDITY_OPTIONS: {
  value: WalletType;
  label: string;
  description: string;
  icon: typeof Banknote;
}[] = [
  {
    value: "CASH",
    label: "Physical Cash",
    description: "Wallet, petty cash, bills on hand",
    icon: Banknote,
  },
  {
    value: "BANK",
    label: "Bank Account",
    description: "BCA, Mandiri, BRI, BNI, etc.",
    icon: Landmark,
  },
  {
    value: "E_WALLET",
    label: "E-Wallet",
    description: "PayPal, DANA, OVO, GoPay",
    icon: Smartphone,
  },
];

export function WalletDialog({
  open,
  onOpenChange,
  wallet,
  idrPerUsd = DEFAULT_IDR_PER_USD,
}: WalletDialogProps) {
  const router = useRouter();
  const isEditing = Boolean(wallet);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<WalletFormInput>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: {
      name: "",
      type: "BANK",
      currency: "IDR",
      balance: "0",
    },
  });

  const watchedCurrency = useWatch({ control, name: "currency" });
  const watchedBalance = useWatch({ control, name: "balance" });

  useEffect(() => {
    if (open) {
      reset({
        name: wallet?.name ?? "",
        type: wallet?.type ?? "BANK",
        currency: wallet?.currency ?? "IDR",
        balance: wallet ? String(Number(wallet.balance)) : "0",
      });
    }
  }, [open, wallet, reset]);

  const onSubmit = async (values: WalletFormInput) => {
    const result =
      isEditing && wallet
        ? await updateWallet(wallet.id, values)
        : await createWallet(values);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(
      isEditing ? "Wallet updated successfully." : "Wallet created successfully."
    );
    onOpenChange(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Wallet" : "Add Wallet"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update your wallet details or adjust its current balance."
              : "Add a real-world funding source and choose its currency."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wallet-name">Wallet Name</Label>
            <Input
              id="wallet-name"
              placeholder="e.g., PayPal, BCA Main, Physical Cash"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wallet-type">Liquidity Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="wallet-type" className="w-full">
                    <SelectValue placeholder="Select liquidity type" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {LIQUIDITY_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <SelectItem key={opt.value} value={opt.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="size-4 text-muted-foreground" />
                            <span>{opt.label}</span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.type && (
              <p className="text-xs text-destructive">{errors.type.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="wallet-balance">
                {isEditing
                  ? `Current Balance (${watchedCurrency})`
                  : `Initial Balance (${watchedCurrency})`}
              </Label>
              <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5">
                {CURRENCIES.map((curr: Currency) => {
                  const active = watchedCurrency === curr;
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() =>
                        setValue("currency", curr, { shouldValidate: true })
                      }
                      className={cn(
                        "rounded px-2 py-0.5 text-[11px] font-semibold transition-colors",
                        active
                          ? "bg-background text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {curr}
                    </button>
                  );
                })}
              </div>
            </div>
            <Input
              id="wallet-balance"
              type="number"
              step="any"
              min="0"
              placeholder={watchedCurrency === "USD" ? "0.00" : "0"}
              aria-invalid={Boolean(errors.balance)}
              {...register("balance")}
            />
            {watchedCurrency === "USD" && (
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {formatIDRFromUSD(watchedBalance, idrPerUsd)} at current rate
              </p>
            )}
            {errors.balance && (
              <p className="text-xs text-destructive">
                {errors.balance.message}
              </p>
            )}
            {errors.currency && (
              <p className="text-xs text-destructive">
                {errors.currency.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Wallet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
