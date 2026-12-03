import "server-only";
import ExcelJS from "exceljs";
import type { Category, Wallet, WalletType } from "@/db/schema";
import { DEFAULT_IDR_PER_USD, toNumber } from "@/lib/format";
import type {
  DashboardSummary,
  MonthlyCashFlowPoint,
} from "@/lib/queries/analytics";
import type { TransactionListItem } from "@/lib/queries/transactions";

export type ExportScope = "all" | "transactions" | "wallets" | "categories";

export interface ExcelExportInput {
  scope: ExportScope;
  user: {
    name: string;
    email: string;
  };
  generatedAt?: Date;
  idrPerUsd?: number;
  summary?: DashboardSummary;
  cashFlow?: MonthlyCashFlowPoint[];
  transactions?: TransactionListItem[];
  wallets?: Wallet[];
  categories?: Category[];
}

const IDR_NUM_FMT = '"Rp "#,##0;-"Rp "#,##0;"Rp "0';
const USD_NUM_FMT = "$#,##0.00;-$#,##0.00;$0.00";
const DATE_NUM_FMT = "yyyy-mm-dd";

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF065F46" }, // Emerald 800
};

const SUBHEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFECFDF5" }, // Emerald 50
};

const ZEBRA_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF9FAFB" },
};

const TOTAL_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF3F4F6" },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFE5E7EB" } },
  left: { style: "thin", color: { argb: "FFE5E7EB" } },
  bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
  right: { style: "thin", color: { argb: "FFE5E7EB" } },
};

const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  CASH: "Physical Cash",
  BANK: "Bank Account",
  E_WALLET: "E-Wallet",
};

/**
 * Prevents spreadsheet formula injection when exporting user-supplied text.
 */
