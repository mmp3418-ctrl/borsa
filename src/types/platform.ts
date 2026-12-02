export type SignalType = "buy" | "sell" | "watch";

/** Bilingual labels for prediction signal badges (AR / EN). */
export const SIGNAL_LABELS: Record<
  SignalType,
  { ar: string; en: string }
> = {
  buy: { ar: "شراء", en: "Buy" },
  sell: { ar: "بيع", en: "Sell" },
  watch: { ar: "مراقبة", en: "Watch" },
};

export function getSignalLabel(
  signal: SignalType,
  locale: "ar" | "en" = "ar",
): string {
  return SIGNAL_LABELS[signal]?.[locale] ?? signal;
}

export interface WatchlistStock {
  id: string;
  symbol: string;
  nameAr: string;
  nameEn: string;
  isActive: boolean;
  sortOrder: number;
}

export interface MarketPrediction {
  id: string;
  assetNameAr: string;
  assetNameEn: string;
  symbol: string;
  signal: SignalType;
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
  noteAr: string;
  noteEn: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PlatformState {
  platformNameAr: string;
  platformNameEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  usdToLydRate: number;
  /** Master switch: when false, /news shows an empty/disabled state. */
  newsEnabled: boolean;
  /** Finnhub news item ids (stringified) hidden by Admin. */
  hiddenNewsIds: string[];
  watchlist: WatchlistStock[];
  predictions: MarketPrediction[];
}

export const PLATFORM_STORAGE_KEY = "borsa-platform-state";
export const PLATFORM_SYNC_EVENT = "borsa-platform-sync";

export const DEFAULT_WATCHLIST: WatchlistStock[] = [
  {
    id: "seed-aapl",
    symbol: "AAPL",
    nameAr: "أبل",
    nameEn: "Apple Inc.",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "seed-msft",
    symbol: "MSFT",
    nameAr: "مايكروسوفت",
    nameEn: "Microsoft",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "seed-googl",
    symbol: "GOOGL",
    nameAr: "ألفابت",
    nameEn: "Alphabet",
    isActive: true,
    sortOrder: 3,
  },
  {
    id: "seed-amzn",
    symbol: "AMZN",
    nameAr: "أمازون",
    nameEn: "Amazon",
    isActive: true,
    sortOrder: 4,
  },
  {
    id: "seed-tsla",
    symbol: "TSLA",
    nameAr: "تسلا",
    nameEn: "Tesla",
    isActive: true,
    sortOrder: 5,
  },
];

export const DEFAULT_PLATFORM_STATE: PlatformState = {
  platformNameAr: "منصة التحليل المالي",
  platformNameEn: "Financial Analysis Platform",
  heroSubtitleAr: "متابعة الأسواق العالمية وتحليل الأسهم لحظياً",
  heroSubtitleEn: "Track global markets and stocks in real time",
  usdToLydRate: 7.5,
  newsEnabled: true,
  hiddenNewsIds: [],
  watchlist: DEFAULT_WATCHLIST,
  predictions: [],
};
