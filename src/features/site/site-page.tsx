"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HeroSection } from "@/features/site/components/hero-section";
import { useLocale } from "@/components/locale-provider";
import { NewsSection } from "@/features/site/components/news-section";
import { PredictionsSection } from "@/features/site/components/predictions-section";
import { SiteHeader } from "@/features/site/components/site-header";
import { StockBoard } from "@/features/site/components/stock-board";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import {
  FinnhubError,
  fetchQuote,
  isValidQuote,
  type FinnhubQuote,
} from "@/lib/finnhub";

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
  } = usePlatformStore();
  const { locale, tr } = useLocale();

  const [quotes, setQuotes] = useState<QuoteMap>({});
  const [flashMap, setFlashMap] = useState<FlashMap>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const platformName =
    locale === "en"
      ? platformNameEn || platformNameAr
      : platformNameAr || platformNameEn;
  const heroSubtitle =
    locale === "en"
      ? heroSubtitleEn || heroSubtitleAr
      : heroSubtitleAr || heroSubtitleEn;

  const activeSymbols = useMemo(
    () =>
      [...watchlist]
        .filter((stock) => stock.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((stock) => stock.symbol),
    [watchlist],
  );

  const loadQuotes = useCallback(async () => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setError(tr("placeholderKey"));
      setQuotes({});
      return;
    }

    if (activeSymbols.length === 0) {
      setQuotes({});
      setError(null);
      return;
    }

    setLoading(true);

    try {
      const entries = await Promise.all(
        activeSymbols.map(async (symbol) => {
          try {
            const quote = await fetchQuote(symbol);
            return [symbol, isValidQuote(quote) ? quote : null] as const;
          } catch {
            return [symbol, null] as const;
          }
        }),
      );

      setQuotes((previous) => {
        const next: QuoteMap = {};
        const flashes: FlashMap = {};

        for (const [symbol, quote] of entries) {
          next[symbol] = quote;
          const prev = previous[symbol];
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

        return next;
      });

      setLastUpdated(new Date());

      if (entries.every(([, quote]) => quote === null)) {
        setError(tr("quoteError"));
      } else {
        setError(null);
      }
    } catch (err) {
      const status = err instanceof FinnhubError ? err.status : undefined;
      setError(
        status === 401 || status === 403 || status === 429
          ? tr("rateLimited")
          : tr("quoteError"),
      );
    } finally {
      setLoading(false);
    }
  }, [activeSymbols, tr]);

  const handleManualRefresh = useCallback(() => {
    setRefreshToken((value) => value + 1);
    void loadQuotes();
  }, [loadQuotes]);

  useEffect(() => {
    if (!hydrated) return;
    void loadQuotes();
    const timer = window.setInterval(() => {
      void loadQuotes();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [hydrated, loadQuotes]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteHeader
        platformName={platformName || tr("heroFallbackTitle")}
        usdToLydRate={usdToLydRate}
        lastUpdated={lastUpdated}
        refreshing={loading}
        onRefresh={handleManualRefresh}
      />
      <main>
        <HeroSection
          platformName={platformName || tr("heroFallbackTitle")}
          heroSubtitle={heroSubtitle || tr("heroFallbackSubtitle")}
        />
        <StockBoard
          usdToLydRate={usdToLydRate}
          watchlist={watchlist}
          predictions={predictions}
          quotes={quotes}
          flashMap={flashMap}
          selectedId={selectedId}
          onSelect={setSelectedId}
          hydrated={hydrated}
          error={error}
        />
        <PredictionsSection
          predictions={predictions}
          watchlist={watchlist}
          usdToLydRate={usdToLydRate}
          hydrated={hydrated}
        />
        <NewsSection hydrated={hydrated} refreshToken={refreshToken} />
      </main>
      <footer className="mx-auto w-full max-w-7xl border-t border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)] sm:px-6">
        {(platformName || tr("heroFallbackTitle")) + " — " + tr("footer")}
      </footer>
    </div>
  );
}

/** @deprecated Prefer `SitePage` */
export const HomePage = SitePage;
