"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import { Hero } from "@/site/components/hero";
import { NotesSection } from "@/site/components/notes";
import { SiteShell } from "@/site/components/site-shell";
import { StockBrowser } from "@/site/components/stock-browser";
import { DEFAULT_WATCHLIST } from "@/types/platform";

export function OverviewPage() {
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

  useEffect(() => {
    if (!hydrated) return;
    if (watchlist.length === 0) updateState({ watchlist: DEFAULT_WATCHLIST });
  }, [hydrated, watchlist.length, updateState]);

  const onQuotesRefreshed = useCallback((at: Date) => {
    setLastUpdated(at);
  }, []);

  return (
    <SiteShell
      lastUpdated={lastUpdated}
      refreshing={false}
      onRefresh={() => setRefreshToken((v) => v + 1)}
    >
      <Hero
        platformName={platformName || tr("heroFallbackTitle")}
        heroSubtitle={heroSubtitle || tr("heroFallbackSubtitle")}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-wrap gap-2 px-4 pt-8 sm:px-6 lg:px-8">
        <Link
          href="/news"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium hover:bg-[var(--hover)]"
        >
          {tr("navNews")}
        </Link>
        <Link
          href="/data-dump"
          className="rounded-xl bg-[var(--orange)] px-4 py-2 text-sm font-semibold text-white"
        >
          {tr("navDataDump")}
        </Link>
      </div>

      {!hydrated ? (
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-64 animate-pulse rounded-2xl bg-[var(--skeleton-from)]" />
        </div>
      ) : (
        <StockBrowser
          usdToLydRate={usdToLydRate || 7.5}
          predictions={predictions}
          onQuotesRefreshed={onQuotesRefreshed}
          refreshToken={refreshToken}
        />
      )}

      <NotesSection
        predictions={predictions}
        watchlist={watchlist}
        usdToLydRate={usdToLydRate || 7.5}
        hydrated={hydrated}
      />
    </SiteShell>
  );
}