export function sanitizeExcelText(value: string | null | undefined): string {
  if (!value) return "";
  const str = String(value);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function styleHeaderRow(row: ExcelJS.Row, colCount: number) {
  row.height = 24;
  for (let col = 1; col <= colCount; col++) {
    const cell = row.getCell(col);
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = THIN_BORDER;
  }
}

function styleDataRow(row: ExcelJS.Row, colCount: number, isZebra: boolean) {
  row.height = 20;
  for (let col = 1; col <= colCount; col++) {
    const cell = row.getCell(col);
    cell.font = { size: 10, color: { argb: "FF111827" } };
    if (isZebra) {
      cell.fill = ZEBRA_FILL;
    }
    cell.alignment = { vertical: "middle" };
    cell.border = THIN_BORDER;
  }
}

function addSummarySheet(
  workbook: ExcelJS.Workbook,
  {
    user,
    generatedAt,
    summary,
    cashFlow,
  }: {
    user: { name: string; email: string };
    generatedAt: Date;
    summary: DashboardSummary;
    cashFlow: MonthlyCashFlowPoint[];
  }
) {
  const sheet = workbook.addWorksheet("Summary", {
    views: [{ showGridLines: true }],
  });

  sheet.columns = [
    { width: 32 },
    { width: 24 },
    { width: 24 },
    { width: 24 },
  ];

  const titleRow = sheet.addRow(["DompetKu — Financial Report"]);
  titleRow.height = 28;
  titleRow.getCell(1).font = {
    bold: true,
    size: 16,
    color: { argb: "FF065F46" },
  };

  sheet.addRow(["Account Holder", sanitizeExcelText(user.name)]);
  sheet.addRow(["Email", sanitizeExcelText(user.email)]);
  sheet.addRow(["Generated At", generatedAt.toISOString()]);
  sheet.addRow([]);

  const overviewTitle = sheet.addRow(["Net Worth & Liquidity Overview", "Amount (IDR)"]);
  styleHeaderRow(overviewTitle, 2);
  overviewTitle.getCell(2).alignment = { vertical: "middle", horizontal: "right" };

  const overviewMetrics: [string, number][] = [
    ["Total Net Worth", summary.totalNetWorth],
    ["Physical Cash", summary.physicalCash],
    ["Digital Money (Bank + E-Wallet)", summary.digitalMoney],
    ["  Bank Accounts", summary.bankTotal],
    ["  E-Wallets", summary.eWalletTotal],
    ["Current Month Income", summary.monthlyIncome],
    ["Current Month Expense", summary.monthlyExpense],
    ["Current Month Net Cash Flow", summary.monthlyNet],
  ];

  overviewMetrics.forEach(([label, amount], idx) => {
    const row = sheet.addRow([label, amount]);
    styleDataRow(row, 2, idx % 2 === 1);
    const valueCell = row.getCell(2);
    valueCell.numFmt = IDR_NUM_FMT;
    valueCell.alignment = { vertical: "middle", horizontal: "right" };
    if (idx === 0 || idx === overviewMetrics.length - 1) {
      row.getCell(1).font = { bold: true, size: 10 };
      valueCell.font = { bold: true, size: 10 };
    }
  });

  const activeWalletsRow = sheet.addRow([
    "Active Wallets Count",
    summary.walletCount,
  ]);
  styleDataRow(activeWalletsRow, 2, overviewMetrics.length % 2 === 1);
  activeWalletsRow.getCell(2).alignment = {
    vertical: "middle",
    horizontal: "right",
  };

  sheet.addRow([]);

  const cashFlowHeader = sheet.addRow([
    "Monthly Cash Flow",
    "Income (IDR)",
    "Expense (IDR)",
    "Net (IDR)",
  ]);
  styleHeaderRow(cashFlowHeader, 4);
  for (let col = 2; col <= 4; col++) {
    cashFlowHeader.getCell(col).alignment = {
      vertical: "middle",
      horizontal: "right",
    };
  }

  cashFlow.forEach((point, idx) => {
    const row = sheet.addRow([
      point.label,
      point.income,
      point.expense,
      point.net,
    ]);
    styleDataRow(row, 4, idx % 2 === 1);
    for (let col = 2; col <= 4; col++) {
      const cell = row.getCell(col);
      cell.numFmt = IDR_NUM_FMT;
      cell.alignment = { vertical: "middle", horizontal: "right" };
    }
  });
}

function addTransactionsSheet(
  workbook: ExcelJS.Workbook,
  items: TransactionListItem[]
) {
  const sheet = workbook.addWorksheet("Transactions", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { key: "date", width: 14 },
    { key: "type", width: 13 },
    { key: "category", width: 22 },
    { key: "wallet", width: 22 },
    { key: "toWallet", width: 22 },
    { key: "currency", width: 11 },
    { key: "originalAmount", width: 18 },
    { key: "exchangeRate", width: 20 },
    { key: "amount", width: 20 },
    { key: "impact", width: 22 },
    { key: "note", width: 38 },
  ];

  const headerRow = sheet.addRow([
    "Date",
    "Type",
    "Category",
    "Wallet",
    "Destination Wallet",
    "Currency",
    "Original Amount",
    "Exchange Rate (IDR)",
    "Amount (IDR)",
    "Cash Flow Impact (IDR)",
    "Note",
  ]);
  styleHeaderRow(headerRow, 11);
  headerRow.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(8).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(9).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(10).alignment = { vertical: "middle", horizontal: "right" };

  let totalIncome = 0;
  let totalExpense = 0;

  items.forEach((tx, idx) => {
    const amount = toNumber(tx.amount);
    const isUsd = tx.currency === "USD" && tx.originalAmount != null;
    const origAmount = isUsd ? toNumber(tx.originalAmount) : amount;
    const exRate =
      isUsd && tx.exchangeRate != null ? toNumber(tx.exchangeRate) : null;
    const impact =
      tx.type === "INCOME" ? amount : tx.type === "EXPENSE" ? -amount : 0;

    if (tx.type === "INCOME") totalIncome += amount;
    if (tx.type === "EXPENSE") totalExpense += amount;

    const categoryLabel =
      tx.type === "TRANSFER"
        ? "Inter-Wallet Transfer"
        : sanitizeExcelText(
            tx.categoryName
              ? `${tx.categoryIcon ? `${tx.categoryIcon} ` : ""}${tx.categoryName}`
              : "Uncategorized"
          );

    const row = sheet.addRow([
      tx.date instanceof Date ? tx.date : new Date(tx.date),
      tx.type,
      categoryLabel,
      sanitizeExcelText(tx.walletName),
      tx.type === "TRANSFER" ? sanitizeExcelText(tx.toWalletName) : "",
      tx.currency ?? "IDR",
      origAmount,
      exRate ?? "",
      amount,
      impact,
      sanitizeExcelText(tx.note),
    ]);

    styleDataRow(row, 11, idx % 2 === 1);

    const dateCell = row.getCell(1);
    dateCell.numFmt = DATE_NUM_FMT;

    const typeCell = row.getCell(2);
    typeCell.font = {
      bold: true,
      size: 10,
      color: {
        argb:
          tx.type === "INCOME"
            ? "FF059669"
            : tx.type === "EXPENSE"
              ? "FFE11D48"
              : "FF2563EB",
      },
    };

    const origCell = row.getCell(7);
    origCell.numFmt = isUsd ? USD_NUM_FMT : IDR_NUM_FMT;
    origCell.alignment = { vertical: "middle", horizontal: "right" };

    const rateCell = row.getCell(8);
    if (exRate !== null) {
      rateCell.numFmt = IDR_NUM_FMT;
    }
    rateCell.alignment = { vertical: "middle", horizontal: "right" };

    const amountCell = row.getCell(9);
    amountCell.numFmt = IDR_NUM_FMT;
    amountCell.alignment = { vertical: "middle", horizontal: "right" };

    const impactCell = row.getCell(10);
    impactCell.numFmt = IDR_NUM_FMT;
    impactCell.alignment = { vertical: "middle", horizontal: "right" };
    impactCell.font = {
      size: 10,
      color: {
        argb:
          tx.type === "INCOME"
            ? "FF059669"
            : tx.type === "EXPENSE"
              ? "FFE11D48"
              : "FF6B7280",
      },
    };
  });

  if (items.length > 0) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: items.length + 1, column: 11 },
    };

    sheet.addRow([]);

    const summaryRows: [string, number, string][] = [
      ["Total Income", totalIncome, "FF059669"],
      ["Total Expense", totalExpense, "FFE11D48"],
      ["Net Cash Flow (excl. Transfers)", totalIncome - totalExpense, "FF111827"],
    ];

    summaryRows.forEach(([label, value, color]) => {
      const row = sheet.addRow([
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        label,
        "",
        value,
        "",
      ]);
      row.height = 22;
      const labelCell = row.getCell(8);
      labelCell.font = { bold: true, size: 10 };
      labelCell.fill = SUBHEADER_FILL;
      labelCell.border = THIN_BORDER;

      const valueCell = row.getCell(10);
      valueCell.numFmt = IDR_NUM_FMT;
      valueCell.font = { bold: true, size: 10, color: { argb: color } };
      valueCell.alignment = { vertical: "middle", horizontal: "right" };
      valueCell.fill = SUBHEADER_FILL;
      valueCell.border = THIN_BORDER;
    });
  }
}

