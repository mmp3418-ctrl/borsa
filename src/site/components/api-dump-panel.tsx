"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Database, Download, Loader2 } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { DeepFields } from "@/site/components/deep-fields";
import type { EndpointResult } from "@/lib/finnhub";

const ENDPOINT_ORDER = [
  "quote",
  "profile2",
  "metric",
  "recommendation",
  "companyNews",
  "peers",
  "earnings",
  "newsSentiment",
  "generalNews",
] as const;

interface ApiDumpPanelProps {
  symbol: string | null;
  endpoints: Record<string, EndpointResult>;
  loading?: boolean;
  usdToLydRate: number;
  onBulkDump?: () => void;
  bulkDumping?: boolean;
}

export function ApiDumpPanel({
  symbol,
  endpoints,
  loading = false,
  usdToLydRate,
  onBulkDump,
  bulkDumping = false,
}: ApiDumpPanelProps) {
  const { tr } = useLocale();
  const [tab, setTab] = useState<string>("quote");
  const [copied, setCopied] = useState(false);

  const tabs = useMemo(() => {
    const keys = new Set([
      ...ENDPOINT_ORDER,
      ...Object.keys(endpoints),
    ]);
    return Array.from(keys).filter((key) => key in endpoints || ENDPOINT_ORDER.includes(key as (typeof ENDPOINT_ORDER)[number]));
  }, [endpoints]);

  const active = endpoints[tab];
  const combined = useMemo(() => {
    const payload: Record<string, unknown> = {
      symbol,
      fetchedAt: new Date().toISOString(),
      endpoints: {},
    };
    const bucket = payload.endpoints as Record<string, unknown>;
    for (const [key, result] of Object.entries(endpoints)) {
      bucket[key] = {
        ok: result.ok,
        error: result.error,
        status: result.status ?? null,
        data: result.data,
      };
    }
    return payload;
  }, [endpoints, symbol]);

  const rawForTab = useMemo(() => {
    if (tab === "combined") return combined;
    return active
      ? {
          endpoint: active.endpoint,
          ok: active.ok,
          error: active.error,
          status: active.status ?? null,
          data: active.data,
        }
      : null;
  }, [tab, active, combined]);

  const rawJson = JSON.stringify(rawForTab, null, 2);

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(rawJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const downloadJson = () => {
    const blob = new Blob([rawJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finnhub-${symbol || "market"}-${tab}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
            <Database className="h-5 w-5" />
            <span className="text-sm font-medium">{tr("dumpTitle")}</span>
          </div>
          <h2 className="text-2xl font-bold">{tr("dumpTitle")}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">{tr("dumpSubtitle")}</p>
          {symbol ? (
            <p className="mt-1 text-sm font-semibold text-[var(--accent)]" dir="ltr">
              {symbol}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {onBulkDump ? (
            <button
              type="button"
              onClick={onBulkDump}
              disabled={bulkDumping}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium hover:bg-[var(--hover)] disabled:opacity-50"
            >
              {bulkDumping ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4 text-[var(--orange)]" />
              )}
              {tr("bulkDumpWatchlist")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void copyJson()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium hover:bg-[var(--hover)]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[var(--accent)]" />
            ) : (
              <Copy className="h-4 w-4 text-[var(--orange)]" />
            )}
            {copied ? tr("copiedJson") : tr("copyJson")}
          </button>
          <button
            type="button"
            onClick={downloadJson}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-3 text-sm font-semibold text-white"
          >
            <Download className="h-4 w-4" />
            {tr("downloadJson")}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow)] sm:p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          {tabs.map((key) => {
            const result = endpoints[key];
            const failed = result && !result.ok;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  tab === key
                    ? "bg-[var(--accent)] text-white"
                    : failed
                      ? "bg-red-500/10 text-red-600 dark:text-red-400"
                      : "bg-[var(--surface-muted)] text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {key}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setTab("combined")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === "combined"
                ? "bg-[var(--orange)] text-white"
                : "bg-[var(--surface-muted)] text-[var(--muted)] hover:text-[var(--foreground)]"
            }`}
          >
            {tr("combinedDump")}
          </button>
        </div>

        {loading ? (
          <div className="flex h-48 items-center justify-center text-[var(--muted)]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : tab === "combined" ? (
          <div className="space-y-4">
            <DeepFields payload={combined} title={tr("combinedDump")} />
            <pre
              className="max-h-96 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs"
              dir="ltr"
            >
              {rawJson}
            </pre>
          </div>
        ) : !active ? (
          <p className="text-sm text-[var(--muted)]">{tr("dumpNoSelection")}</p>
        ) : (
          <div className="space-y-4">
            {!active.ok ? (
              <div className="rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
                {active.error || tr("endpointFailed")}
                {active.status ? ` (HTTP ${active.status})` : ""}
              </div>
            ) : null}
            <DeepFields
              payload={active.data}
              title={`${active.endpoint}`}
              usdToLydRate={usdToLydRate}
            />
            <div>
              <h4 className="mb-2 text-sm font-semibold">{tr("rawJson")}</h4>
              <pre
                className="max-h-80 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs"
                dir="ltr"
              >
                {rawJson}
              </pre>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
