"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchPlatformStateFromSupabase,
  persistPlatformStateToSupabase,
  removePredictionRemote,
  removeWatchlistStockRemote,
  subscribePlatformRealtime,
  syncHiddenNewsRemote,
  upsertHiddenNewsRemote,
  upsertPlatformSettings,
  upsertPredictionRemote,
  upsertWatchlistStockRemote,
} from "@/lib/supabase/platform";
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

function normalizeHiddenNewsIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .map((item) => String(item ?? "").trim())
        .filter(Boolean),
    ),
  );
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
      newsEnabled:
        typeof parsed.newsEnabled === "boolean"
          ? parsed.newsEnabled
          : DEFAULT_PLATFORM_STATE.newsEnabled,
      hiddenNewsIds: normalizeHiddenNewsIds(parsed.hiddenNewsIds),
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
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(
    new CustomEvent(PLATFORM_SYNC_EVENT, { detail: state }),
  );
}

function queueRemote(task: () => Promise<unknown>) {
  void task().catch(() => {
    // Offline / schema not ready — localStorage remains source of truth
  });
}

export function usePlatformStore() {
  const [state, setState] = useState<PlatformState>(DEFAULT_PLATFORM_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [syncSource, setSyncSource] = useState<"supabase" | "local">("local");
  const applyingRemote = useRef(false);

  const applyState = useCallback((next: PlatformState, cache = true) => {
    if (cache) writeStoredState(next);
    setState(next);
  }, []);

  const pullFromSupabase = useCallback(async () => {
    const remote = await fetchPlatformStateFromSupabase();
    if (!remote) return false;
    applyingRemote.current = true;
    applyState(remote, true);
    setSyncSource("supabase");
    window.setTimeout(() => {
      applyingRemote.current = false;
    }, 0);
    return true;
  }, [applyState]);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const cached = readStoredState();
      if (!cancelled) {
        setState(cached);
        setHydrated(true);
      }

      const remote = await fetchPlatformStateFromSupabase();
      if (cancelled) return;

      if (!remote) {
        setSyncSource("local");
        return;
      }

      const remoteEmpty =
        remote.watchlist.length === 0 &&
        remote.predictions.length === 0 &&
        remote.hiddenNewsIds.length === 0;
      const localHasData =
        cached.watchlist.length > 0 ||
        cached.predictions.length > 0 ||
        cached.hiddenNewsIds.length > 0;

      if (remoteEmpty && localHasData) {
        // Fresh Supabase schema: seed from local cache, then stay live
        applyingRemote.current = true;
        applyState(cached, true);
        setSyncSource("supabase");
        void queueRemote(async () => {
          await persistPlatformStateToSupabase(cached);
        });
        window.setTimeout(() => {
          applyingRemote.current = false;
        }, 0);
        return;
      }

      applyingRemote.current = true;
      applyState(remote, true);
      setSyncSource("supabase");
      window.setTimeout(() => {
        applyingRemote.current = false;
      }, 0);
    };

    void bootstrap();

    const syncFromStorage = () => {
      if (applyingRemote.current) return;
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

    const unsubscribeRealtime = subscribePlatformRealtime(() => {
      void pullFromSupabase();
    });

    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(PLATFORM_SYNC_EVENT, onCustomSync);
      unsubscribeRealtime();
    };
  }, [pullFromSupabase, applyState]);

  const saveState = useCallback(
    (next: PlatformState) => {
      applyState(next, true);
      queueRemote(() => persistPlatformStateToSupabase(next));
    },
    [applyState],
  );

  const updateState = useCallback((partial: Partial<PlatformState>) => {
    setState((current) => {
      const next = { ...current, ...partial };
      writeStoredState(next);
      queueRemote(async () => {
        await upsertPlatformSettings(next);
        if (partial.hiddenNewsIds) {
          await syncHiddenNewsRemote(next.hiddenNewsIds);
        }
        if (partial.watchlist || partial.predictions) {
          await persistPlatformStateToSupabase(next);
        }
      });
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
      queueRemote(() => upsertWatchlistStockRemote(stock));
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
      queueRemote(() => removeWatchlistStockRemote(id));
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
      queueRemote(() => upsertPredictionRemote(prediction));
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
      queueRemote(() => removePredictionRemote(id));
      return next;
    });
  }, []);

  const hideNewsItem = useCallback((newsId: string, headline?: string) => {
    const id = String(newsId).trim();
    if (!id) return;
    setState((current) => {
      if (current.hiddenNewsIds.includes(id)) return current;
      const next = {
        ...current,
        hiddenNewsIds: [...current.hiddenNewsIds, id],
      };
      writeStoredState(next);
      queueRemote(() => upsertHiddenNewsRemote(id, headline));
      return next;
    });
  }, []);

  const unhideNewsItem = useCallback((newsId: string) => {
    const id = String(newsId).trim();
    setState((current) => {
      const next = {
        ...current,
        hiddenNewsIds: current.hiddenNewsIds.filter((item) => item !== id),
      };
      writeStoredState(next);
      queueRemote(() => syncHiddenNewsRemote(next.hiddenNewsIds));
      return next;
    });
  }, []);

  const setNewsEnabled = useCallback((newsEnabled: boolean) => {
    setState((current) => {
      const next = { ...current, newsEnabled };
      writeStoredState(next);
      queueRemote(() => upsertPlatformSettings(next));
      return next;
    });
  }, []);

  const resetToDefaults = useCallback(() => {
    writeStoredState(DEFAULT_PLATFORM_STATE);
    setState(DEFAULT_PLATFORM_STATE);
    queueRemote(() => persistPlatformStateToSupabase(DEFAULT_PLATFORM_STATE));
  }, []);

  const refreshFromSupabase = useCallback(async () => {
    const ok = await pullFromSupabase();
    if (!ok) setSyncSource("local");
    return ok;
  }, [pullFromSupabase]);

  return {
    ...state,
    hydrated,
    syncSource,
    saveState,
    updateState,
    upsertWatchlistStock,
    removeWatchlistStock,
    upsertPrediction,
    removePrediction,
    hideNewsItem,
    unhideNewsItem,
    setNewsEnabled,
    resetToDefaults,
    refreshFromSupabase,
  };
}
