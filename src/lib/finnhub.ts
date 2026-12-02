import {
  FINNHUB_API_KEY,
  FINNHUB_BASE_URL,
  hasValidFinnhubKey,
} from "@/config/finnhub";
import type { Locale } from "@/i18n/dictionary";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface FinnhubQuote {
  c: number;
  d: number;
  dp: number;
  h: number;
  l: number;
  o: number;
  pc: number;
  t: number;
  [key: string]: unknown;
}

export interface FinnhubProfile {
  country?: string;
  currency?: string;
  exchange?: string;
  finnhubIndustry?: string;
  ipo?: string;
  logo?: string;
  marketCapitalization?: number;
  name?: string;
  phone?: string;
  shareOutstanding?: number;
  ticker?: string;
  weburl?: string;
  [key: string]: unknown;
}

export interface FinnhubNewsItem {
  category?: string;
  datetime?: number;
  headline?: string;
  id?: number;
  image?: string;
  related?: string;
  source?: string;
  summary?: string;
  url?: string;
  [key: string]: unknown;
}

export interface FinnhubSymbolItem {
  currency?: string;
  description?: string;
  displaySymbol?: string;
  figi?: string;
  mic?: string;
  symbol?: string;
  type?: string;
  [key: string]: unknown;
}

export interface FinnhubSearchResult {
  count?: number;
  result?: FinnhubSymbolItem[];
  [key: string]: unknown;
}

export interface EndpointResult<T = unknown> {
  endpoint: string;
  ok: boolean;
  data: T | null;
  error: string | null;
  status?: number;
}

export class FinnhubError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "FinnhubError";
    this.status = status;
  }
}

async function finnhubFetch<T>(
  path: string,
  token: string = FINNHUB_API_KEY,
): Promise<T> {
  if (!hasValidFinnhubKey(token)) {
    throw new FinnhubError("Market data key is not configured", 401);
  }

  const separator = path.includes("?") ? "&" : "?";
  const url = `${FINNHUB_BASE_URL}${path}${separator}token=${encodeURIComponent(token)}`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new FinnhubError("Market data temporarily unavailable", 0);
  }

  if (!response.ok) {
    throw new FinnhubError(`Market data error (${response.status})`, response.status);
  }

  return (await response.json()) as T;
}

/** Soft fetch — never throws; returns structured endpoint result. */
export async function softFinnhubFetch<T = unknown>(
  endpoint: string,
  path: string,
  token: string = FINNHUB_API_KEY,
): Promise<EndpointResult<T>> {
  try {
    const data = await finnhubFetch<T>(path, token);
    return { endpoint, ok: true, data, error: null };
  } catch (err) {
    const status = err instanceof FinnhubError ? err.status : undefined;
    const message =
      status === 401 || status === 403
        ? "unavailable"
        : status === 429
          ? "busy"
          : "unavailable";
    return { endpoint, ok: false, data: null, error: message, status };
  }
}

