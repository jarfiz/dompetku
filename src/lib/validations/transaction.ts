import { z } from "zod";

export const TRANSACTION_TYPES = ["INCOME", "EXPENSE", "TRANSFER"] as const;
export const CURRENCIES = ["IDR", "USD"] as const;

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const transactionFormSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES, {
      message: "Please select a transaction type.",
    }),
    currency: z.enum(CURRENCIES, {
      message: "Please select a currency.",
    }),
    amount: z
      .string()
      .trim()
      .min(1, "Amount is required.")
      .refine((val) => {
        const num = Number(val);
        return Number.isFinite(num) && num > 0;
      }, "Amount must be greater than 0.")
      .refine((val) => {
        const num = Number(val);
        return num <= 999_999_999_999.99;
      }, "Amount exceeds the maximum supported value."),
    exchangeRate: z.string().trim().optional().nullable(),
    walletId: z
      .string()
      .trim()
      .regex(uuidRegex, "Please select a valid wallet."),
    toWalletId: z.string().trim().optional().nullable(),
    categoryId: z.string().trim().optional().nullable(),
    date: z
      .string()
      .trim()
      .min(1, "Date is required.")
      .refine(
        (val) => !Number.isNaN(new Date(val).getTime()),
        "Please enter a valid date."
      ),
    note: z
      .string()
      .max(500, "Note must be at most 500 characters.")
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.currency === "USD") {
      const rate = Number(data.exchangeRate);
      if (!data.exchangeRate || !Number.isFinite(rate) || rate <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["exchangeRate"],
          message: "Exchange rate must be greater than 0.",
        });
      } else if (rate > 1_000_000) {
        ctx.addIssue({
          code: "custom",
          path: ["exchangeRate"],
          message: "Exchange rate exceeds the maximum supported value.",
        });
      } else {
        const converted = Number(data.amount) * rate;
        if (!Number.isFinite(converted) || converted > 999_999_999_999.99) {
          ctx.addIssue({
            code: "custom",
            path: ["amount"],
            message: "Converted IDR amount exceeds the maximum supported value.",
          });
        }
      }
    }

    if (data.type === "TRANSFER") {
      if (!data.toWalletId || !uuidRegex.test(data.toWalletId)) {
        ctx.addIssue({
          code: "custom",
          path: ["toWalletId"],
          message: "Please select a destination wallet.",
        });
      } else if (data.toWalletId === data.walletId) {
        ctx.addIssue({
          code: "custom",
          path: ["toWalletId"],
          message: "Destination wallet must differ from source wallet.",
        });
      }
    } else {
      if (!data.categoryId || !uuidRegex.test(data.categoryId)) {
        ctx.addIssue({
          code: "custom",
          path: ["categoryId"],
          message: "Please select a category.",
        });
      }
    }
  });

export type TransactionFormInput = z.infer<typeof transactionFormSchema>;
