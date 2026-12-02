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
import { useLocale } from "@/components/locale-provider";
import { CardNotes, NotesBadge, PredictionCard } from "@/site/components/notes";
import { DeepFields } from "@/site/components/deep-fields";
import {
  formatChange,
  formatLyd,
  formatPercent,
  formatUsd,
  isValidQuote,
  type EndpointResult,
  type FinnhubNewsItem,
  type FinnhubQuote,
} from "@/lib/finnhub";
import { predictionsForSymbol } from "@/lib/predictions";
import type { MarketPrediction, WatchlistStock } from "@/types/platform";

interface WatchlistBoardProps {
  watchlist: WatchlistStock[];
  predictions: MarketPrediction[];
  quotes: Record<string, FinnhubQuote | null>;
  flashMap: Record<string, "up" | "down" | null>;
  selectedSymbol: string | null;
  onSelectSymbol: (symbol: string) => void;
  selectedDump: Record<string, EndpointResult>;
  usdToLydRate: number;
  hydrated: boolean;
  error: string | null;
  detailsLoading?: boolean;
}

export function WatchlistBoard({
  watchlist,
  predictions,
  quotes,
  flashMap,
  selectedSymbol,
  onSelectSymbol,
  selectedDump,
  usdToLydRate,
  hydrated,
  error,
  detailsLoading = false,
}: WatchlistBoardProps) {
  const { locale, tr } = useLocale();

  const activeStocks = useMemo(
    () =>
      [...watchlist]
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [watchlist],
  );

  const selectedStock =
    activeStocks.find((s) => s.symbol === selectedSymbol) ??
    activeStocks[0] ??
    null;

  useEffect(() => {
    if (!selectedStock) return;
    if (selectedSymbol !== selectedStock.symbol) {
      onSelectSymbol(selectedStock.symbol);
    }
  }, [selectedStock, selectedSymbol, onSelectSymbol]);

  if (!hydrated) {
    return (
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-72 animate-pulse rounded-2xl bg-[var(--skeleton-from)]" />
      </section>
    );
  }

  const selectedQuote = selectedStock
    ? quotes[selectedStock.symbol] ?? null
    : null;
  const selectedNotes = selectedStock
    ? predictionsForSymbol(predictions, selectedStock.symbol)
    : [];

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
          <TrendingUp className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("live")}</span>
        </div>
        <h2 className="text-2xl font-bold">{tr("watchlistTitle")}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{tr("watchlistSubtitle")}</p>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : null}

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
              const selected = selectedStock?.symbol === stock.symbol;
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
                  onClick={() => onSelectSymbol(stock.symbol)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectSymbol(stock.symbol);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-4 text-start shadow-[var(--shadow)] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/30"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40"
                  } ${flash === "up" ? "flash-up" : flash === "down" ? "flash-down" : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`relative flex h-2 w-2 ${valid ? "" : "opacity-40"}`}
                        >
                          {valid ? (
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-50" />
                          ) : null}
                          <span
                            className={`relative inline-flex h-2 w-2 rounded-full ${
                              valid ? "live-dot bg-[var(--accent)]" : "bg-[var(--muted)]"
                            }`}
                          />
                        </span>
                        <NotesBadge count={notes.length} />
                      </div>
                      <h3 className="truncate font-bold">{name}</h3>
                      <p className="mt-1 text-xs font-semibold text-[var(--accent)]" dir="ltr">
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

                  <p className="mt-4 text-2xl font-bold tabular-nums" dir="ltr">
                    {valid ? formatUsd(quote!.c) : tr("naValue")}
                  </p>
                  <p className="mt-1 text-sm tabular-nums text-[var(--muted)]">
                    {valid
                      ? formatLyd(quote!.c, usdToLydRate, locale)
                      : tr("naValue")}
                  </p>
                  <p className="mt-2 text-xs tabular-nums text-[var(--muted)]" dir="ltr">
                    {valid ? `$${formatChange(quote!.d)}` : tr("naValue")}
                  </p>

                  <CardNotes notes={notes} usdToLydRate={usdToLydRate} />
                </div>
              );
            })}
          </div>

          <Inspector
            stock={selectedStock}
            quote={selectedQuote}
            notes={selectedNotes}
            dump={selectedDump}
            usdToLydRate={usdToLydRate}
            loading={detailsLoading}
          />
        </div>
      )}
    </section>
  );
}

