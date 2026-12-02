"use client";

import { useCallback, useMemo, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import { FullDataDump } from "@/site/components/full-data-dump";
import { HeroSection } from "@/site/components/hero-section";
import { NewsSection } from "@/site/components/news-section";
import { PredictionsSection } from "@/site/components/predictions-section";
import { SiteHeader } from "@/site/components/site-header";
import { StockBoard } from "@/site/components/stock-board";
import { useFinnhubMarketData } from "@/site/hooks/useFinnhubMarketData";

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

  const [selectedId, setSelectedId] = useState<string | null>(null);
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

  const {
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
  } = useFinnhubMarketData({
    symbols: activeSymbols,
    enabled: hydrated && hasValidFinnhubKey(FINNHUB_API_KEY),
    refreshToken,
  });

  const selectedStock = useMemo(() => {
    const active = [...watchlist]
      .filter((stock) => stock.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return active.find((stock) => stock.id === selectedId) ?? active[0] ?? null;
  }, [watchlist, selectedId]);

  const handleManualRefresh = useCallback(() => {
    setRefreshToken((value) => value + 1);
  }, []);

  const boardError =
    !hasValidFinnhubKey(FINNHUB_API_KEY)
      ? tr("placeholderKey")
      : statusKey
        ? tr(statusKey)
        : null;

  const newsErrorMessage = generalNewsError
    ? tr("newsError")
    : !hasValidFinnhubKey(FINNHUB_API_KEY)
      ? tr("placeholderKey")
      : null;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <SiteHeader
        platformName={platformName || tr("heroFallbackTitle")}
        usdToLydRate={usdToLydRate}
        lastUpdated={lastUpdated}
        refreshing={loading || detailsLoading}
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
          stocks={stocks}
          flashMap={flashMap}
          selectedId={selectedId}
          onSelect={setSelectedId}
          hydrated={hydrated}
          error={boardError}
          detailsLoading={detailsLoading}
        />
        <PredictionsSection
          predictions={predictions}
          watchlist={watchlist}
          usdToLydRate={usdToLydRate}
          hydrated={hydrated}
        />
        <NewsSection
          hydrated={hydrated}
          news={generalNews}
          loading={detailsLoading}
          error={newsErrorMessage}
        />
        <FullDataDump
          dump={dump}
          selectedSymbol={selectedStock?.symbol ?? null}
          usdToLydRate={usdToLydRate}
          loading={!hydrated || detailsLoading}
        />
      </main>
      <footer className="mx-auto w-full max-w-7xl border-t border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)] sm:px-6">
        {(platformName || tr("heroFallbackTitle")) + " — " + tr("footer")}
      </footer>
    </div>
  );
}

/** @deprecated Prefer `SitePage` */
export const HomePage = SitePage;
