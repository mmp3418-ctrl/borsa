"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PLATFORM_STATE,
  PLATFORM_STORAGE_KEY,
  PLATFORM_SYNC_EVENT,
  type MarketPrediction,
  type PlatformState,
  type WatchlistStock,
} from "@/types/platform";

function isWatchlistStock(value: unknown): value is WatchlistStock {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<WatchlistStock>;
  return (
    typeof item.id === "string" &&
    typeof item.symbol === "string" &&
    typeof item.nameAr === "string" &&
    typeof item.isActive === "boolean" &&
    typeof item.sortOrder === "number"
  );
}

function normalizeWatchlistStock(value: unknown): WatchlistStock | null {
  if (!isWatchlistStock(value)) return null;
  const item = value as WatchlistStock & { nameEn?: string };
  return {
    ...item,
    nameEn: typeof item.nameEn === "string" ? item.nameEn : item.nameAr,
  };
}

function isPrediction(value: unknown): value is MarketPrediction {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<MarketPrediction>;
  return (
    typeof item.id === "string" &&
    typeof item.assetNameAr === "string" &&
    typeof item.symbol === "string" &&
    (item.signal === "buy" || item.signal === "sell" || item.signal === "watch") &&
    typeof item.entryPrice === "number" &&
    typeof item.targetPrice === "number" &&
    typeof item.stopLoss === "number" &&
    typeof item.noteAr === "string" &&
    typeof item.isActive === "boolean" &&
    typeof item.sortOrder === "number"
  );
}

function normalizePrediction(value: unknown): MarketPrediction | null {
  if (!isPrediction(value)) return null;
  const item = value as MarketPrediction & {
    assetNameEn?: string;
    noteEn?: string;
  };
  return {
    ...item,
    assetNameEn:
      typeof item.assetNameEn === "string" ? item.assetNameEn : item.assetNameAr,
    noteEn: typeof item.noteEn === "string" ? item.noteEn : item.noteAr,
  };
}

function readStoredState(): PlatformState {
  if (typeof window === "undefined") {
    return DEFAULT_PLATFORM_STATE;
  }

  try {
    const raw = window.localStorage.getItem(PLATFORM_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PLATFORM_STATE;
    }

    const parsed = JSON.parse(raw) as Partial<PlatformState> & {
      platformName?: string;
      heroSubtitle?: string;
      finnhubApiKey?: string;
    };

    const platformNameAr =
      typeof parsed.platformNameAr === "string"
        ? parsed.platformNameAr
        : typeof parsed.platformName === "string"
          ? parsed.platformName
          : DEFAULT_PLATFORM_STATE.platformNameAr;

    const heroSubtitleAr =
      typeof parsed.heroSubtitleAr === "string"
        ? parsed.heroSubtitleAr
        : typeof parsed.heroSubtitle === "string"
          ? parsed.heroSubtitle
          : DEFAULT_PLATFORM_STATE.heroSubtitleAr;

    return {
      platformNameAr,
      platformNameEn:
        typeof parsed.platformNameEn === "string"
          ? parsed.platformNameEn
          : DEFAULT_PLATFORM_STATE.platformNameEn,
      heroSubtitleAr,
      heroSubtitleEn:
        typeof parsed.heroSubtitleEn === "string"
          ? parsed.heroSubtitleEn
          : DEFAULT_PLATFORM_STATE.heroSubtitleEn,
      usdToLydRate:
        typeof parsed.usdToLydRate === "number" &&
        Number.isFinite(parsed.usdToLydRate)
          ? parsed.usdToLydRate
          : DEFAULT_PLATFORM_STATE.usdToLydRate,
      watchlist: Array.isArray(parsed.watchlist)
        ? parsed.watchlist
            .map(normalizeWatchlistStock)
            .filter((item): item is WatchlistStock => item !== null)
        : DEFAULT_PLATFORM_STATE.watchlist,
      predictions: Array.isArray(parsed.predictions)
        ? parsed.predictions
            .map(normalizePrediction)
            .filter((item): item is MarketPrediction => item !== null)
        : DEFAULT_PLATFORM_STATE.predictions,
    };
  } catch {
    return DEFAULT_PLATFORM_STATE;
  }
}

function writeStoredState(state: PlatformState) {
  window.localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(
    new CustomEvent(PLATFORM_SYNC_EVENT, { detail: state }),
  );
}

export function usePlatformStore() {
  const [state, setState] = useState<PlatformState>(DEFAULT_PLATFORM_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readStoredState());
    setHydrated(true);

    const syncFromStorage = () => {
      setState(readStoredState());
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== PLATFORM_STORAGE_KEY) return;
      syncFromStorage();
    };

    const onCustomSync = () => {
      syncFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(PLATFORM_SYNC_EVENT, onCustomSync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PLATFORM_SYNC_EVENT, onCustomSync);
    };
  }, []);

  const saveState = useCallback((next: PlatformState) => {
    writeStoredState(next);
    setState(next);
  }, []);

  const updateState = useCallback((partial: Partial<PlatformState>) => {
    setState((current) => {
      const next = { ...current, ...partial };
      writeStoredState(next);
      return next;
    });
  }, []);

  const upsertWatchlistStock = useCallback((stock: WatchlistStock) => {
    setState((current) => {
      const index = current.watchlist.findIndex((item) => item.id === stock.id);
      const watchlist =
        index >= 0
          ? current.watchlist.map((item, i) => (i === index ? stock : item))
          : [...current.watchlist, stock];
      const next = { ...current, watchlist };
      writeStoredState(next);
      return next;
    });
  }, []);

  const removeWatchlistStock = useCallback((id: string) => {
    setState((current) => {
      const next = {
        ...current,
        watchlist: current.watchlist.filter((stock) => stock.id !== id),
      };
      writeStoredState(next);
      return next;
    });
  }, []);

  const upsertPrediction = useCallback((prediction: MarketPrediction) => {
    setState((current) => {
      const index = current.predictions.findIndex(
        (item) => item.id === prediction.id,
      );
      const predictions =
        index >= 0
          ? current.predictions.map((item, i) =>
              i === index ? prediction : item,
            )
          : [...current.predictions, prediction];
      const next = { ...current, predictions };
      writeStoredState(next);
      return next;
    });
  }, []);

  const removePrediction = useCallback((id: string) => {
    setState((current) => {
      const next = {
        ...current,
        predictions: current.predictions.filter(
          (prediction) => prediction.id !== id,
        ),
      };
      writeStoredState(next);
      return next;
    });
  }, []);

  const resetToDefaults = useCallback(() => {
    writeStoredState(DEFAULT_PLATFORM_STATE);
    setState(DEFAULT_PLATFORM_STATE);
  }, []);

  return {
    ...state,
    hydrated,
    saveState,
    updateState,
    upsertWatchlistStock,
    removeWatchlistStock,
    upsertPrediction,
    removePrediction,
    resetToDefaults,
  };
}
