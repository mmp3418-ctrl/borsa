"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import {
  fetchFullStockDump,
  isValidQuote,
  softFinnhubFetch,
  type EndpointResult,
  type FinnhubNewsItem,
  type FinnhubQuote,
} from "@/lib/finnhub";
import { ApiDumpPanel } from "@/site/components/api-dump-panel";
import { SiteHeader } from "@/site/components/header";
import { Hero } from "@/site/components/hero";
import { MarketNews } from "@/site/components/market-news";
import { NotesSection } from "@/site/components/notes";
import { SymbolExplorer } from "@/site/components/symbol-explorer";
import { WatchlistBoard } from "@/site/components/watchlist-board";
import { DEFAULT_WATCHLIST } from "@/types/platform";

type QuoteMap = Record<string, FinnhubQuote | null>;
type FlashMap = Record<string, "up" | "down" | null>;

export function SitePage() {
  const {
    platformNameAr,
    platformNameEn,
    heroSubtitleAr,
    heroSubtitleEn,
    usdToLydRate,
    watchlist,
    predictions,
    hydrated,
    updateState,
  } = usePlatformStore();
  const { locale, tr } = useLocale();

  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<QuoteMap>({});
  const [flashMap, setFlashMap] = useState<FlashMap>({});
  const [selectedDump, setSelectedDump] = useState<Record<string, EndpointResult>>({});
  const [generalNews, setGeneralNews] = useState<FinnhubNewsItem[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [loadingDump, setLoadingDump] = useState(false);
  const [bulkDumping, setBulkDumping] = useState(false);
  const [bulkDump, setBulkDump] = useState<Record<string, unknown> | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const platformName =
    locale === "en" ? platformNameEn || platformNameAr : platformNameAr || platformNameEn;
  const heroSubtitle =
    locale === "en" ? heroSubtitleEn || heroSubtitleAr : heroSubtitleAr || heroSubtitleEn;

  const activeSymbols = useMemo(
    () =>
      [...watchlist]
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((s) => s.symbol),
    [watchlist],
  );

  useEffect(() => {
    if (!hydrated) return;
    if (watchlist.length === 0) updateState({ watchlist: DEFAULT_WATCHLIST });
  }, [hydrated, watchlist.length, updateState]);

  useEffect(() => {
    if (!selectedSymbol && activeSymbols[0]) setSelectedSymbol(activeSymbols[0]);
  }, [activeSymbols, selectedSymbol]);

  const loadQuotes = useCallback(async () => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setQuoteError(tr("placeholderKey"));
      setQuotes({});
      return;
    }
    if (activeSymbols.length === 0) {
      setQuotes({});
      setQuoteError(null);
      return;
    }
    setLoadingQuotes(true);
    try {
      const entries = await Promise.all(
        activeSymbols.map(async (symbol) => {
          const result = await softFinnhubFetch<FinnhubQuote>(
            "quote",
            `/quote?symbol=${encodeURIComponent(symbol)}`,
            FINNHUB_API_KEY,
          );
          return [symbol, result.ok ? result.data : null] as const;
        }),
      );
      setQuotes((previous) => {
        const next: QuoteMap = {};
        const flashes: FlashMap = {};
        for (const [symbol, quote] of entries) {
          const usable = isValidQuote(quote) ? quote : null;
          next[symbol] = usable;
          const prev = previous[symbol];
          if (usable && prev && Number.isFinite(prev.c) && Number.isFinite(usable.c) && usable.c !== prev.c) {
            flashes[symbol] = usable.c > prev.c ? "up" : "down";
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
        return next;
      });
      setLastUpdated(new Date());
      setQuoteError(entries.every(([, q]) => !isValidQuote(q)) ? tr("quoteError") : null);
    } finally {
      setLoadingQuotes(false);
    }
  }, [activeSymbols, tr]);

  const loadGeneralNews = useCallback(async () => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setNewsError(tr("placeholderKey"));
      setGeneralNews([]);
      return;
    }
    const result = await softFinnhubFetch<FinnhubNewsItem[]>(
      "generalNews",
      "/news?category=general",
      FINNHUB_API_KEY,
    );
    if (result.ok && Array.isArray(result.data)) {
      setGeneralNews(result.data);
      setNewsError(null);
      setSelectedDump((prev) => ({ ...prev, generalNews: result }));
    } else {
      setGeneralNews([]);
      setNewsError(result.error || tr("newsError"));
      setSelectedDump((prev) => ({ ...prev, generalNews: result }));
    }
  }, [tr]);

  const loadSelectedDump = useCallback(async (symbol: string) => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setSelectedDump({});
      return;
    }
    setLoadingDump(true);
    try {
      const dump = await fetchFullStockDump(symbol, FINNHUB_API_KEY);
      const news = await softFinnhubFetch<FinnhubNewsItem[]>(
        "generalNews",
        "/news?category=general",
        FINNHUB_API_KEY,
      );
      setSelectedDump({ ...dump, generalNews: news });
      if (news.ok && Array.isArray(news.data)) {
        setGeneralNews(news.data);
        setNewsError(null);
      }
    } finally {
      setLoadingDump(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void loadQuotes();
    void loadGeneralNews();
    const timer = window.setInterval(() => { void loadQuotes(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [hydrated, loadQuotes, loadGeneralNews, refreshToken]);

  useEffect(() => {
    if (!hydrated || !selectedSymbol) return;
    void loadSelectedDump(selectedSymbol);
  }, [hydrated, selectedSymbol, refreshToken, loadSelectedDump]);

  const handleSelectSymbol = useCallback((symbol: string) => {
    const next = symbol.trim().toUpperCase();
    if (!next) return;
    setSelectedSymbol(next);
  }, []);

  const handleBulkDump = useCallback(async () => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY) || activeSymbols.length === 0) return;
    setBulkDumping(true);
    try {
      const entries = await Promise.all(
        activeSymbols.map(async (symbol) => [symbol, await fetchFullStockDump(symbol, FINNHUB_API_KEY)] as const),
      );
      const payload = {
        fetchedAt: new Date().toISOString(),
        stocks: Object.fromEntries(entries),
        generalNews,
      };
      setBulkDump(payload);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finnhub-watchlist-bulk-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBulkDumping(false);
    }
  }, [activeSymbols, generalNews]);

  const dumpForPanel = useMemo(() => {
    if (!bulkDump) return selectedDump;
    return {
      ...selectedDump,
      bulkWatchlist: {
        endpoint: "bulkWatchlist",
        ok: true,
        data: bulkDump,
        error: null,
      } satisfies EndpointResult,
    };
  }, [selectedDump, bulkDump]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteHeader
        platformName={platformName || tr("heroFallbackTitle")}
        usdToLydRate={usdToLydRate || 7.5}
        lastUpdated={lastUpdated}
        refreshing={loadingQuotes || loadingDump}
        onRefresh={() => setRefreshToken((v) => v + 1)}
      />
      <main>
        <Hero
          platformName={platformName || tr("heroFallbackTitle")}
          heroSubtitle={heroSubtitle || tr("heroFallbackSubtitle")}
        />
        <WatchlistBoard
          watchlist={watchlist}
          predictions={predictions}
          quotes={quotes}
          flashMap={flashMap}
          selectedSymbol={selectedSymbol}
          onSelectSymbol={handleSelectSymbol}
          selectedDump={selectedDump}
          usdToLydRate={usdToLydRate || 7.5}
          hydrated={hydrated}
          error={quoteError}
          detailsLoading={loadingDump}
        />
        <SymbolExplorer onSelectSymbol={handleSelectSymbol} selectedSymbol={selectedSymbol} />
        <NotesSection
          predictions={predictions}
          watchlist={watchlist}
          usdToLydRate={usdToLydRate || 7.5}
          hydrated={hydrated}
        />
        <MarketNews hydrated={hydrated} news={generalNews} loading={loadingDump} error={newsError} />
        <ApiDumpPanel
          symbol={selectedSymbol}
          endpoints={dumpForPanel}
          loading={loadingDump}
          usdToLydRate={usdToLydRate || 7.5}
          onBulkDump={() => void handleBulkDump()}
          bulkDumping={bulkDumping}
        />
      </main>
      <footer className="mx-auto w-full max-w-7xl border-t border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)] sm:px-6 lg:px-8">
        {(platformName || tr("heroFallbackTitle")) + " — " + tr("footer")}
      </footer>
    </div>
  );
}

export const HomePage = SitePage;