export async function fetchQuote(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubQuote> {
  return finnhubFetch(`/quote?symbol=${encodeURIComponent(symbol)}`, token);
}

export async function fetchCompanyProfile(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubProfile> {
  return finnhubFetch(
    `/stock/profile2?symbol=${encodeURIComponent(symbol)}`,
    token,
  );
}

export async function fetchCompanyNews(
  symbol: string,
  token: string = FINNHUB_API_KEY,
  daysBack: number = 7,
): Promise<FinnhubNewsItem[]> {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - daysBack);
  return finnhubFetch(
    `/company-news?symbol=${encodeURIComponent(symbol)}&from=${from.toISOString().slice(0, 10)}&to=${to.toISOString().slice(0, 10)}`,
    token,
  );
}

export async function fetchGeneralNews(
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubNewsItem[]> {
  return finnhubFetch(`/news?category=general`, token);
}

export async function fetchStockSymbols(
  exchange: string,
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubSymbolItem[]> {
  return finnhubFetch(
    `/stock/symbol?exchange=${encodeURIComponent(exchange)}`,
    token,
  );
}

export async function searchSymbols(
  query: string,
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubSearchResult> {
  return finnhubFetch(`/search?q=${encodeURIComponent(query)}`, token);
}

export async function fetchBasicFinancials(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<unknown> {
  return finnhubFetch(
    `/stock/metric?symbol=${encodeURIComponent(symbol)}&metric=all`,
    token,
  );
}

export async function fetchRecommendationTrends(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<unknown> {
  return finnhubFetch(
    `/stock/recommendation?symbol=${encodeURIComponent(symbol)}`,
    token,
  );
}

export async function fetchPeers(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<unknown> {
  return finnhubFetch(
    `/stock/peers?symbol=${encodeURIComponent(symbol)}`,
    token,
  );
}

export async function fetchEarningsSurprises(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<unknown> {
  return finnhubFetch(
    `/stock/earnings?symbol=${encodeURIComponent(symbol)}`,
    token,
  );
}

export async function fetchNewsSentiment(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<unknown> {
  return finnhubFetch(
    `/news-sentiment?symbol=${encodeURIComponent(symbol)}`,
    token,
  );
}

/** Fetch every stock-related endpoint for one symbol (graceful per-endpoint). */
export async function fetchFullStockDump(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<Record<string, EndpointResult>> {
  const sym = encodeURIComponent(symbol);
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 7);
  const fromStr = from.toISOString().slice(0, 10);
  const toStr = to.toISOString().slice(0, 10);

  const jobs: Array<Promise<EndpointResult>> = [
    softFinnhubFetch("quote", `/quote?symbol=${sym}`, token),
    softFinnhubFetch("profile2", `/stock/profile2?symbol=${sym}`, token),
    softFinnhubFetch(
      "metric",
      `/stock/metric?symbol=${sym}&metric=all`,
      token,
    ),
    softFinnhubFetch(
      "recommendation",
      `/stock/recommendation?symbol=${sym}`,
      token,
    ),
    softFinnhubFetch(
      "companyNews",
      `/company-news?symbol=${sym}&from=${fromStr}&to=${toStr}`,
      token,
    ),
    softFinnhubFetch("peers", `/stock/peers?symbol=${sym}`, token),
    softFinnhubFetch("earnings", `/stock/earnings?symbol=${sym}`, token),
    softFinnhubFetch("newsSentiment", `/news-sentiment?symbol=${sym}`, token),
  ];

  const results = await Promise.all(jobs);
  const map: Record<string, EndpointResult> = {};
  for (const result of results) map[result.endpoint] = result;
  return map;
}

export function formatUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatLyd(
  valueUsd: number | null | undefined,
  rate: number,
  locale: Locale = "ar",
): string {
  if (valueUsd == null || !Number.isFinite(valueUsd) || !Number.isFinite(rate)) {
    return "—";
  }
  const amount = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valueUsd * rate);
  return locale === "ar" ? `${amount} د.ل` : `${amount} LYD`;
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatChange(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}`;
}

export function isValidQuote(quote: FinnhubQuote | null | undefined): boolean {
  return Boolean(
    quote &&
      Number.isFinite(quote.c) &&
      quote.c > 0 &&
      Number.isFinite(quote.h) &&
      Number.isFinite(quote.l),
  );
}

export function isEmptyApiValue(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}

export function naLabel(locale: Locale): string {
  return locale === "ar" ? "غير متوفر / N/A" : "N/A / غير متوفر";
}

export const FINNHUB_FIELD_LABELS: Record<string, { ar: string; en: string }> = {
  c: { ar: "السعر الحالي", en: "Current Price" },
  d: { ar: "التغير", en: "Change" },
  dp: { ar: "نسبة التغير %", en: "Percent Change" },
  h: { ar: "أعلى اليوم", en: "Day High" },
  l: { ar: "أدنى اليوم", en: "Day Low" },
  o: { ar: "الافتتاح", en: "Open" },
  pc: { ar: "الإغلاق السابق", en: "Previous Close" },
  t: { ar: "وقت التحديث", en: "Updated" },
  country: { ar: "الدولة", en: "Country" },
  currency: { ar: "العملة", en: "Currency" },
  exchange: { ar: "البورصة", en: "Exchange" },
  finnhubIndustry: { ar: "القطاع", en: "Industry" },
  industry: { ar: "القطاع", en: "Industry" },
  ipo: { ar: "تاريخ الاكتتاب", en: "IPO Date" },
  logo: { ar: "الشعار", en: "Logo" },
  marketCapitalization: { ar: "القيمة السوقية", en: "Market Cap" },
  name: { ar: "اسم الشركة", en: "Company Name" },
  phone: { ar: "الهاتف", en: "Phone" },
  shareOutstanding: { ar: "الأسهم القائمة", en: "Shares Outstanding" },
  ticker: { ar: "الرمز", en: "Ticker" },
  weburl: { ar: "الموقع", en: "Website" },
  category: { ar: "الفئة", en: "Category" },
  datetime: { ar: "التاريخ والوقت", en: "Date & Time" },
  headline: { ar: "العنوان", en: "Headline" },
  id: { ar: "المعرّف", en: "ID" },
  image: { ar: "الصورة", en: "Image" },
  related: { ar: "مرتبط", en: "Related" },
  source: { ar: "المصدر", en: "Source" },
  summary: { ar: "الملخص", en: "Summary" },
  url: { ar: "الرابط", en: "URL" },
  description: { ar: "الوصف", en: "Description" },
  displaySymbol: { ar: "رمز العرض", en: "Display Symbol" },
  symbol: { ar: "الرمز", en: "Symbol" },
  type: { ar: "النوع", en: "Type" },
  metric: { ar: "المقاييس", en: "Metrics" },
  series: { ar: "السلاسل", en: "Series" },
};

export function labelForField(key: string, locale: Locale): string {
  const mapped = FINNHUB_FIELD_LABELS[key];
  if (mapped) return locale === "ar" ? mapped.ar : mapped.en;
  // Never expose raw API codes — humanize camelCase / snake_case keys
  const human = key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return human || (locale === "ar" ? "حقل" : "Field");
}

export function formatApiDisplayValue(
  key: string,
  value: unknown,
  locale: Locale,
  usdToLydRate?: number,
): string {
  if (isEmptyApiValue(value)) return naLabel(locale);

  if (key === "t" || key === "datetime" || key === "timestamp") {
    const num = typeof value === "number" ? value : Number(value);
    if (Number.isFinite(num) && num > 0) {
      const ms = num < 1e12 ? num * 1000 : num;
      return new Date(ms).toLocaleString(locale === "ar" ? "ar-LY" : "en-US");
    }
  }

  if (
    typeof value === "number" &&
    ["c", "d", "h", "l", "o", "pc"].includes(key)
  ) {
    if (key === "d") return `$${formatChange(value)}`;
    if (usdToLydRate != null && Number.isFinite(usdToLydRate)) {
      return `${formatUsd(value)} · ${formatLyd(value, usdToLydRate, locale)}`;
    }
    return formatUsd(value);
  }

  if (typeof value === "number" && key === "dp") return formatPercent(value);

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}
