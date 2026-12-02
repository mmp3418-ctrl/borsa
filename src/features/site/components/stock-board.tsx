"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ExternalLink,
  Newspaper,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { DynamicAllFieldsPanel } from "@/features/site/components/dynamic-all-fields-panel";
import { useLocale } from "@/components/locale-provider";
import {
  InspectorNotes,
  NotesBadge,
  StockCardNotes,
} from "@/features/site/components/stock-notes";
import { hasValidFinnhubKey } from "@/config/finnhub";
import {
  fetchCompanyNews,
  fetchCompanyProfile,
  formatChange,
  formatLyd,
  formatPercent,
  formatUsd,
  isValidQuote,
  type FinnhubNewsItem,
  type FinnhubProfile,
  type FinnhubQuote,
} from "@/lib/finnhub";
import { predictionsForSymbol } from "@/lib/predictions";
import type { MarketPrediction, WatchlistStock } from "@/types/platform";

interface StockBoardProps {
  usdToLydRate: number;
  watchlist: WatchlistStock[];
  predictions: MarketPrediction[];
  quotes: Record<string, FinnhubQuote | null>;
  flashMap: Record<string, "up" | "down" | null>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  hydrated: boolean;
  error: string | null;
}

export function StockBoard({
  usdToLydRate,
  watchlist,
  predictions,
  quotes,
  flashMap,
  selectedId,
  onSelect,
  hydrated,
  error,
}: StockBoardProps) {
  const { locale, tr } = useLocale();

  const activeStocks = useMemo(
    () =>
      [...watchlist]
        .filter((stock) => stock.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [watchlist],
  );

  const selectedStock =
    activeStocks.find((stock) => stock.id === selectedId) ??
    activeStocks[0] ??
    null;

  const selectedQuote = selectedStock
    ? quotes[selectedStock.symbol] ?? null
    : null;

  const selectedNotes = useMemo(
    () =>
      selectedStock
        ? predictionsForSymbol(predictions, selectedStock.symbol)
        : [],
    [predictions, selectedStock],
  );

  useEffect(() => {
    if (activeStocks.length === 0) return;
    const stillExists = activeStocks.some((stock) => stock.id === selectedId);
    if (!selectedId || !stillExists) {
      onSelect(activeStocks[0].id);
    }
  }, [activeStocks, selectedId, onSelect]);

  if (!hydrated) {
    return (
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-72 animate-pulse rounded-2xl bg-[var(--skeleton-from)]" />
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
          <TrendingUp className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("live")}</span>
        </div>
        <h2 className="text-2xl font-bold text-[var(--foreground)]">
          {tr("watchlistTitle")}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {tr("watchlistSubtitle")}
        </p>
      </div>

      {!hasValidFinnhubKey() && (
        <div className="mb-4 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {tr("placeholderKey")}
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {activeStocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
          <p className="text-[var(--muted)]">{tr("emptyWatchlist")}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {tr("emptyWatchlistHint")}{" "}
            <Link href="/admin" className="font-medium text-[var(--accent)]">
              {tr("admin")}
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_1.05fr]">
          <div className="grid gap-3 sm:grid-cols-2">
            {activeStocks.map((stock) => {
              const quote = quotes[stock.symbol];
              const valid = isValidQuote(quote);
              const positive = (quote?.dp ?? 0) >= 0;
              const selected = selectedStock?.id === stock.id;
              const flash = flashMap[stock.symbol];
              const notes = predictionsForSymbol(predictions, stock.symbol);
              const name =
                locale === "en"
                  ? stock.nameEn || stock.nameAr
                  : stock.nameAr || stock.nameEn;

              return (
                <div
                  key={stock.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(stock.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(stock.id);
                    }
                  }}
                  className={`group cursor-pointer rounded-2xl border p-4 text-start shadow-[var(--shadow)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/30"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40"
                  } ${flash === "up" ? "flash-up" : flash === "down" ? "flash-down" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`relative flex h-2 w-2 shrink-0 ${
                            valid ? "" : "opacity-40"
                          }`}
                          title={valid ? tr("liveStatus") : tr("offlineStatus")}
                        >
                          {valid && (
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-50" />
                          )}
                          <span
                            className={`relative inline-flex h-2 w-2 rounded-full ${
                              valid
                                ? "live-dot bg-[var(--accent)]"
                                : "bg-[var(--muted)]"
                            }`}
                          />
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                          {valid ? tr("liveStatus") : tr("offlineStatus")}
                        </span>
                        <NotesBadge count={notes.length} />
                      </div>
                      <h3 className="truncate font-bold text-[var(--foreground)]">
                        {name}
                      </h3>
                      <p
                        className="mt-1 text-xs font-semibold text-[var(--accent)]"
                        dir="ltr"
                      >
                        {stock.symbol}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums ${
                        !valid
                          ? "bg-[var(--surface-muted)] text-[var(--muted)]"
                          : positive
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-red-500/15 text-red-600 dark:text-red-400"
                      }`}
                      dir="ltr"
                    >
                      {valid ? (
                        positive ? (
                          <TrendingUp className="h-3.5 w-3.5" />
                        ) : (
                          <TrendingDown className="h-3.5 w-3.5" />
                        )
                      ) : null}
                      {valid ? formatPercent(quote!.dp) : tr("naValue")}
                    </span>
                  </div>

                  <div className="mt-4">
                    <p
                      className="text-2xl font-bold tabular-nums text-[var(--foreground)]"
                      dir="ltr"
                    >
                      {valid ? formatUsd(quote!.c) : tr("naValue")}
                    </p>
                    <p className="mt-1 text-sm tabular-nums text-[var(--muted)]">
                      {valid
                        ? formatLyd(quote!.c, usdToLydRate, locale)
                        : tr("naValue")}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--muted)]">
                    <span className="tabular-nums" dir="ltr">
                      {valid ? `$${formatChange(quote!.d)}` : tr("naValue")}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${
                        selected
                          ? "bg-[var(--orange)]"
                          : "bg-[var(--border)] group-hover:bg-[var(--accent)]/50"
                      }`}
                    />
                  </div>

                  <StockCardNotes notes={notes} usdToLydRate={usdToLydRate} />
                </div>
              );
            })}
          </div>

          <StockInspector
            stock={selectedStock}
            quote={selectedQuote}
            notes={selectedNotes}
            usdToLydRate={usdToLydRate}
          />
        </div>
      )}
    </section>
  );
}

function StockInspector({
  stock,
  quote,
  notes,
  usdToLydRate,
}: {
  stock: WatchlistStock | null;
  quote: FinnhubQuote | null;
  notes: MarketPrediction[];
  usdToLydRate: number;
}) {
  const { locale, tr } = useLocale();
  const valid = isValidQuote(quote);
  const [rangeFlash, setRangeFlash] = useState(false);
  const [profile, setProfile] = useState<FinnhubProfile | null>(null);
  const [companyNews, setCompanyNews] = useState<FinnhubNewsItem[]>([]);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!valid) return;
    setRangeFlash(true);
    const timer = window.setTimeout(() => setRangeFlash(false), 700);
    return () => window.clearTimeout(timer);
  }, [quote?.c, quote?.l, quote?.h, valid]);

  useEffect(() => {
    if (!stock?.symbol || !hasValidFinnhubKey()) {
      setProfile(null);
      setCompanyNews([]);
      setProfileError(null);
      setNewsError(null);
      return;
    }

    let cancelled = false;
    const symbol = stock.symbol;

    const load = async () => {
      setDetailLoading(true);
      setProfileError(null);
      setNewsError(null);

      const [profileResult, newsResult] = await Promise.allSettled([
        fetchCompanyProfile(symbol),
        fetchCompanyNews(symbol, undefined, 7),
      ]);

      if (cancelled) return;

      if (profileResult.status === "fulfilled") {
        setProfile(profileResult.value ?? null);
      } else {
        setProfile(null);
        setProfileError(tr("profileError"));
      }

      if (newsResult.status === "fulfilled") {
        setCompanyNews(
          Array.isArray(newsResult.value) ? newsResult.value : [],
        );
      } else {
        setCompanyNews([]);
        setNewsError(tr("companyNewsError"));
      }

      setDetailLoading(false);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [stock?.symbol, tr]);

  if (!stock) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--muted)]">
        {tr("inspectorHint")}
      </div>
    );
  }

  const name =
    locale === "en"
      ? stock.nameEn || stock.nameAr
      : stock.nameAr || stock.nameEn;

  const low = quote?.l ?? 0;
  const high = quote?.h ?? 0;
  const current = quote?.c ?? 0;
  const span = high - low;
  const position =
    valid && span > 0
      ? Math.min(100, Math.max(0, ((current - low) / span) * 100))
      : 50;
  const positive = (quote?.dp ?? 0) >= 0;

  return (
    <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--orange)]">
          <Activity className="h-5 w-5" />
          <h3 className="text-lg font-bold text-[var(--foreground)]">
            {tr("inspectorTitle")}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <NotesBadge count={notes.length} />
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                valid ? "live-dot bg-[var(--accent)]" : "bg-[var(--muted)]"
              }`}
            />
            {valid ? tr("liveStatus") : tr("offlineStatus")}
          </span>
        </div>
      </div>

      <div className="mb-5 flex items-start gap-3">
        {profile?.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={String(profile.logo)}
            alt=""
            className="h-12 w-12 rounded-xl border border-[var(--border)] bg-white object-contain p-1"
          />
        ) : null}
        <div className="min-w-0">
          <p className="text-xl font-bold">{name}</p>
          <p className="mt-1 text-sm font-semibold text-[var(--accent)]" dir="ltr">
            {stock.symbol}
          </p>
          {profile?.exchange ? (
            <p className="mt-1 text-xs text-[var(--muted)]" dir="ltr">
              {String(profile.exchange)}
              {profile.finnhubIndustry
                ? ` · ${String(profile.finnhubIndustry)}`
                : ""}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mb-5 rounded-xl bg-[var(--surface-muted)] p-4">
        <p className="text-xs text-[var(--muted)]">{tr("currentPrice")}</p>
        <p
          className={`mt-1 text-3xl font-bold tabular-nums ${
            rangeFlash ? (positive ? "flash-up" : "flash-down") : ""
          }`}
          dir="ltr"
        >
          {valid ? formatUsd(current) : tr("naValue")}
        </p>
        <p className="mt-1 text-sm tabular-nums text-[var(--muted)]">
          {valid ? formatLyd(current, usdToLydRate, locale) : tr("naValue")}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 text-sm">
        <Metric
          label={tr("change")}
          value={valid ? `$${formatChange(quote!.d)}` : tr("naValue")}
          tone={valid ? (positive ? "up" : "down") : undefined}
        />
        <Metric
          label={tr("percent")}
          value={valid ? formatPercent(quote!.dp) : tr("naValue")}
          tone={valid ? (positive ? "up" : "down") : undefined}
        />
        <Metric
          label={tr("dayHigh")}
          value={valid ? formatUsd(quote!.h) : tr("naValue")}
        />
        <Metric
          label={tr("dayLow")}
          value={valid ? formatUsd(quote!.l) : tr("naValue")}
        />
        <Metric
          label={tr("open")}
          value={valid ? formatUsd(quote!.o) : tr("naValue")}
        />
        <Metric
          label={tr("prevClose")}
          value={valid ? formatUsd(quote!.pc) : tr("naValue")}
        />
      </div>

      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
          <span>{tr("intradayRange")}</span>
          <span className="tabular-nums" dir="ltr">
            {valid
              ? `${formatUsd(low)} → ${formatUsd(high)}`
              : tr("naValue")}
          </span>
        </div>
        <div className="relative h-3 overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div
            className="absolute inset-y-0 start-0 rounded-full bg-gradient-to-l from-[var(--accent)] to-[var(--orange)] opacity-80"
            style={{ width: "100%" }}
          />
          <div
            className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--orange-strong)] shadow transition-all duration-500"
            style={{
              insetInlineStart: `calc(${position}% - 0.5rem)`,
            }}
          />
        </div>
      </div>

      <div className="mb-6 border-t border-[var(--border)] pt-5">
        <InspectorNotes notes={notes} usdToLydRate={usdToLydRate} />
      </div>

      <div className="mb-6 space-y-6 border-t border-[var(--border)] pt-5">
        <DynamicAllFieldsPanel
          payload={quote as Record<string, unknown> | null}
          title={tr("allQuoteFields")}
          usdToLydRate={usdToLydRate}
          preferKeys={["c", "d", "dp", "h", "l", "o", "pc", "t"]}
        />

        {profileError ? (
          <p className="text-sm text-[var(--orange)]">{profileError}</p>
        ) : null}

        {detailLoading && !profile ? (
          <div className="h-28 animate-pulse rounded-xl bg-[var(--skeleton-from)]" />
        ) : (
          <DynamicAllFieldsPanel
            payload={profile as Record<string, unknown> | null}
            title={tr("companyProfile")}
            preferKeys={[
              "name",
              "ticker",
              "exchange",
              "currency",
              "country",
              "finnhubIndustry",
              "marketCapitalization",
              "shareOutstanding",
              "ipo",
              "weburl",
              "phone",
              "logo",
            ]}
          />
        )}
      </div>

      <div className="border-t border-[var(--border)] pt-5">
        <div className="mb-3 flex items-center gap-2 text-[var(--accent)]">
          <Newspaper className="h-4 w-4" />
          <h4 className="text-sm font-semibold text-[var(--foreground)]">
            {tr("companyNews")}
          </h4>
        </div>

        {newsError ? (
          <p className="mb-3 text-sm text-[var(--orange)]">{newsError}</p>
        ) : null}

        {detailLoading && companyNews.length === 0 ? (
          <div className="space-y-2">
            <div className="h-16 animate-pulse rounded-xl bg-[var(--skeleton-from)]" />
            <div className="h-16 animate-pulse rounded-xl bg-[var(--skeleton-from)]" />
          </div>
        ) : companyNews.length === 0 ? (
          <p className="mb-4 text-sm text-[var(--muted)]">
            {tr("emptyCompanyNews")}
          </p>
        ) : (
          <ul className="mb-4 space-y-3">
            {companyNews.map((item) => (
              <li
                key={`${item.id}-${item.datetime}`}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3"
              >
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block"
                >
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-[var(--muted)]">
                    <span>{item.source || tr("naValue")}</span>
                    <ExternalLink className="h-3 w-3 text-[var(--orange)] opacity-70" />
                  </div>
                  <p className="text-sm font-semibold leading-6 text-[var(--foreground)] group-hover:text-[var(--accent)]">
                    {item.headline || tr("naValue")}
                  </p>
                  {item.summary ? (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--muted)]">
                      {item.summary}
                    </p>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        )}

        <DynamicAllFieldsPanel
          payload={companyNews}
          title={tr("allCompanyNewsFields")}
          preferKeys={[
            "headline",
            "summary",
            "source",
            "datetime",
            "category",
            "related",
            "url",
            "image",
            "id",
          ]}
        />
      </div>
    </aside>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down";
}) {
  const toneClass =
    tone === "up"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "down"
        ? "text-red-600 dark:text-red-400"
        : "text-[var(--foreground)]";

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className={`mt-1 font-semibold tabular-nums ${toneClass}`} dir="ltr">
        {value}
      </p>
    </div>
  );
}
