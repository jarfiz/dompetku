import type { TransactionType } from "@/db/schema";

export type TransactionTypeFilter = TransactionType | "ALL";

export type TransactionSortOption =
  | "date_desc"
  | "date_asc"
  | "amount_desc"
  | "amount_asc";

export interface TransactionFilters {
  page: number;
  type: TransactionTypeFilter;
  walletId?: string;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: string;
  maxAmount?: string;
  q?: string;
  sort: TransactionSortOption;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

type RawSearchParams =
  | Record<string, string | string[] | undefined>
  | URLSearchParams;

function readParam(input: RawSearchParams, key: string): string | undefined {
  if (input instanceof URLSearchParams) {
    return input.get(key) ?? undefined;
  }
  const value = input[key];
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function parseType(raw?: string): TransactionTypeFilter {
  if (raw === "INCOME" || raw === "EXPENSE" || raw === "TRANSFER") {
    return raw;
  }
  return "ALL";
}

function parseSort(raw?: string): TransactionSortOption {
  if (
    raw === "date_desc" ||
    raw === "date_asc" ||
    raw === "amount_desc" ||
    raw === "amount_asc"
  ) {
    return raw;
  }
  return "date_desc";
}

function parseUuid(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || !UUID_REGEX.test(trimmed)) return undefined;
  return trimmed;
}

function parseDateParam(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || !DATE_REGEX.test(trimmed)) return undefined;
  const parsed = new Date(`${trimmed}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return trimmed;
}

function parseAmountParam(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return trimmed;
}

function parsePage(raw?: string): number {
  const num = Number.parseInt(raw ?? "1", 10);
  return Number.isFinite(num) && num >= 1 ? num : 1;
}

export function parseTransactionFilters(
  input: RawSearchParams
): TransactionFilters {
  const type = parseType(readParam(input, "type"));
  const categoryId =
    type === "TRANSFER" ? undefined : parseUuid(readParam(input, "categoryId"));
  const qRaw = readParam(input, "q")?.trim();
  const q = qRaw ? qRaw.slice(0, 100) : undefined;

  return {
    page: parsePage(readParam(input, "page")),
    type,
    walletId: parseUuid(readParam(input, "walletId")),
    categoryId,
    dateFrom: parseDateParam(readParam(input, "dateFrom")),
    dateTo: parseDateParam(readParam(input, "dateTo")),
    minAmount: parseAmountParam(readParam(input, "minAmount")),
    maxAmount: parseAmountParam(readParam(input, "maxAmount")),
    q,
    sort: parseSort(readParam(input, "sort")),
  };
}

export function buildTransactionFilterParams(
  base: Partial<TransactionFilters>,
  overrides?: Partial<TransactionFilters>
): URLSearchParams {
  const merged: Partial<TransactionFilters> = {
    ...base,
    ...overrides,
  };

  const params = new URLSearchParams();
  if (merged.type && merged.type !== "ALL") {
    params.set("type", merged.type);
  }
  if (merged.walletId) {
    params.set("walletId", merged.walletId);
  }
  if (merged.categoryId && merged.type !== "TRANSFER") {
    params.set("categoryId", merged.categoryId);
  }
  if (merged.dateFrom) {
    params.set("dateFrom", merged.dateFrom);
  }
  if (merged.dateTo) {
    params.set("dateTo", merged.dateTo);
  }
  if (merged.minAmount) {
    params.set("minAmount", merged.minAmount);
  }
  if (merged.maxAmount) {
    params.set("maxAmount", merged.maxAmount);
  }
  if (merged.q?.trim()) {
    params.set("q", merged.q.trim());
  }
  if (merged.sort && merged.sort !== "date_desc") {
    params.set("sort", merged.sort);
  }
  if (merged.page && merged.page > 1) {
    params.set("page", String(merged.page));
  }
  return params;
}

export function buildTransactionFilterHref(
  basePath: string,
  base: Partial<TransactionFilters>,
  overrides?: Partial<TransactionFilters>
): string {
  const params = buildTransactionFilterParams(base, overrides);
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function countActiveFilters(filters: TransactionFilters): number {
  let active = 0;
  if (filters.type !== "ALL") active++;
  if (filters.walletId) active++;
  if (filters.categoryId) active++;
  if (filters.dateFrom) active++;
  if (filters.dateTo) active++;
  if (filters.minAmount) active++;
  if (filters.maxAmount) active++;
  if (filters.q) active++;
  if (filters.sort !== "date_desc") active++;
  return active;
}