function addWalletsSheet(
  workbook: ExcelJS.Workbook,
  walletItems: Wallet[],
  idrPerUsd: number
) {
  const sheet = workbook.addWorksheet("Wallets", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { key: "name", width: 26 },
    { key: "type", width: 18 },
    { key: "currency", width: 11 },
    { key: "balance", width: 20 },
    { key: "initialBalance", width: 20 },
    { key: "balanceIdr", width: 24 },
    { key: "status", width: 14 },
    { key: "createdAt", width: 16 },
  ];

  const headerRow = sheet.addRow([
    "Wallet Name",
    "Liquidity Type",
    "Currency",
    "Current Balance",
    "Initial Balance",
    "Current Balance (IDR Equiv.)",
    "Status",
    "Created At",
  ]);
  styleHeaderRow(headerRow, 8);
  headerRow.getCell(4).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(6).alignment = { vertical: "middle", horizontal: "right" };

  let totalCurrentIdr = 0;

  walletItems.forEach((w, idx) => {
    const bal = toNumber(w.balance);
    const initBal = toNumber(w.initialBalance);
    const isUsd = w.currency === "USD";
    const balIdr = isUsd ? bal * idrPerUsd : bal;
    totalCurrentIdr += balIdr;

    const row = sheet.addRow([
      sanitizeExcelText(w.name),
      WALLET_TYPE_LABELS[w.type] ?? w.type,
      w.currency ?? "IDR",
      bal,
      initBal,
      balIdr,
      w.isActive ? "Active" : "Inactive",
      w.createdAt instanceof Date ? w.createdAt : new Date(w.createdAt),
    ]);
    styleDataRow(row, 8, idx % 2 === 1);

    const numFmt = isUsd ? USD_NUM_FMT : IDR_NUM_FMT;

    const balCell = row.getCell(4);
    balCell.numFmt = numFmt;
    balCell.alignment = { vertical: "middle", horizontal: "right" };

    const initCell = row.getCell(5);
    initCell.numFmt = numFmt;
    initCell.alignment = { vertical: "middle", horizontal: "right" };

    const idrCell = row.getCell(6);
    idrCell.numFmt = IDR_NUM_FMT;
    idrCell.alignment = { vertical: "middle", horizontal: "right" };

    row.getCell(8).numFmt = DATE_NUM_FMT;
  });

  if (walletItems.length > 0) {
    const lastDataRow = walletItems.length + 1;
    const totalRow = sheet.addRow([
      "Total (IDR Equivalent)",
      "",
      "",
      "",
      "",
      { formula: `SUM(F2:F${lastDataRow})`, result: totalCurrentIdr },
      "",
      "",
    ]);
    totalRow.height = 22;
    for (let col = 1; col <= 8; col++) {
      const cell = totalRow.getCell(col);
      cell.font = { bold: true, size: 10 };
      cell.fill = TOTAL_FILL;
      cell.border = THIN_BORDER;
    }
    totalRow.getCell(6).numFmt = IDR_NUM_FMT;
    totalRow.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
  }
}

