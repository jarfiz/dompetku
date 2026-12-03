import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { buildExcelWorkbookBuffer, type ExportScope } from "@/lib/export/excel";
import { parseTransactionFilters } from "@/lib/filters/transactions";
import { toDateInputValue } from "@/lib/format";
import {
  getDashboardSummary,
  getMonthlyCashFlow,
} from "@/lib/queries/analytics";
import { getUserCategories } from "@/lib/queries/categories";
import { getUsdIdrRate } from "@/lib/queries/exchange-rate";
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

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const scope = parseScope(searchParams.get("scope"));
  const txFilters = parseTransactionFilters(searchParams);
  const userId = session.user.id;

  const [summary, cashFlow, transactions, wallets, categories, idrPerUsd] =
    await Promise.all([
      scope === "all" ? getDashboardSummary(userId) : Promise.resolve(undefined),
      scope === "all"
        ? getMonthlyCashFlow(userId, 6)
        : Promise.resolve(undefined),
      scope === "all"
        ? getAllTransactionsForExport(userId)
        : scope === "transactions"
          ? getAllTransactionsForExport(userId, txFilters)
          : Promise.resolve(undefined),
      scope === "all" || scope === "wallets"
        ? getUserWallets(userId)
        : Promise.resolve(undefined),
      scope === "all" || scope === "categories"
        ? getUserCategories(userId)
        : Promise.resolve(undefined),
      scope === "all" || scope === "wallets"
        ? getUsdIdrRate()
        : Promise.resolve(undefined),
    ]);

  const buffer = await buildExcelWorkbookBuffer({
    scope,
    user: {
      name: session.user.name,
      email: session.user.email,
    },
    idrPerUsd,
    summary,
    cashFlow,
    transactions,
    wallets,
    categories,
  });

  const dateStamp = toDateInputValue(new Date());
  const typeSuffix =
    scope === "transactions" && txFilters.type !== "ALL"
      ? `-${txFilters.type.toLowerCase()}`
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
