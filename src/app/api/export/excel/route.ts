import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { TransactionType } from "@/db/schema";
import { buildExcelWorkbookBuffer, type ExportScope } from "@/lib/export/excel";
import { toDateInputValue } from "@/lib/format";
import {
  getDashboardSummary,
  getMonthlyCashFlow,
} from "@/lib/queries/analytics";
import { getUserCategories } from "@/lib/queries/categories";
import { getAllTransactionsForExport } from "@/lib/queries/transactions";
import { getUserWallets } from "@/lib/queries/wallets";
import { getSession } from "@/lib/session";

function parseScope(raw: string | null): ExportScope {
  if (
    raw === "all" ||
    raw === "transactions" ||
    raw === "wallets" ||
    raw === "categories"
  ) {
    return raw;
  }
  return "all";
}

function parseTransactionType(raw: string | null): TransactionType | "ALL" {
  if (raw === "INCOME" || raw === "EXPENSE" || raw === "TRANSFER") {
    return raw;
  }
  return "ALL";
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const scope = parseScope(searchParams.get("scope"));
  const txType = parseTransactionType(searchParams.get("type"));
  const userId = session.user.id;

  const [summary, cashFlow, transactions, wallets, categories] =
    await Promise.all([
      scope === "all" ? getDashboardSummary(userId) : Promise.resolve(undefined),
      scope === "all"
        ? getMonthlyCashFlow(userId, 6)
        : Promise.resolve(undefined),
      scope === "all" || scope === "transactions"
        ? getAllTransactionsForExport(userId, txType)
        : Promise.resolve(undefined),
      scope === "all" || scope === "wallets"
        ? getUserWallets(userId)
        : Promise.resolve(undefined),
      scope === "all" || scope === "categories"
        ? getUserCategories(userId)
        : Promise.resolve(undefined),
    ]);

  const buffer = await buildExcelWorkbookBuffer({
    scope,
    user: {
      name: session.user.name,
      email: session.user.email,
    },
    summary,
    cashFlow,
    transactions,
    wallets,
    categories,
  });

  const dateStamp = toDateInputValue(new Date());
  const typeSuffix =
    scope === "transactions" && txType !== "ALL"
      ? `-${txType.toLowerCase()}`
      : "";
  const filename = `dompetku-${scope}${typeSuffix}-${dateStamp}.xlsx`;

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
