"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, StickyNote } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { formatLyd, formatUsd } from "@/lib/finnhub";
import {
  getSignalLabel,
  type MarketPrediction,
} from "@/types/platform";

function signalClasses(signal: MarketPrediction["signal"]) {
  switch (signal) {
    case "buy":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "sell":
      return "bg-red-500/15 text-red-700 dark:text-red-300";
    default:
      return "bg-[var(--orange-soft)] text-[var(--orange)]";
  }
}

export function NotesBadge({ count }: { count: number }) {
  const { tr } = useLocale();
  if (count <= 0) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--orange-soft)] px-2 py-1 text-[10px] font-bold text-[var(--orange)]">
      <StickyNote className="h-3 w-3" />
      {count} {tr("notesBadge")}
    </span>
  );
}

function PriceCell({
  label,
  usd,
  rate,
}: {
  label: string;
  usd: number;
  rate: number;
}) {
  const { locale } = useLocale();
  return (
    <div className="rounded-lg bg-[var(--surface)]/80 px-2 py-2">
      <p className="text-[10px] text-[var(--muted)]">{label}</p>
      <p className="mt-0.5 text-xs font-semibold tabular-nums" dir="ltr">
        {formatUsd(usd)}
      </p>
      <p className="text-[10px] tabular-nums text-[var(--muted)]">
        {formatLyd(usd, rate, locale)}
      </p>
    </div>
  );
}

export function PredictionNoteCard({
  item,
  usdToLydRate,
  compact = false,
}: {
  item: MarketPrediction;
  usdToLydRate: number;
  compact?: boolean;
}) {
  const { locale, tr } = useLocale();
  const title =
    locale === "en"
      ? item.assetNameEn || item.assetNameAr
      : item.assetNameAr || item.assetNameEn;
  const note =
    locale === "en" ? item.noteEn || item.noteAr : item.noteAr || item.noteEn;

  return (
    <article
      className={`rounded-xl border border-[var(--orange)]/25 bg-[var(--orange-soft)]/40 ${
        compact ? "p-2.5" : "p-4"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {!compact ? (
            <h4 className="text-sm font-bold text-[var(--foreground)]">
              {title}
            </h4>
          ) : null}
          {item.symbol ? (
            <p
              className={`font-semibold text-[var(--accent)] ${
                compact ? "text-[10px]" : "mt-0.5 text-xs"
              }`}
              dir="ltr"
            >
              {item.symbol}
            </p>
          ) : (
            <p className="text-[10px] text-[var(--muted)]">
              {tr("unassignedNote")}
            </p>
          )}
        </div>
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${signalClasses(item.signal)}`}
        >
          {getSignalLabel(item.signal, locale)}
        </span>
      </div>

      <div
        className={`grid grid-cols-3 gap-1.5 ${compact ? "mt-2" : "mt-3 gap-2"}`}
      >
        <PriceCell label={tr("entry")} usd={item.entryPrice} rate={usdToLydRate} />
        <PriceCell
          label={tr("target")}
          usd={item.targetPrice}
          rate={usdToLydRate}
        />
        <PriceCell
          label={tr("stopLoss")}
          usd={item.stopLoss}
          rate={usdToLydRate}
        />
      </div>

      {note ? (
        <p
          className={`whitespace-pre-wrap text-[var(--foreground)]/80 ${
            compact
              ? "mt-2 text-[11px] leading-5"
              : "mt-3 text-sm leading-7 text-[var(--muted)]"
          }`}
        >
          {note}
        </p>
      ) : null}
    </article>
  );
}

/** Expandable notes block for stock cards (stops card selection when toggled). */
export function StockCardNotes({
  notes,
  usdToLydRate,
}: {
  notes: MarketPrediction[];
  usdToLydRate: number;
}) {
  const { locale, tr } = useLocale();
  const [open, setOpen] = useState(false);

  if (notes.length === 0) return null;

  return (
    <div
      className="mt-3 border-t border-[var(--border)]/70 pt-3"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <NotesBadge count={notes.length} />
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold text-[var(--orange)] hover:bg-[var(--orange-soft)]"
        >
          {open ? tr("hideNotes") : tr("showNotes")}
          {open ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>
      </div>

      {open ? (
        <div className="space-y-2">
          {notes.map((item) => (
            <PredictionNoteCard
              key={item.id}
              item={item}
              usdToLydRate={usdToLydRate}
              compact
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1">
          {notes.map((item) => (
            <span
              key={item.id}
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${signalClasses(item.signal)}`}
            >
              {getSignalLabel(item.signal, locale)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function InspectorNotes({
  notes,
  usdToLydRate,
}: {
  notes: MarketPrediction[];
  usdToLydRate: number;
}) {
  const { tr } = useLocale();

  if (notes.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">{tr("noAttachedNotes")}</p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <StickyNote className="h-4 w-4 text-[var(--orange)]" />
        <h4 className="text-sm font-semibold text-[var(--foreground)]">
          {tr("attachedNotes")}
        </h4>
        <NotesBadge count={notes.length} />
      </div>
      {notes.map((item) => (
        <PredictionNoteCard
          key={item.id}
          item={item}
          usdToLydRate={usdToLydRate}
        />
      ))}
    </div>
  );
}
