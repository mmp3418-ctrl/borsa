"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Loader2,
  Search,
  TrendingDown,
  TrendingUp,
  Warehouse,
} from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import {
  formatChange,
  formatLyd,
  formatPercent,
  formatUsd,
  isValidQuote,
  searchSymbols,
  softFinnhubFetch,
  type FinnhubQuote,
  type FinnhubSymbolItem,
} from "@/lib/finnhub";
import { predictionsForSymbol } from "@/lib/predictions";
import { CardNotes, NotesBadge } from "@/site/components/notes";
import type { MarketPrediction } from "@/types/platform";

const EXCHANGES = ["US", "L", "TO", "HK", "T", "SS", "SZ", "PA", "DE", "AS"];
const PAGE_SIZE = 24;

type QuoteMap = Record<string, FinnhubQuote | null>;

interface StockBrowserProps {
  usdToLydRate: number;
  predictions: MarketPrediction[];
  onQuotesRefreshed?: (at: Date) => void;
  refreshToken?: number;
}

function symbolOf(item: FinnhubSymbolItem): string {
  return String(item.symbol ?? item.displaySymbol ?? "")
    .trim()
    .toUpperCase();
}

function nameOf(item: FinnhubSymbolItem): string {
  return String(item.description ?? item.displaySymbol ?? item.symbol ?? "");
}

