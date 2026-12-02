"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import {
  FinnhubError,
  fetchCompanyNews,
  fetchCompanyProfile,
  fetchGeneralNews,
  fetchQuote,
  isValidQuote,
  type FinnhubNewsItem,
  type FinnhubQuote,
} from "@/lib/finnhub";
import type {
  MarketFinnhubDump,
  StockBundleMap,
  StockFinnhubBundle,
} from "@/site/types";

type FlashMap = Record<string, "up" | "down" | null>;
type StatusKey = "placeholderKey" | "quoteError" | "rateLimited" | null;

interface UseFinnhubMarketDataArgs {
  symbols: string[];
  enabled: boolean;
  refreshToken: number;
}

async function loadSymbolBundle(symbol: string): Promise<StockFinnhubBundle> {
  const [quoteResult, profileResult, newsResult] = await Promise.allSettled([
    fetchQuote(symbol, FINNHUB_API_KEY),
    fetchCompanyProfile(symbol, FINNHUB_API_KEY),
    fetchCompanyNews(symbol, FINNHUB_API_KEY, 7),
  ]);

  return {
    symbol,
    quote: quoteResult.status === "fulfilled" ? quoteResult.value : null,
    profile:
      profileResult.status === "fulfilled" ? (profileResult.value ?? null) : null,
    companyNews:
      newsResult.status === "fulfilled" && Array.isArray(newsResult.value)
        ? newsResult.value
        : [],
    quoteError:
      quoteResult.status === "rejected"
        ? quoteResult.reason instanceof FinnhubError
          ? `HTTP ${quoteResult.reason.status ?? "?"}`
          : "fetch failed"
        : null,
    profileError:
      profileResult.status === "rejected"
        ? profileResult.reason instanceof FinnhubError
          ? `HTTP ${profileResult.reason.status ?? "?"}`
          : "fetch failed"
        : null,
    companyNewsError:
      newsResult.status === "rejected"
        ? newsResult.reason instanceof FinnhubError
          ? `HTTP ${newsResult.reason.status ?? "?"}`
          : "fetch failed"
        : null,
  };
}

