"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Database } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { DynamicAllFieldsPanel } from "@/site/components/dynamic-all-fields-panel";
import type { MarketFinnhubDump, StockFinnhubBundle } from "@/site/types";

type DumpScope = "selected" | "all";

interface FullDataDumpProps {
  dump: MarketFinnhubDump;
  selectedSymbol: string | null;
  usdToLydRate: number;
  loading?: boolean;
}

function bundleToDumpObject(bundle: StockFinnhubBundle) {
  return {
    symbol: bundle.symbol,
    quote: bundle.quote,
    profile2: bundle.profile,
    companyNews: bundle.companyNews,
    errors: {
      quote: bundle.quoteError ?? null,
      profile2: bundle.profileError ?? null,
      companyNews: bundle.companyNewsError ?? null,
    },
  };
}

export function FullDataDump({
  dump,
  selectedSymbol,
  usdToLydRate,
  loading = false,
}: FullDataDumpProps) {
  const { tr } = useLocale();
  const [scope, setScope] = useState<DumpScope>("selected");
  const [copied, setCopied] = useState(false);

  const selectedBundle = selectedSymbol
    ? dump.stocks[selectedSymbol] ?? null
    : null;

  const scopedPayload = useMemo(() => {
    if (scope === "selected") {
      return {
        fetchedAt: dump.fetchedAt,
        scope: "selected",
        symbol: selectedSymbol,
        stock: selectedBundle ? bundleToDumpObject(selectedBundle) : null,
        generalNews: dump.generalNews,
        generalNewsError: dump.generalNewsError ?? null,
      };
    }

    return {
      fetchedAt: dump.fetchedAt,
      scope: "all-active-stocks",
      stocks: Object.fromEntries(
        Object.entries(dump.stocks).map(([symbol, bundle]) => [
          symbol,
          bundleToDumpObject(bundle),
        ]),
      ),
      generalNews: dump.generalNews,
      generalNewsError: dump.generalNewsError ?? null,
    };
  }, [dump, scope, selectedSymbol, selectedBundle]);

  const rawJson = JSON.stringify(scopedPayload, null, 2);

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(rawJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
            <Database className="h-5 w-5" />
            <span className="text-sm font-medium">{tr("fullDumpTitle")}</span>
          </div>
          <h2 className="text-2xl font-bold text-[var(--foreground)]">
            {tr("fullDumpTitle")}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {tr("fullDumpSubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
            <button
              type="button"
              onClick={() => setScope("selected")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                scope === "selected"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {tr("dumpSelected")}
            </button>
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                scope === "all"
                  ? "bg-[var(--orange)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {tr("dumpAllStocks")}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyAll()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium transition-colors hover:bg-[var(--hover)]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[var(--accent)]" />
            ) : (
              <Copy className="h-4 w-4 text-[var(--orange)]" />
            )}
            {copied ? tr("copiedJson") : tr("copyJson")}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-[var(--skeleton-from)]" />
      ) : (
        <div className="space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-6">
          {scope === "selected" ? (
            selectedBundle ? (
              <>
                <DynamicAllFieldsPanel
                  payload={selectedBundle.quote as Record<string, unknown> | null}
                  title={`${tr("allQuoteFields")} — ${selectedBundle.symbol}`}
                  usdToLydRate={usdToLydRate}
                  preferKeys={["c", "d", "dp", "h", "l", "o", "pc", "t"]}
                  defaultShowRaw={false}
                />
                <DynamicAllFieldsPanel
                  payload={
                    selectedBundle.profile as Record<string, unknown> | null
                  }
                  title={`${tr("companyProfile")} — ${selectedBundle.symbol}`}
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
                <DynamicAllFieldsPanel
                  payload={selectedBundle.companyNews}
                  title={`${tr("allCompanyNewsFields")} — ${selectedBundle.symbol}`}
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
              </>
            ) : (
              <p className="text-sm text-[var(--muted)]">{tr("dumpNoSelection")}</p>
            )
          ) : (
            Object.keys(dump.stocks).length === 0 ? (
              <p className="text-sm text-[var(--muted)]">{tr("emptyWatchlist")}</p>
            ) : (
              Object.values(dump.stocks).map((bundle) => (
                <div
                  key={bundle.symbol}
                  className="space-y-4 border-b border-[var(--border)] pb-6 last:border-b-0 last:pb-0"
                >
                  <h3
                    className="text-lg font-bold text-[var(--accent)]"
                    dir="ltr"
                  >
                    {bundle.symbol}
                  </h3>
                  <DynamicAllFieldsPanel
                    payload={bundle.quote as Record<string, unknown> | null}
                    title={tr("allQuoteFields")}
                    usdToLydRate={usdToLydRate}
                    preferKeys={["c", "d", "dp", "h", "l", "o", "pc", "t"]}
                    compact
                  />
                  <DynamicAllFieldsPanel
                    payload={bundle.profile as Record<string, unknown> | null}
                    title={tr("companyProfile")}
                    compact
                  />
                  <DynamicAllFieldsPanel
                    payload={bundle.companyNews}
                    title={tr("allCompanyNewsFields")}
                    compact
                  />
                </div>
              ))
            )
          )}

          <div className="border-t border-[var(--border)] pt-6">
            <DynamicAllFieldsPanel
              payload={dump.generalNews}
              title={tr("allGeneralNewsFields")}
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

          <div className="border-t border-[var(--border)] pt-6">
            <DynamicAllFieldsPanel
              payload={scopedPayload as Record<string, unknown>}
              title={tr("fullDumpRaw")}
              defaultShowRaw
            />
          </div>
        </div>
      )}
    </section>
  );
}
