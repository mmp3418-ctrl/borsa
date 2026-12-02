"use client";

import { NotebookPen } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { PredictionNoteCard } from "@/features/site/components/stock-notes";
import {
  allActivePredictions,
  unassignedPredictions,
} from "@/lib/predictions";
import type { MarketPrediction, WatchlistStock } from "@/types/platform";

interface PredictionsSectionProps {
  predictions: MarketPrediction[];
  watchlist: WatchlistStock[];
  usdToLydRate: number;
  hydrated: boolean;
}

export function PredictionsSection({
  predictions,
  watchlist,
  usdToLydRate,
  hydrated,
}: PredictionsSectionProps) {
  const { tr } = useLocale();

  const allNotes = allActivePredictions(predictions);
  const generalNotes = unassignedPredictions(predictions, watchlist);

  if (!hydrated) {
    return (
      <section className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6">
        <div className="h-56 animate-pulse rounded-2xl bg-[var(--skeleton-from)]" />
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--orange)]">
          <NotebookPen className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("allNotesTitle")}</span>
        </div>
        <h2 className="text-2xl font-bold text-[var(--foreground)]">
          {tr("allNotesTitle")}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {tr("allNotesSubtitle")}
        </p>
      </div>

      {allNotes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center text-[var(--muted)]">
          {tr("emptyPredictions")}
        </div>
      ) : (
        <div className="space-y-8">
          {generalNotes.length > 0 ? (
            <div>
              <h3 className="mb-3 text-sm font-semibold text-[var(--orange)]">
                {tr("unassignedSection")}
              </h3>
              <div className="grid gap-4 lg:grid-cols-2">
                {generalNotes.map((item) => (
                  <PredictionNoteCard
                    key={item.id}
                    item={item}
                    usdToLydRate={usdToLydRate}
                  />
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="mb-3 text-sm font-semibold text-[var(--accent)]">
              {tr("browseAllNotes")}
            </h3>
            <div className="grid gap-4 lg:grid-cols-2">
              {allNotes.map((item) => (
                <PredictionNoteCard
                  key={item.id}
                  item={item}
                  usdToLydRate={usdToLydRate}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
