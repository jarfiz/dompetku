import { z } from "zod";
import { CURRENCIES } from "@/lib/validations/transaction";

export const WALLET_TYPES = ["CASH", "BANK", "E_WALLET"] as const;

export const walletFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Wallet name is required.")
    .max(50, "Wallet name must be at most 50 characters."),
  type: z.enum(WALLET_TYPES, {
    message: "Please select a liquidity type.",
  }),
  currency: z.enum(CURRENCIES, {
    message: "Please select a currency.",
  }),
  balance: z
    .string()
    .trim()
    .min(1, "Balance is required.")
    .refine((val) => {
      const num = Number(val);
      return Number.isFinite(num) && num >= 0;
    }, "Balance must be a valid non-negative number.")
    .refine((val) => {
      const num = Number(val);
      return num <= 999_999_999_999.99;
    }, "Balance exceeds the maximum supported amount."),
});

export type WalletFormInput = z.infer<typeof walletFormSchema>;

export function toNumericString(value: string | number): string {
  const num = typeof value === "number" ? value : Number(value);
  return (Math.round(num * 100) / 100).toFixed(2);
}
