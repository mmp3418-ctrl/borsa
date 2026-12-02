"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Newspaper } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import {
  fetchFullStockDump,
  isValidQuote,
  type EndpointResult,
  type FinnhubNewsItem,
  type FinnhubProfile,
  type FinnhubQuote,
} from "@/lib/finnhub";
import { predictionsForSymbol } from "@/lib/predictions";
import { PredictionCard } from "@/site/components/notes";
import {
  BasicMetricsSummary,
  ProfileSummary,
  QuoteMetricsGrid,
  RecommendationsSummary,
} from "@/site/components/readable-metrics";
import { SiteShell } from "@/site/components/site-shell";

interface StockDetailsPageProps {
  symbol: string;
}

export function StockDetailsPage({ symbol }: StockDetailsPageProps) {
  const normalized = symbol.trim().toUpperCase();
  const { locale, tr } = useLocale();
  const { watchlist, predictions, usdToLydRate, hydrated } = usePlatformStore();

  const [dump, setDump] = useState<Record<string, EndpointResult>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const stockMeta = useMemo(
    () =>
      watchlist.find(
        (s) => s.symbol.trim().toUpperCase() === normalized,
      ) ?? null,
    [watchlist, normalized],
  );

  const notes = useMemo(
    () => predictionsForSymbol(predictions, normalized),
    [predictions, normalized],
  );

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    const load = async () => {
      if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
        setError(tr("placeholderKey"));
        setDump({});
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const result = await fetchFullStockDump(normalized, FINNHUB_API_KEY);
        if (!cancelled) setDump(result);
      } catch {
        if (!cancelled) setError(tr("quoteError"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [hydrated, normalized, refreshToken, tr]);

  const quote = (dump.quote?.data ?? null) as FinnhubQuote | null;
  const profile = (dump.profile2?.data ?? null) as FinnhubProfile | null;
  const companyNews = Array.isArray(dump.companyNews?.data)
    ? (dump.companyNews!.data as FinnhubNewsItem[])
    : [];

  const title =
    locale === "en"
      ? stockMeta?.nameEn || stockMeta?.nameAr || profile?.name || normalized
      : stockMeta?.nameAr || stockMeta?.nameEn || profile?.name || normalized;

  return (
    <SiteShell
      refreshing={loading}
      onRefresh={() => setRefreshToken((v) => v + 1)}
    >
      <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {tr("backOverview")}
        </Link>

        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {profile?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={String(profile.logo)}
                alt=""
                className="h-14 w-14 rounded-2xl border border-[var(--border)] bg-white object-contain p-1"
              />
            ) : null}
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
              <p className="mt-1 text-sm font-semibold text-[var(--accent)]" dir="ltr">
                {normalized}
              </p>
              {profile?.exchange ? (
                <p className="mt-1 text-sm text-[var(--muted)]" dir="ltr">
                  {String(profile.exchange)}
                  {profile.finnhubIndustry
                    ? ` · ${String(profile.finnhubIndustry)}`
                    : ""}
                </p>
              ) : null}
            </div>
          </div>
          <Link
            href={`/data-dump?symbol=${encodeURIComponent(normalized)}`}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium hover:bg-[var(--hover)]"
          >
            {tr("openRawDump")}
          </Link>
        </div>

        {error ? (
          <div className="mb-6 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
            {error}
          </div>
        ) : null}

        {loading && !isValidQuote(quote) ? (
          <div className="h-40 animate-pulse rounded-2xl bg-[var(--skeleton-from)]" />
        ) : (
          <QuoteMetricsGrid
            quote={quote}
            usdToLydRate={usdToLydRate || 7.5}
          />
        )}

        <div className="mt-10 space-y-10">
          <section>
            <h2 className="mb-4 text-xl font-bold">{tr("attachedNotes")}</h2>
            {notes.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">{tr("noAttachedNotes")}</p>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {notes.map((item) => (
                  <PredictionCard
                    key={item.id}
                    item={item}
                    usdToLydRate={usdToLydRate || 7.5}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold">{tr("companyProfile")}</h2>
            {dump.profile2 && !dump.profile2.ok ? (
              <p className="text-sm text-[var(--orange)]">
                {dump.profile2.error || tr("endpointFailed")}
              </p>
            ) : (
              <ProfileSummary profile={profile} />
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold">{tr("keyMetrics")}</h2>
            {dump.metric && !dump.metric.ok ? (
              <p className="text-sm text-[var(--orange)]">
                {dump.metric.error || tr("endpointFailed")}
              </p>
            ) : (
              <BasicMetricsSummary metricPayload={dump.metric?.data ?? null} />
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold">{tr("recommendations")}</h2>
            {dump.recommendation && !dump.recommendation.ok ? (
              <p className="text-sm text-[var(--orange)]">
                {dump.recommendation.error || tr("endpointFailed")}
              </p>
            ) : (
              <RecommendationsSummary
                recommendations={dump.recommendation?.data ?? null}
              />
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center gap-2">
              <Newspaper className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="text-xl font-bold">{tr("companyNews")}</h2>
            </div>
            {dump.companyNews && !dump.companyNews.ok ? (
              <p className="text-sm text-[var(--orange)]">
                {dump.companyNews.error || tr("endpointFailed")}
              </p>
            ) : companyNews.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">{tr("emptyCompanyNews")}</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {companyNews.slice(0, 9).map((item, index) => (
                  <a
                    key={`${item.id ?? index}-${item.datetime ?? index}`}
                    href={String(item.url ?? "#")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] transition-transform hover:-translate-y-0.5"
                  >
                    <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
                      <span>{String(item.source ?? tr("naValue"))}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-[var(--orange)]" />
                    </div>
                    <h3 className="line-clamp-3 text-sm font-semibold leading-6 group-hover:text-[var(--accent)]">
                      {String(item.headline ?? tr("naValue"))}
                    </h3>
                    {item.summary ? (
                      <p className="mt-2 line-clamp-3 text-xs leading-5 text-[var(--muted)]">
                        {String(item.summary)}
                      </p>
                    ) : null}
                  </a>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </SiteShell>
  );
}
