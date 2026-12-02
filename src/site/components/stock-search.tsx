"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import {
  searchSymbols,
  type FinnhubSymbolItem,
} from "@/lib/finnhub";

export function StockSearch() {
  const { tr } = useLocale();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FinnhubSymbolItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async () => {
    const q = query.trim();
    if (!q) return;
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setError(tr("placeholderKey"));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await searchSymbols(q, FINNHUB_API_KEY);
      setResults(Array.isArray(data.result) ? data.result.slice(0, 12) : []);
    } catch {
      setResults([]);
      setError(tr("symbolSearchError"));
    } finally {
      setLoading(false);
    }
  };

  const openSymbol = (symbol: string) => {
    const clean = symbol.trim().toUpperCase();
    if (!clean) return;
    router.push(`/stocks/${encodeURIComponent(clean)}`);
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
        <h2 className="text-lg font-bold">{tr("liveSearch")}</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">{tr("searchAnyStockHint")}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void runSearch();
            }}
            placeholder={tr("searchPlaceholder")}
            className="h-11 min-w-[200px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm outline-none ring-[var(--accent)] focus:ring-2"
          />
          <button
            type="button"
            onClick={() => void runSearch()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-white"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            {tr("search")}
          </button>
        </div>

        {error ? (
          <p className="mt-3 text-sm text-[var(--orange)]">{error}</p>
        ) : null}

        {results.length > 0 ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((item, index) => {
              const symbol = String(item.symbol ?? item.displaySymbol ?? "");
              return (
                <li key={`${symbol}-${index}`}>
                  <button
                    type="button"
                    onClick={() => openSymbol(symbol)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-3 text-start transition-colors hover:border-[var(--accent)]/40"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-semibold" dir="ltr">
                        {symbol}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">
                        {String(item.description ?? tr("naValue"))}
                      </span>
                    </span>
                    <span className="ms-2 shrink-0 text-[10px] text-[var(--muted)]">
                      {String(item.type ?? "")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
