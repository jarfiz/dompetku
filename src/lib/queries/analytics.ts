import "server-only";
import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { toNumber } from "@/lib/format";
import { getUsdIdrRate } from "@/lib/queries/exchange-rate";
import { getUserWallets } from "@/lib/queries/wallets";

export interface DashboardSummary {
  totalNetWorth: number;
  physicalCash: number;
  bankTotal: number;
  eWalletTotal: number;
  digitalMoney: number;
  cashPercentage: number;
  digitalPercentage: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlyNet: number;
  walletCount: number;
}

export interface MonthlyCashFlowPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

const monthLabelFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
});

function toMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export async function getDashboardSummary(
  userId: string
): Promise<DashboardSummary> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const nextMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1,
    0,
    0,
    0,
    0
  );

  const [allWallets, monthlyAgg, idrPerUsd] = await Promise.all([
    getUserWallets(userId),
    db
      .select({
        type: transactions.type,
        total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          inArray(transactions.type, ["INCOME", "EXPENSE"]),
          gte(transactions.date, monthStart),
          lt(transactions.date, nextMonthStart)
        )
      )
      .groupBy(transactions.type),
    getUsdIdrRate(),
  ]);

  const userWallets = allWallets.filter((w) => w.isActive);

  let physicalCash = 0;
  let bankTotal = 0;
  let eWalletTotal = 0;

  for (const w of userWallets) {
    const rawBal = toNumber(w.balance);
    const bal = w.currency === "USD" ? rawBal * idrPerUsd : rawBal;
    if (w.type === "CASH") {
      physicalCash += bal;
    } else if (w.type === "BANK") {
      bankTotal += bal;
    } else {
      eWalletTotal += bal;
    }
  }

  const digitalMoney = bankTotal + eWalletTotal;
  const totalNetWorth = physicalCash + digitalMoney;
  const positiveTotal = Math.max(0, physicalCash) + Math.max(0, digitalMoney);

  const cashPercentage =
    positiveTotal > 0
      ? Math.round((Math.max(0, physicalCash) / positiveTotal) * 100)
      : 0;
  const digitalPercentage =
    positiveTotal > 0 ? Math.max(0, 100 - cashPercentage) : 0;

  let monthlyIncome = 0;
  let monthlyExpense = 0;

  for (const row of monthlyAgg) {
    const amt = toNumber(row.total);
    if (row.type === "INCOME") {
      monthlyIncome = amt;
    } else if (row.type === "EXPENSE") {
      monthlyExpense = amt;
    }
  }

  return {
    totalNetWorth,
    physicalCash,
    bankTotal,
    eWalletTotal,
    digitalMoney,
    cashPercentage,
    digitalPercentage,
    monthlyIncome,
    monthlyExpense,
    monthlyNet: monthlyIncome - monthlyExpense,
    walletCount: userWallets.length,
  };
}

export async function getMonthlyCashFlow(
  userId: string,
  months = 6
): Promise<MonthlyCashFlowPoint[]> {
  const safeMonths = Math.max(1, Math.min(months, 12));
  const now = new Date();
  const startMonth = new Date(
    now.getFullYear(),
    now.getMonth() - (safeMonths - 1),
    1,
    0,
    0,
    0,
    0
  );
  const endMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1,
    0,
    0,
    0,
    0
  );

  // Build ordered buckets for the requested month window
  const buckets = new Map<string, MonthlyCashFlowPoint>();
  for (let i = safeMonths - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = toMonthKey(d);
    buckets.set(key, {
      monthKey: key,
      label: monthLabelFormatter.format(d),
      income: 0,
      expense: 0,
      net: 0,
    });
  }

  const monthExpr = sql<string>`to_char(${transactions.date}, 'YYYY-MM')`;

  const rows = await db
    .select({
      monthKey: monthExpr,
      type: transactions.type,
      total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        inArray(transactions.type, ["INCOME", "EXPENSE"]),
        gte(transactions.date, startMonth),
        lt(transactions.date, endMonth)
      )
    )
    .groupBy(monthExpr, transactions.type);

  for (const row of rows) {
    const bucket = buckets.get(row.monthKey);
    if (!bucket) continue;

    const amt = toNumber(row.total);
    if (row.type === "INCOME") {
      bucket.income = amt;
    } else if (row.type === "EXPENSE") {
      bucket.expense = amt;
    }
    bucket.net = bucket.income - bucket.expense;
  }

  return Array.from(buckets.values());
}