export function useFinnhubMarketData({
  symbols,
  enabled,
  refreshToken,
}: UseFinnhubMarketDataArgs) {
  const [stocks, setStocks] = useState<StockBundleMap>({});
  const [generalNews, setGeneralNews] = useState<FinnhubNewsItem[]>([]);
  const [generalNewsError, setGeneralNewsError] = useState<string | null>(null);
  const [flashMap, setFlashMap] = useState<FlashMap>({});
  const [loading, setLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [statusKey, setStatusKey] = useState<StatusKey>(null);

  const symbolsRef = useRef(symbols);
  symbolsRef.current = symbols;
  const symbolKey = symbols.join("|");

  const flashQuotes = useCallback(
    (
      previous: StockBundleMap,
      nextQuotes: Record<string, FinnhubQuote | null>,
    ) => {
      const flashes: FlashMap = {};
      for (const [symbol, quote] of Object.entries(nextQuotes)) {
        const prev = previous[symbol]?.quote ?? null;
        if (
          quote &&
          prev &&
          Number.isFinite(prev.c) &&
          Number.isFinite(quote.c) &&
          quote.c !== prev.c
        ) {
          flashes[symbol] = quote.c > prev.c ? "up" : "down";
        } else {
          flashes[symbol] = null;
        }
      }
      setFlashMap(flashes);
      window.setTimeout(() => {
        setFlashMap((current) => {
          const cleared: FlashMap = {};
          for (const key of Object.keys(current)) cleared[key] = null;
          return cleared;
        });
      }, 900);
    },
    [],
  );

  const loadAll = useCallback(async () => {
    if (!enabled) return;

    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setStatusKey("placeholderKey");
      setStocks({});
      setGeneralNews([]);
      return;
    }

    const activeSymbols = symbolsRef.current;
    setLoading(true);
    setDetailsLoading(true);

    try {
      const stockPromise =
        activeSymbols.length === 0
          ? Promise.resolve([] as StockFinnhubBundle[])
          : Promise.all(activeSymbols.map((symbol) => loadSymbolBundle(symbol)));

      const [bundles, newsOutcome] = await Promise.all([
        stockPromise,
        fetchGeneralNews(FINNHUB_API_KEY).then(
          (items) => ({ ok: true as const, items }),
          (err) => ({ ok: false as const, err }),
        ),
      ]);

      const nextMap: StockBundleMap = {};
      const nextQuotes: Record<string, FinnhubQuote | null> = {};
      for (const bundle of bundles) {
        nextMap[bundle.symbol] = bundle;
        nextQuotes[bundle.symbol] = isValidQuote(bundle.quote)
          ? bundle.quote
          : null;
      }

      setStocks((previous) => {
        flashQuotes(previous, nextQuotes);
        return nextMap;
      });

      if (newsOutcome.ok) {
        setGeneralNews(Array.isArray(newsOutcome.items) ? newsOutcome.items : []);
        setGeneralNewsError(null);
      } else {
        setGeneralNews([]);
        setGeneralNewsError(
          newsOutcome.err instanceof FinnhubError
            ? `HTTP ${newsOutcome.err.status ?? "?"}`
            : "fetch failed",
        );
      }

      if (
        activeSymbols.length > 0 &&
        bundles.every((bundle) => !isValidQuote(bundle.quote))
      ) {
        setStatusKey("quoteError");
      } else {
        setStatusKey(null);
      }

      setLastUpdated(new Date());
    } catch (err) {
      const status = err instanceof FinnhubError ? err.status : undefined;
      setStatusKey(
        status === 401 || status === 403 || status === 429
          ? "rateLimited"
          : "quoteError",
      );
    } finally {
      setLoading(false);
      setDetailsLoading(false);
    }
  }, [enabled, flashQuotes]);

  const refreshQuotesOnly = useCallback(async () => {
    if (!enabled || !hasValidFinnhubKey(FINNHUB_API_KEY)) return;
    const activeSymbols = symbolsRef.current;
    if (activeSymbols.length === 0) return;

    try {
      const entries = await Promise.all(
        activeSymbols.map(async (symbol) => {
          try {
            return [symbol, await fetchQuote(symbol, FINNHUB_API_KEY)] as const;
          } catch {
            return [symbol, null] as const;
          }
        }),
      );

      setStocks((previous) => {
        const next: StockBundleMap = { ...previous };
        const nextQuotes: Record<string, FinnhubQuote | null> = {};

        for (const [symbol, quote] of entries) {
          nextQuotes[symbol] = isValidQuote(quote) ? quote : null;
          next[symbol] = {
            ...(previous[symbol] ?? {
              symbol,
              quote: null,
              profile: null,
              companyNews: [],
            }),
            quote,
            quoteError: quote ? null : previous[symbol]?.quoteError ?? null,
          };
        }

        flashQuotes(previous, nextQuotes);
        return next;
      });

      setLastUpdated(new Date());
    } catch {
      // keep prior quote data
    }
  }, [enabled, flashQuotes]);

  useEffect(() => {
    if (!enabled) return;
    void loadAll();
  }, [enabled, symbolKey, refreshToken, loadAll]);

  useEffect(() => {
    if (!enabled || !symbolKey) return;
    const timer = window.setInterval(() => {
      void refreshQuotesOnly();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [enabled, symbolKey, refreshQuotesOnly]);

  const quotes = useMemo(() => {
    const map: Record<string, FinnhubQuote | null> = {};
    for (const [symbol, bundle] of Object.entries(stocks)) {
      map[symbol] = isValidQuote(bundle.quote) ? bundle.quote : null;
    }
    return map;
  }, [stocks]);

  const dump: MarketFinnhubDump = useMemo(
    () => ({
      fetchedAt: lastUpdated ? lastUpdated.toISOString() : null,
      stocks,
      generalNews,
      generalNewsError,
    }),
    [lastUpdated, stocks, generalNews, generalNewsError],
  );

  return {
    stocks,
    quotes,
    flashMap,
    generalNews,
    generalNewsError,
    dump,
    loading,
    detailsLoading,
    lastUpdated,
    statusKey,
    reload: loadAll,
  };
}
