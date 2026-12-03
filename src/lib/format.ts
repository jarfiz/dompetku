const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const idrDecimalFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const compactIdrFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 1,
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function toNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function formatIDR(value: string | number | null | undefined): string {
  const num = toNumber(value);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return hasDecimals
    ? idrDecimalFormatter.format(num)
    : idrFormatter.format(num);
}

export const DEFAULT_IDR_PER_USD = 16000;

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUSD(usdValue: number): string {
  const safe = Number.isFinite(usdValue) ? usdValue : 0;
  return usdFormatter.format(safe);
}

export function formatUSDFromIDR(
  idrValue: string | number | null | undefined,
  idrPerUsd = DEFAULT_IDR_PER_USD
): string {
  const safeRate =
    Number.isFinite(idrPerUsd) && idrPerUsd > 0
      ? idrPerUsd
      : DEFAULT_IDR_PER_USD;
  const usd = toNumber(idrValue) / safeRate;
  return `≈ ${formatUSD(usd)} USD`;
}

export function formatIDRFromUSD(
  usdValue: string | number | null | undefined,
  idrPerUsd = DEFAULT_IDR_PER_USD
): string {
  const safeRate =
    Number.isFinite(idrPerUsd) && idrPerUsd > 0
      ? idrPerUsd
      : DEFAULT_IDR_PER_USD;
  const idr = toNumber(usdValue) * safeRate;
  return `≈ ${formatIDR(idr)}`;
}

export function formatWalletBalance(
  value: string | number | null | undefined,
  currency: "IDR" | "USD"
): string {
  return currency === "USD" ? formatUSD(toNumber(value)) : formatIDR(value);
}

export function formatCompactIDR(value: number): string {
  if (value === 0) return "Rp 0";
  return `Rp ${compactIdrFormatter.format(value)}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return dateFormatter.format(d);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return dateTimeFormatter.format(d);
}

export function toDateInputValue(date: Date | string = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
