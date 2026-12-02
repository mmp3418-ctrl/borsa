"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import {
  fetchFullStockDump,
  softFinnhubFetch,
  type EndpointResult,
  type FinnhubNewsItem,
} from "@/lib/finnhub";
import { ApiDumpPanel } from "@/site/components/api-dump-panel";
import { SiteShell } from "@/site/components/site-shell";
import { SymbolExplorer } from "@/site/components/symbol-explorer";

export function DataDumpPage() {
  const searchParams = useSearchParams();
  const initial = searchParams.get("symbol")?.trim().toUpperCase() || null;
  const { tr } = useLocale();
  const { watchlist, hydrated, usdToLydRate } = usePlatformStore();

  const activeSymbols = useMemo(
    () =>
      [...watchlist]
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((s) => s.symbol),
    [watchlist],
  );

  const [symbol, setSymbol] = useState<string | null>(initial);
  const [endpoints, setEndpoints] = useState<Record<string, EndpointResult>>(
    {},
  );
  const [loading, setLoading] = useState(false);
  const [bulkDumping, setBulkDumping] = useState(false);
  const [bulkDump, setBulkDump] = useState<Record<string, unknown> | null>(
    null,
  );
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (initial) setSymbol(initial);
    else if (!symbol && activeSymbols[0]) setSymbol(activeSymbols[0]);
  }, [initial, activeSymbols, symbol]);

  const loadDump = useCallback(async (sym: string) => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
      setEndpoints({});
      return;
    }
    setLoading(true);
    try {
      const dump = await fetchFullStockDump(sym, FINNHUB_API_KEY);
      const news = await softFinnhubFetch<FinnhubNewsItem[]>(
        "generalNews",
        "/news?category=general",
        FINNHUB_API_KEY,
      );
      setEndpoints({ ...dump, generalNews: news });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || !symbol) return;
    void loadDump(symbol);
  }, [hydrated, symbol, refreshToken, loadDump]);

  const handleBulkDump = useCallback(async () => {
    if (!hasValidFinnhubKey(FINNHUB_API_KEY) || activeSymbols.length === 0) {
      return;
    }
    setBulkDumping(true);
    try {
      const entries = await Promise.all(
        activeSymbols.map(async (sym) => {
          const dump = await fetchFullStockDump(sym, FINNHUB_API_KEY);
          return [sym, dump] as const;
        }),
      );
      const payload = {
        fetchedAt: new Date().toISOString(),
        stocks: Object.fromEntries(entries),
      };
      setBulkDump(payload);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finnhub-watchlist-bulk-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBulkDumping(false);
    }
  }, [activeSymbols]);

  const panelEndpoints = useMemo(() => {
    if (!bulkDump) return endpoints;
    return {
      ...endpoints,
      bulkWatchlist: {
        endpoint: "bulkWatchlist",
        ok: true,
        data: bulkDump,
        error: null,
      } satisfies EndpointResult,
    };
  }, [endpoints, bulkDump]);

  return (
    <SiteShell
      refreshing={loading}
      onRefresh={() => setRefreshToken((v) => v + 1)}
    >
      <section className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight">{tr("dumpTitle")}</h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--muted)]">
          {tr("dumpSubtitle")}
        </p>
        <p className="mt-3 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {tr("dumpOnlyHere")}
        </p>
      </section>

      <SymbolExplorer
        selectedSymbol={symbol}
        onSelectSymbol={(sym) => setSymbol(sym.trim().toUpperCase())}
      />

      <ApiDumpPanel
        symbol={symbol}
        endpoints={panelEndpoints}
        loading={loading}
        usdToLydRate={usdToLydRate || 7.5}
        onBulkDump={() => void handleBulkDump()}
        bulkDumping={bulkDumping}
      />
    </SiteShell>
  );
}
