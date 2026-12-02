import type {
  FinnhubNewsItem,
  FinnhubProfile,
  FinnhubQuote,
} from "@/lib/finnhub";

/** Complete Finnhub payload bundle for one watchlist symbol. */
export interface StockFinnhubBundle {
  symbol: string;
  quote: FinnhubQuote | null;
  profile: FinnhubProfile | null;
  companyNews: FinnhubNewsItem[];
  quoteError?: string | null;
  profileError?: string | null;
  companyNewsError?: string | null;
}

export type StockBundleMap = Record<string, StockFinnhubBundle>;

export interface MarketFinnhubDump {
  fetchedAt: string | null;
  stocks: StockBundleMap;
  generalNews: FinnhubNewsItem[];
  generalNewsError?: string | null;
}
