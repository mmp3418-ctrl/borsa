"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import {
  formatChange,
  formatLyd,
  formatPercent,
  formatUsd,
  isValidQuote,
  softFinnhubFetch,
  type FinnhubQuote,
} from "@/lib/finnhub";
import { predictionsForSymbol } from "@/lib/predictions";
import { CardNotes, NotesBadge } from "@/site/components/notes";
import type { MarketPrediction, WatchlistStock } from "@/types/platform";

type QuoteMap = Record<string, FinnhubQuote | null>;
type FlashMap = Record<string, "up" | "down" | null>;

interface LiveBoardProps {
  watchlist: WatchlistStock[];
  predictions: MarketPrediction[];
  usdToLydRate: number;
  hydrated: boolean;
  refreshToken?: number;
  onQuotesRefreshed?: (at: Date) => void;
}

function friendlyQuoteError(
  locale: "ar" | "en",
  keyMissing: boolean,
): string {
  if (keyMissing) {
    return locale === "ar"
      ? "تعذر تحديث الأسعار حالياً. يتم عرض الأسهم النشطة من القائمة المحفوظة."
      : "Prices could not be updated right now. Showing your saved active stocks.";
  }
  return locale === "ar"
    ? "تعذر تحديث بعض الأسعار. يمكنك متابعة الأسهم النشطة وفتح التفاصيل."
    : "Some prices could not be updated. You can still browse active stocks.";
}

export function LiveBoard({
  watchlist,
  predictions,
  usdToLydRate,
  hydrated,
  refreshToken = 0,
  onQuotesRefreshed,
}: LiveBoardProps) {
  const { locale, tr } = useLocale();
  const router = useRouter();
  const [quotes, setQuotes] = useState<QuoteMap>({});
  const [flashMap, setFlashMap] = useState<FlashMap>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeStocks = useMemo(
    () =>
      [...watchlist]
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [watchlist],
  );

  const loadQuotes = useCallback(async () => {
    if (activeStocks.length === 0) {
      setQuotes({});
      setError(null);
      return;
    }

    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setError(friendlyQuoteError(locale, true));
      return;
    }

    setLoading(true);
    try {
      const entries = await Promise.all(
        activeStocks.map(async (stock) => {
          try {
            const result = await softFinnhubFetch<FinnhubQuote>(
              "quote",
              `/quote?symbol=${encodeURIComponent(stock.symbol)}`,
              FINNHUB_API_KEY,
            );
            return [
              stock.symbol,
              result.ok && isValidQuote(result.data) ? result.data : null,
            ] as const;
          } catch {
            return [stock.symbol, null] as const;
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

      onQuotesRefreshed?.(new Date());
      const allFailed = entries.every(([, q]) => !q);
      setError(allFailed ? friendlyQuoteError(locale, false) : null);
    } catch {
      setError(friendlyQuoteError(locale, false));
    } finally {
      setLoading(false);
    }
  }, [activeStocks, locale, onQuotesRefreshed]);

  useEffect(() => {
    if (!hydrated) return;
    void loadQuotes();
    const timer = window.setInterval(() => void loadQuotes(), 30_000);
    return () => window.clearInterval(timer);
  }, [hydrated, loadQuotes, refreshToken]);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {tr("watchlistTitle")}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {tr("watchlistSubtitle")}
          {loading ? ` · ${tr("loading")}` : ""}
        </p>
      </div>

      {error ? (
        <div className="mb-6 rounded-2xl border border-[var(--orange)]/25 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {error}
        </div>
      ) : null}

      {!hydrated ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl bg-[var(--skeleton-from)]"
            />
          ))}
        </div>
      ) : activeStocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-14 text-center">
          <p className="text-[var(--muted)]">{tr("emptyWatchlist")}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {tr("emptyWatchlistHint")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activeStocks.map((stock) => {
            const quote = quotes[stock.symbol];
            const valid = isValidQuote(quote);
            const positive = (quote?.dp ?? 0) >= 0;
            const flash = flashMap[stock.symbol];
            const notes = predictionsForSymbol(predictions, stock.symbol);
            const name =
              locale === "en"
                ? stock.nameEn || stock.nameAr
                : stock.nameAr || stock.nameEn;

            return (
              <article
                key={stock.id}
                role="link"
                tabIndex={0}
                onClick={() =>
                  router.push(`/stocks/${encodeURIComponent(stock.symbol)}`)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    router.push(
                      `/stocks/${encodeURIComponent(stock.symbol)}`,
                    );
                  }
                }}
                className={`group flex cursor-pointer flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent)]/45 hover:shadow-xl ${
                  flash === "up"
                    ? "flash-up"
                    : flash === "down"
                      ? "flash-down"
                      : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span
                        className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent)]"
                        dir="ltr"
                      >
                        {stock.symbol}
                      </span>
                      <NotesBadge count={notes.length} />
                    </div>
                    <h3 className="truncate text-lg font-bold leading-7">
                      {name}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums ${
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
                    {valid ? formatPercent(quote!.dp) : "—"}
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-xs text-[var(--muted)]">
                    {tr("currentPrice")}
                  </p>
                  <p className="mt-1 text-3xl font-bold tabular-nums" dir="ltr">
                    {valid ? formatUsd(quote!.c) : tr("naValue")}
                  </p>
                  <p className="mt-1 text-sm tabular-nums text-[var(--muted)]">
                    {valid
                      ? formatLyd(quote!.c, usdToLydRate, locale)
                      : tr("naValue")}
                  </p>
                  <p
                    className="mt-2 text-xs tabular-nums text-[var(--muted)]"
                    dir="ltr"
                  >
                    {valid
                      ? `${tr("change")}: $${formatChange(quote!.d)}`
                      : "—"}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-2">
                    <p className="text-[10px] text-[var(--muted)]">
                      {tr("dayHigh")}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums" dir="ltr">
                      {valid ? formatUsd(quote!.h) : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-2">
                    <p className="text-[10px] text-[var(--muted)]">
                      {tr("dayLow")}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums" dir="ltr">
                      {valid ? formatUsd(quote!.l) : "—"}
                    </p>
                  </div>
                </div>

                <CardNotes notes={notes} usdToLydRate={usdToLydRate} />

                <div className="mt-auto pt-5">
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)]">
                    {tr("viewDetails")}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
