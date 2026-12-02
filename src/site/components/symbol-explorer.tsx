"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Search, Warehouse } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import {
  searchSymbols,
  softFinnhubFetch,
  type FinnhubSymbolItem,
} from "@/lib/finnhub";

const EXCHANGES = ["US", "L", "TO", "HK", "T", "SS", "SZ", "PA", "DE", "AS"];
const PAGE_SIZE = 40;

interface SymbolExplorerProps {
  onSelectSymbol: (symbol: string, name?: string) => void;
  selectedSymbol: string | null;
}

export function SymbolExplorer({
  onSelectSymbol,
  selectedSymbol,
}: SymbolExplorerProps) {
  const { tr } = useLocale();
  const [exchange, setExchange] = useState("US");
  const [directory, setDirectory] = useState<FinnhubSymbolItem[]>([]);
  const [dirError, setDirError] = useState<string | null>(null);
  const [dirLoading, setDirLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FinnhubSymbolItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const loadDirectory = useCallback(async (ex: string) => {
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
    setDirLoading(false);
    setPage(0);
  }, [tr]);

  useEffect(() => {
    void loadDirectory(exchange);
  }, [exchange, loadDirectory]);

  const filtered = useMemo(() => {
    const q = filter.trim().toUpperCase();
    if (!q) return directory;
    return directory.filter((item) => {
      const symbol = String(item.symbol ?? item.displaySymbol ?? "").toUpperCase();
      const desc = String(item.description ?? "").toUpperCase();
      return symbol.includes(q) || desc.includes(q);
    });
  }, [directory, filter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const runSearch = async () => {
    const q = query.trim();
    if (!q) return;
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setSearchError(tr("placeholderKey"));
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      const data = await searchSymbols(q, FINNHUB_API_KEY);
      setSearchResults(Array.isArray(data.result) ? data.result : []);
    } catch {
      setSearchResults([]);
      setSearchError(tr("symbolSearchError"));
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
          <Warehouse className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("explorerTitle")}</span>
        </div>
        <h2 className="text-2xl font-bold">{tr("explorerTitle")}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{tr("explorerSubtitle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-5">
          <h3 className="mb-3 text-sm font-semibold">{tr("liveSearch")}</h3>
          <div className="flex gap-2">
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
          </div>
          {searchError ? (
            <p className="mt-3 text-sm text-[var(--orange)]">{searchError}</p>
          ) : null}
          <ul className="mt-4 max-h-72 space-y-2 overflow-auto">
            {searchResults.map((item, index) => {
              const symbol = String(item.symbol ?? item.displaySymbol ?? "");
              const active = selectedSymbol === symbol;
              return (
                <li key={`${symbol}-${index}`}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectSymbol(symbol, String(item.description ?? ""))
                    }
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-start transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] hover:border-[var(--accent)]/40"
                    }`}
                  >
                    <span>
                      <span className="block font-semibold" dir="ltr">
                        {symbol}
                      </span>
                      <span className="block text-xs text-[var(--muted)]">
                        {String(item.description ?? tr("naValue"))}
                      </span>
                    </span>
                    <span className="text-[10px] text-[var(--muted)]" dir="ltr">
                      {String(item.type ?? "")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{tr("symbolDirectory")}</h3>
            <select
              value={exchange}
              onChange={(e) => setExchange(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm"
            >
              {EXCHANGES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>

          <input
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
            placeholder={tr("filterSymbols")}
            className="mb-3 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm outline-none ring-[var(--accent)] focus:ring-2"
          />

          {dirError ? (
            <p className="mb-3 text-sm text-[var(--orange)]">{dirError}</p>
          ) : null}

          {dirLoading ? (
            <div className="flex h-40 items-center justify-center text-[var(--muted)]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : (
            <>
              <p className="mb-2 text-xs text-[var(--muted)] tabular-nums">
                {filtered.length.toLocaleString()} {tr("symbolsFound")}
              </p>
              <ul className="max-h-72 space-y-2 overflow-auto">
                {pageItems.map((item, index) => {
                  const symbol = String(item.symbol ?? item.displaySymbol ?? "");
                  const active = selectedSymbol === symbol;
                  return (
                    <li key={`${symbol}-${index}`}>
                      <button
                        type="button"
                        onClick={() =>
                          onSelectSymbol(
                            symbol,
                            String(item.description ?? ""),
                          )
                        }
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-start transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border)] hover:border-[var(--accent)]/40"
                        }`}
                      >
                        <span>
                          <span className="block font-semibold" dir="ltr">
                            {symbol}
                          </span>
                          <span className="block text-xs text-[var(--muted)]">
                            {String(item.description ?? tr("naValue"))}
                          </span>
                        </span>
                        <span className="text-[10px] text-[var(--muted)]" dir="ltr">
                          {String(item.type ?? item.currency ?? "")}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                >
                  {tr("prevPage")}
                </button>
                <span className="text-xs tabular-nums text-[var(--muted)]">
                  {page + 1} / {pageCount}
                </span>
                <button
                  type="button"
                  disabled={page >= pageCount - 1}
                  onClick={() =>
                    setPage((p) => Math.min(pageCount - 1, p + 1))
                  }
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                >
                  {tr("nextPage")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