function addCategoriesSheet(
  workbook: ExcelJS.Workbook,
  categoryItems: Category[]
) {
  const sheet = workbook.addWorksheet("Categories", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { key: "name", width: 26 },
    { key: "type", width: 14 },
    { key: "icon", width: 12 },
    { key: "color", width: 14 },
    { key: "createdAt", width: 16 },
  ];

  const headerRow = sheet.addRow([
    "Category Name",
    "Type",
    "Icon",
    "Color",
    "Created At",
  ]);
  styleHeaderRow(headerRow, 5);

  categoryItems.forEach((cat, idx) => {
    const row = sheet.addRow([
      sanitizeExcelText(cat.name),
      cat.type === "INCOME" ? "Income" : "Expense",
      sanitizeExcelText(cat.icon),
      sanitizeExcelText(cat.color),
      cat.createdAt instanceof Date ? cat.createdAt : new Date(cat.createdAt),
    ]);
    styleDataRow(row, 5, idx % 2 === 1);
    row.getCell(2).font = {
      bold: true,
      size: 10,
      color: { argb: cat.type === "INCOME" ? "FF059669" : "FFE11D48" },
    };
    row.getCell(5).numFmt = DATE_NUM_FMT;
  });

  if (categoryItems.length > 0) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: categoryItems.length + 1, column: 5 },
    };
  }
}

export async function buildExcelWorkbookBuffer(
  input: ExcelExportInput
): Promise<Uint8Array> {
  const generatedAt = input.generatedAt ?? new Date();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "DompetKu";
  workbook.created = generatedAt;
  workbook.modified = generatedAt;

  if (input.scope === "all" && input.summary && input.cashFlow) {
    addSummarySheet(workbook, {
      user: input.user,
      generatedAt,
      summary: input.summary,
      cashFlow: input.cashFlow,
    });
  }

  if (input.scope === "all" || input.scope === "transactions") {
    addTransactionsSheet(workbook, input.transactions ?? []);
  }

  if (input.scope === "all" || input.scope === "wallets") {
    addWalletsSheet(
      workbook,
      input.wallets ?? [],
      input.idrPerUsd ?? DEFAULT_IDR_PER_USD
    );
  }

  if (input.scope === "all" || input.scope === "categories") {
    addCategoriesSheet(workbook, input.categories ?? []);
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(rawBuffer);
}
