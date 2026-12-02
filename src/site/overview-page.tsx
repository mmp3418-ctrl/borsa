"use client";

import { useCallback, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import { Hero } from "@/site/components/hero";
import { LiveBoard } from "@/site/components/live-board";
import { NotesSection } from "@/site/components/notes";
import { SiteShell } from "@/site/components/site-shell";
import { StockSearch } from "@/site/components/stock-search";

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

      <div className="space-y-2 pb-12">
        <LiveBoard
          watchlist={watchlist}
          predictions={predictions}
          usdToLydRate={usdToLydRate || 7.5}
          hydrated={hydrated}
          refreshToken={refreshToken}
          onQuotesRefreshed={onQuotesRefreshed}
        />

        <StockSearch />

        <NotesSection
          predictions={predictions}
          watchlist={watchlist}
          usdToLydRate={usdToLydRate || 7.5}
          hydrated={hydrated}
        />
      </div>
    </SiteShell>
  );
}
