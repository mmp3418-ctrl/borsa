import type { MarketPrediction, WatchlistStock } from "@/types/platform";

export function normalizeSymbol(symbol: string | null | undefined): string {
  return (symbol ?? "").trim().toUpperCase();
}

export function predictionsForSymbol(
  predictions: MarketPrediction[],
  symbol: string | null | undefined,
): MarketPrediction[] {
  const target = normalizeSymbol(symbol);
  if (!target) return [];

  return [...predictions]
    .filter(
      (item) =>
        item.isActive && normalizeSymbol(item.symbol) === target,
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getActiveWatchlistSymbols(
  watchlist: WatchlistStock[],
): Set<string> {
  return new Set(
    watchlist
      .filter((stock) => stock.isActive)
      .map((stock) => normalizeSymbol(stock.symbol))
      .filter(Boolean),
  );
}

/** Notes with empty symbol, or symbol not in the active watchlist. */
export function unassignedPredictions(
  predictions: MarketPrediction[],
  watchlist: WatchlistStock[],
): MarketPrediction[] {
  const activeSymbols = getActiveWatchlistSymbols(watchlist);

  return [...predictions]
    .filter((item) => {
      if (!item.isActive) return false;
      const symbol = normalizeSymbol(item.symbol);
      return !symbol || !activeSymbols.has(symbol);
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function allActivePredictions(
  predictions: MarketPrediction[],
): MarketPrediction[] {
  return [...predictions]
    .filter((item) => item.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}
