import {
  FINNHUB_API_KEY,
  FINNHUB_BASE_URL,
  hasValidFinnhubKey,
} from "@/config/finnhub";
import type { Locale } from "@/i18n/dictionary";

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
  category: string;
  datetime: number;
  headline: string;
  id: number;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
  [key: string]: unknown;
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
    throw new FinnhubError("Finnhub API key is not configured", 401);
  }

  const separator = path.includes("?") ? "&" : "?";
  const url = `${FINNHUB_BASE_URL}${path}${separator}token=${encodeURIComponent(token)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new FinnhubError(`Finnhub error (${response.status})`, response.status);
  }

  return (await response.json()) as T;
}

export async function fetchQuote(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubQuote> {
  return finnhubFetch<FinnhubQuote>(
    `/quote?symbol=${encodeURIComponent(symbol)}`,
    token,
  );
}

export async function fetchCompanyProfile(
  symbol: string,
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubProfile> {
  return finnhubFetch<FinnhubProfile>(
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
  const toStr = to.toISOString().slice(0, 10);
  const fromStr = from.toISOString().slice(0, 10);

  return finnhubFetch<FinnhubNewsItem[]>(
    `/company-news?symbol=${encodeURIComponent(symbol)}&from=${fromStr}&to=${toStr}`,
    token,
  );
}

export async function fetchGeneralNews(
  token: string = FINNHUB_API_KEY,
): Promise<FinnhubNewsItem[]> {
  return finnhubFetch<FinnhubNewsItem[]>(`/news?category=general`, token);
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

export function formatApiDisplayValue(
  key: string,
  value: unknown,
  locale: Locale,
  usdToLydRate?: number,
): string {
  if (isEmptyApiValue(value)) {
    return locale === "ar" ? "غير متوفر / N/A" : "N/A / غير متوفر";
  }

  if (key === "t" || key === "datetime" || key === "timestamp") {
    const num = typeof value === "number" ? value : Number(value);
    if (Number.isFinite(num) && num > 0) {
      const ms = num < 1e12 ? num * 1000 : num;
      return new Date(ms).toLocaleString(locale === "ar" ? "ar-LY" : "en-US");
    }
  }

  if (
    typeof value === "number" &&
    ["c", "d", "h", "l", "o", "pc", "entryPrice", "targetPrice", "stopLoss"].includes(
      key,
    )
  ) {
    const usd = formatUsd(value);
    if (usdToLydRate != null && Number.isFinite(usdToLydRate) && key !== "d") {
      return `${usd} · ${formatLyd(value, usdToLydRate, locale)}`;
    }
    if (key === "d") {
      return `$${formatChange(value)}`;
    }
    return usd;
  }

  if (typeof value === "number" && key === "dp") {
    return formatPercent(value);
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

/** Known Finnhub quote/profile/news field labels (AR / EN). */
export const FINNHUB_FIELD_LABELS: Record<
  string,
  { ar: string; en: string }
> = {
  c: { ar: "السعر الحالي", en: "Current Price" },
  d: { ar: "التغير", en: "Change" },
  dp: { ar: "نسبة التغير %", en: "Percent Change" },
  h: { ar: "أعلى اليوم", en: "Day High" },
  l: { ar: "أدنى اليوم", en: "Day Low" },
  o: { ar: "الافتتاح", en: "Open" },
  pc: { ar: "إغلاق سابق", en: "Previous Close" },
  t: { ar: "وقت التحديث", en: "Timestamp" },
  country: { ar: "الدولة", en: "Country" },
  currency: { ar: "العملة", en: "Currency" },
  exchange: { ar: "البورصة", en: "Exchange" },
  finnhubIndustry: { ar: "القطاع", en: "Industry" },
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
};

export function labelForField(key: string, locale: Locale): string {
  const mapped = FINNHUB_FIELD_LABELS[key];
  if (mapped) return locale === "ar" ? mapped.ar : mapped.en;
  return key;
}
