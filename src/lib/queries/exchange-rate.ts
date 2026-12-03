import "server-only";
import { cacheLife } from "next/cache";
import { DEFAULT_IDR_PER_USD } from "@/lib/format";

interface ExchangeRateApiResponse {
  rates?: {
    IDR?: number;
  };
}

/**
 * Fetches and caches the USD -> IDR exchange rate server-side for 1 hour,
 * falling back to USD_IDR_RATE env or DEFAULT_IDR_PER_USD when offline.
 */
export async function getUsdIdrRate(): Promise<number> {
  "use cache";
  cacheLife("hours");

  const envRate = Number(process.env.USD_IDR_RATE);
  if (Number.isFinite(envRate) && envRate > 1000) {
    return envRate;
  }

  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) {
      return DEFAULT_IDR_PER_USD;
    }

    const data = (await response.json()) as ExchangeRateApiResponse;
    const idrRate = data?.rates?.IDR;
    if (typeof idrRate === "number" && Number.isFinite(idrRate) && idrRate > 1000) {
      return idrRate;
    }
  } catch {
    // Fallback cleanly when offline or rate-limited
  }

  return DEFAULT_IDR_PER_USD;
}