function Inspector({
  stock,
  quote,
  notes,
  dump,
  usdToLydRate,
  loading,
}: {
  stock: WatchlistStock | null;
  quote: FinnhubQuote | null;
  notes: MarketPrediction[];
  dump: Record<string, EndpointResult>;
  usdToLydRate: number;
  loading: boolean;
}) {
  const { locale, tr } = useLocale();
  const valid = isValidQuote(quote);
  const [flash, setFlash] = useState(false);
  const profile = (dump.profile2?.data ?? null) as Record<string, unknown> | null;
  const companyNews = Array.isArray(dump.companyNews?.data)
    ? (dump.companyNews.data as FinnhubNewsItem[])
    : [];

  useEffect(() => {
    if (!valid) return;
    setFlash(true);
    const t = window.setTimeout(() => setFlash(false), 700);
    return () => window.clearTimeout(t);
  }, [quote?.c, valid]);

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
        <NotesBadge count={notes.length} />
      </div>

      <div className="mb-4 flex items-start gap-3">
        {profile?.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={String(profile.logo)}
            alt=""
            className="h-12 w-12 rounded-xl border border-[var(--border)] bg-white object-contain p-1"
          />
        ) : null}
        <div>
          <p className="text-xl font-bold">{name}</p>
          <p className="mt-1 text-sm font-semibold text-[var(--accent)]" dir="ltr">
            {stock.symbol}
          </p>
        </div>
      </div>

      <div className="mb-5 rounded-xl bg-[var(--surface-muted)] p-4">
        <p className="text-xs text-[var(--muted)]">{tr("currentPrice")}</p>
        <p
          className={`mt-1 text-3xl font-bold tabular-nums ${flash ? (positive ? "flash-up" : "flash-down") : ""}`}
          dir="ltr"
        >
          {valid ? formatUsd(quote!.c) : tr("naValue")}
        </p>
        <p className="mt-1 text-sm tabular-nums text-[var(--muted)]">
          {valid ? formatLyd(quote!.c, usdToLydRate, locale) : tr("naValue")}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 text-sm">
        {[
          [tr("change"), valid ? `$${formatChange(quote!.d)}` : tr("naValue")],
          [tr("percent"), valid ? formatPercent(quote!.dp) : tr("naValue")],
          [tr("dayHigh"), valid ? formatUsd(quote!.h) : tr("naValue")],
          [tr("dayLow"), valid ? formatUsd(quote!.l) : tr("naValue")],
          [tr("open"), valid ? formatUsd(quote!.o) : tr("naValue")],
          [tr("prevClose"), valid ? formatUsd(quote!.pc) : tr("naValue")],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-xl border border-[var(--border)] px-3 py-3"
          >
            <p className="text-xs text-[var(--muted)]">{label}</p>
            <p className="mt-1 font-semibold tabular-nums" dir="ltr">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-6 space-y-3 border-t border-[var(--border)] pt-5">
        <h4 className="text-sm font-semibold">{tr("attachedNotes")}</h4>
        {notes.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">{tr("noAttachedNotes")}</p>
        ) : (
          notes.map((item) => (
            <PredictionCard
              key={item.id}
              item={item}
              usdToLydRate={usdToLydRate}
            />
          ))
        )}
      </div>

      {loading ? (
        <div className="h-28 animate-pulse rounded-xl bg-[var(--skeleton-from)]" />
      ) : (
        <div className="space-y-5 border-t border-[var(--border)] pt-5">
          <DeepFields
            payload={dump.quote?.data ?? quote}
            title={tr("allQuoteFields")}
            usdToLydRate={usdToLydRate}
          />
          <DeepFields
            payload={dump.profile2?.data ?? null}
            title={tr("companyProfile")}
          />
          <div>
            <div className="mb-3 flex items-center gap-2 text-[var(--accent)]">
              <Newspaper className="h-4 w-4" />
              <h4 className="text-sm font-semibold text-[var(--foreground)]">
                {tr("companyNews")}
              </h4>
            </div>
            {companyNews.length === 0 ? (
              <p className="mb-3 text-sm text-[var(--muted)]">
                {tr("emptyCompanyNews")}
              </p>
            ) : (
              <ul className="mb-3 space-y-2">
                {companyNews.slice(0, 5).map((item, i) => (
                  <li
                    key={`${item.id ?? i}-${item.datetime ?? i}`}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3"
                  >
                    <a
                      href={String(item.url ?? "#")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block"
                    >
                      <div className="mb-1 flex justify-between text-[10px] text-[var(--muted)]">
                        <span>{String(item.source ?? tr("naValue"))}</span>
                        <ExternalLink className="h-3 w-3 text-[var(--orange)]" />
                      </div>
                      <p className="text-sm font-semibold group-hover:text-[var(--accent)]">
                        {String(item.headline ?? tr("naValue"))}
                      </p>
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <DeepFields
              payload={dump.companyNews?.data ?? []}
              title={tr("allCompanyNewsFields")}
            />
          </div>
        </div>
      )}
    </aside>
  );
}