export function StockBrowser({
  usdToLydRate,
  predictions,
  onQuotesRefreshed,
  refreshToken = 0,
}: StockBrowserProps) {
  const { locale, tr } = useLocale();
  const router = useRouter();

  const [exchange, setExchange] = useState("US");
  const [directory, setDirectory] = useState<FinnhubSymbolItem[]>([]);
  const [dirLoading, setDirLoading] = useState(false);
  const [dirError, setDirError] = useState<string | null>(null);

  const [filter, setFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FinnhubSymbolItem[] | null>(
    null,
  );
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [quotes, setQuotes] = useState<QuoteMap>({});
  const quotesRef = useRef<QuoteMap>({});
  const [quotesLoading, setQuotesLoading] = useState(false);

  useEffect(() => {
    quotesRef.current = quotes;
  }, [quotes]);

  const loadDirectory = useCallback(
    async (ex: string) => {
      if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
        setDirError(tr("placeholderKey"));
        setDirectory([]);
        return;
      }
      setDirLoading(true);
      setDirError(null);
      const result = await softFinnhubFetch<FinnhubSymbolItem[]>(
        "stock/symbol",
        `/stock/symbol?exchange=${encodeURIComponent(ex)}`,
        FINNHUB_API_KEY,
      );
      if (result.ok && Array.isArray(result.data)) {
        setDirectory(result.data);
      } else {
        setDirectory([]);
        setDirError(result.error || tr("symbolDirError"));
      }
      setVisibleCount(PAGE_SIZE);
      setSearchResults(null);
      setDirLoading(false);
    },
    [tr],
  );

  useEffect(() => {
    void loadDirectory(exchange);
  }, [exchange, loadDirectory]);

  useEffect(() => {
    if (refreshToken === 0) return;
    quotesRef.current = {};
    setQuotes({});
    void loadDirectory(exchange);
  }, [refreshToken, exchange, loadDirectory]);

  const typeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of directory) {
      const type = String(item.type ?? "").trim();
      if (type) set.add(type);
    }
    return ["all", ...Array.from(set).sort()];
  }, [directory]);

  const filteredDirectory = useMemo(() => {
    const q = filter.trim().toUpperCase();
    return directory.filter((item) => {
      const symbol = symbolOf(item);
      const desc = nameOf(item).toUpperCase();
      const type = String(item.type ?? "");
      if (typeFilter !== "all" && type !== typeFilter) return false;
      if (!q) return Boolean(symbol);
      return symbol.includes(q) || desc.includes(q);
    });
  }, [directory, filter, typeFilter]);

  const browsingList = searchResults ?? filteredDirectory;
  const visibleItems = browsingList.slice(0, visibleCount);
  const hasMore = visibleCount < browsingList.length;

  const loadQuotesForVisible = useCallback(
    async (items: FinnhubSymbolItem[], known: QuoteMap) => {
      if (!hasValidFinnhubKey(FINNHUB_API_KEY) || items.length === 0) return;

      // Only request quotes we don't already have — and batch to respect rate limits
      const symbols = items
        .map(symbolOf)
        .filter(Boolean)
        .filter((symbol, index, arr) => arr.indexOf(symbol) === index)
        .filter((symbol) => !(symbol in known));

      if (symbols.length === 0) return;

      setQuotesLoading(true);
      try {
        const BATCH = 5;
        for (let i = 0; i < symbols.length; i += BATCH) {
          const chunk = symbols.slice(i, i + BATCH);
          const entries = await Promise.all(
            chunk.map(async (symbol) => {
              const result = await softFinnhubFetch<FinnhubQuote>(
                "quote",
                `/quote?symbol=${encodeURIComponent(symbol)}`,
                FINNHUB_API_KEY,
              );
              return [
                symbol,
                result.ok && isValidQuote(result.data) ? result.data : null,
              ] as const;
            }),
          );
          setQuotes((previous) => {
            const next = { ...previous };
            for (const [symbol, quote] of entries) next[symbol] = quote;
            return next;
          });
          if (i + BATCH < symbols.length) {
            await new Promise((r) => window.setTimeout(r, 250));
          }
        }
        onQuotesRefreshed?.(new Date());
      } finally {
        setQuotesLoading(false);
      }
    },
    [onQuotesRefreshed],
  );

  const visibleKey = visibleItems.map(symbolOf).join("|");

  useEffect(() => {
    void loadQuotesForVisible(visibleItems, quotesRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey, refreshToken, loadQuotesForVisible]);

  const runSearch = async () => {
    const q = query.trim();
    if (!q) {
      setSearchResults(null);
      setSearchError(null);
      setVisibleCount(PAGE_SIZE);
      return;
    }
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setSearchError(tr("placeholderKey"));
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      const data = await searchSymbols(q, FINNHUB_API_KEY);
      const results = Array.isArray(data.result) ? data.result : [];
      setSearchResults(results);
      setVisibleCount(PAGE_SIZE);
    } catch {
      setSearchResults([]);
      setSearchError(tr("symbolSearchError"));
    } finally {
      setSearchLoading(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setSearchResults(null);
    setSearchError(null);
    setVisibleCount(PAGE_SIZE);
  };

  const openStock = (symbol: string) => {
    if (!symbol) return;
    router.push(`/stocks/${encodeURIComponent(symbol)}`);
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
          <Warehouse className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("explorerTitle")}</span>
        </div>
        <h2 className="text-2xl font-bold">{tr("explorerTitle")}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{tr("explorerSubtitle")}</p>
      </div>

      <div className="mb-6 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-5">
        <div className="flex flex-wrap gap-2">
          <div className="flex min-w-[220px] flex-1 gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void runSearch();
              }}
              placeholder={tr("searchPlaceholder")}
              className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm outline-none ring-[var(--accent)] focus:ring-2"
            />
            <button
              type="button"
              onClick={() => void runSearch()}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-white"
            >
              {searchLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {tr("search")}
            </button>
            {searchResults ? (
              <button
                type="button"
                onClick={clearSearch}
                className="h-11 rounded-xl border border-[var(--border)] px-3 text-sm font-medium hover:bg-[var(--hover)]"
              >
                {tr("clearSearch")}
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={exchange}
            onChange={(e) => setExchange(e.target.value)}
            className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm"
            disabled={Boolean(searchResults)}
          >
            {EXCHANGES.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>

          <input
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder={tr("filterSymbols")}
            disabled={Boolean(searchResults)}
            className="h-11 min-w-[180px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm outline-none ring-[var(--accent)] focus:ring-2 disabled:opacity-50"
          />

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            disabled={Boolean(searchResults)}
            className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm disabled:opacity-50"
          >
            {typeOptions.map((type) => (
              <option key={type} value={type}>
                {type === "all" ? tr("allTypes") : type}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
          <span className="tabular-nums">
            {searchResults
              ? `${browsingList.length.toLocaleString()} ${tr("searchHits")}`
              : `${filteredDirectory.length.toLocaleString()} / ${directory.length.toLocaleString()} ${tr("symbolsFound")}`}
            {quotesLoading ? ` · ${tr("loadingQuotes")}` : ""}
          </span>
          {dirLoading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {tr("loading")}
            </span>
          ) : null}
        </div>
      </div>

      {dirError ? (
        <div className="mb-4 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {dirError}
        </div>
      ) : null}
      {searchError ? (
        <div className="mb-4 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {searchError}
        </div>
      ) : null}

      {dirLoading && directory.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl bg-[var(--skeleton-from)]"
            />
          ))}
        </div>
      ) : browsingList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center text-[var(--muted)]">
          {tr("noSymbolsFound")}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((item, index) => {
              const symbol = symbolOf(item);
              const quote = quotes[symbol] ?? null;
              const valid = isValidQuote(quote);
              const positive = (quote?.dp ?? 0) >= 0;
              const notes = predictionsForSymbol(predictions, symbol);
              const title = nameOf(item) || symbol;

              return (
                <div
                  key={`${symbol}-${index}`}
                  role="link"
                  tabIndex={0}
                  onClick={() => openStock(symbol)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openStock(symbol);
                    }
                  }}
                  className="group cursor-pointer rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent)]/50 hover:shadow-xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <NotesBadge count={notes.length} />
                        {item.type ? (
                          <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                            {String(item.type)}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="line-clamp-2 text-base font-bold leading-6">
                        {title}
                      </h3>
                      <p
                        className="mt-1 text-xs font-semibold text-[var(--accent)]"
                        dir="ltr"
                      >
                        {symbol}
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
                      {valid ? formatPercent(quote!.dp) : "—"}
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
                  <p
                    className="mt-2 text-xs tabular-nums text-[var(--muted)]"
                    dir="ltr"
                  >
                    {valid ? `$${formatChange(quote!.d)}` : "—"}
                  </p>

                  <CardNotes notes={notes} usdToLydRate={usdToLydRate} />

                  <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)]">
                    {tr("viewDetails")}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                </div>
              );
            })}
          </div>

          {hasMore ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((count) => count + PAGE_SIZE)
                }
                className="inline-flex h-11 items-center rounded-xl bg-[var(--orange)] px-6 text-sm font-semibold text-white hover:opacity-95"
              >
                {tr("loadMore")} ({browsingList.length - visibleCount})
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
