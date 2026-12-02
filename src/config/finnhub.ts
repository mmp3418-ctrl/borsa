/**
 * Finnhub API configuration.
 * Prefer env: NEXT_PUBLIC_FINNHUB_API_KEY
 * Or replace the fallback constant below (never edit the key from /admin).
 */
export const FINNHUB_API_KEY =
  process.env.NEXT_PUBLIC_FINNHUB_API_KEY?.trim() ||
  "dc841cpr01qmf0if70rgdc841cpr01qmf0if70s0";

export const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";

export function hasValidFinnhubKey(key: string = FINNHUB_API_KEY): boolean {
  return Boolean(key?.trim()) && key !== "YOUR_FINNHUB_API_KEY";
}
