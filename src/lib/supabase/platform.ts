import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  DEFAULT_PLATFORM_STATE,
  type MarketPrediction,
  type PlatformState,
  type SignalType,
  type WatchlistStock,
} from "@/types/platform";

type SettingsRow = {
  id: string;
  platform_name_ar: string;
  platform_name_en: string;
  hero_subtitle_ar: string;
  hero_subtitle_en: string;
  usd_to_lyd_rate: number | string;
  news_enabled: boolean;
};

type StockRow = {
  id: string;
  symbol: string;
  name_ar: string;
  name_en: string | null;
  is_active: boolean;
  sort_order: number;
};

type PredictionRow = {
  id: string;
  asset_name_ar: string;
  asset_name_en: string | null;
  symbol: string | null;
  signal: string;
  entry_price: number | string;
  target_price: number | string;
  stop_loss: number | string;
  note_ar: string;
  note_en: string | null;
  is_active: boolean;
  sort_order: number;
};

type HiddenNewsRow = {
  news_id: string;
  headline: string | null;
};

function num(value: number | string | null | undefined, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function mapStock(row: StockRow): WatchlistStock {
  return {
    id: row.id,
    symbol: String(row.symbol ?? "").toUpperCase(),
    nameAr: row.name_ar ?? "",
    nameEn: row.name_en || row.name_ar || "",
    isActive: Boolean(row.is_active),
    sortOrder: num(row.sort_order),
  };
}

function mapPrediction(row: PredictionRow): MarketPrediction | null {
  const signal = row.signal as SignalType;
  if (signal !== "buy" && signal !== "sell" && signal !== "watch") return null;
  return {
    id: row.id,
    assetNameAr: row.asset_name_ar ?? "",
    assetNameEn: row.asset_name_en || row.asset_name_ar || "",
    symbol: String(row.symbol ?? "").toUpperCase(),
    signal,
    entryPrice: num(row.entry_price),
    targetPrice: num(row.target_price),
    stopLoss: num(row.stop_loss),
    noteAr: row.note_ar ?? "",
    noteEn: row.note_en || row.note_ar || "",
    isActive: Boolean(row.is_active),
    sortOrder: num(row.sort_order),
  };
}

function stockToRow(stock: WatchlistStock): StockRow {
  return {
    id: stock.id,
    symbol: stock.symbol,
    name_ar: stock.nameAr,
    name_en: stock.nameEn,
    is_active: stock.isActive,
    sort_order: stock.sortOrder,
  };
}

function predictionToRow(prediction: MarketPrediction): PredictionRow {
  return {
    id: prediction.id,
    asset_name_ar: prediction.assetNameAr,
    asset_name_en: prediction.assetNameEn,
    symbol: prediction.symbol,
    signal: prediction.signal,
    entry_price: prediction.entryPrice,
    target_price: prediction.targetPrice,
    stop_loss: prediction.stopLoss,
    note_ar: prediction.noteAr,
    note_en: prediction.noteEn,
    is_active: prediction.isActive,
    sort_order: prediction.sortOrder,
  };
}

function settingsToRow(state: PlatformState): SettingsRow {
  return {
    id: "default",
    platform_name_ar: state.platformNameAr,
    platform_name_en: state.platformNameEn,
    hero_subtitle_ar: state.heroSubtitleAr,
    hero_subtitle_en: state.heroSubtitleEn,
    usd_to_lyd_rate: state.usdToLydRate,
    news_enabled: state.newsEnabled,
  };
}

/**
 * Load full platform state from Supabase.
 * Returns null when offline, tables missing, or project not initialized yet.
 */
export async function fetchPlatformStateFromSupabase(): Promise<PlatformState | null> {
  const client = getSupabaseBrowserClient();
  if (!client) return null;

  const [settingsRes, stocksRes, predictionsRes, hiddenRes] =
    await Promise.all([
      client.from("platform_settings").select("*").eq("id", "default").maybeSingle(),
      client.from("watchlist_stocks").select("*").order("sort_order", { ascending: true }),
      client
        .from("market_predictions")
        .select("*")
        .order("sort_order", { ascending: true }),
      client.from("hidden_news_items").select("news_id,headline"),
    ]);

  // Relation missing / network / RLS — treat as uninitialized
  if (settingsRes.error || stocksRes.error || predictionsRes.error || hiddenRes.error) {
    return null;
  }

  const settings = settingsRes.data as SettingsRow | null;
  if (!settings) {
    // Tables exist but no seed row — not ready; keep local cache
    return null;
  }

  const watchlist = ((stocksRes.data ?? []) as StockRow[]).map(mapStock);
  const predictions = ((predictionsRes.data ?? []) as PredictionRow[])
    .map(mapPrediction)
    .filter((item): item is MarketPrediction => item !== null);
  const hiddenNewsIds = ((hiddenRes.data ?? []) as HiddenNewsRow[]).map(
    (row) => String(row.news_id),
  );

  return {
    platformNameAr: settings.platform_name_ar || DEFAULT_PLATFORM_STATE.platformNameAr,
    platformNameEn: settings.platform_name_en || DEFAULT_PLATFORM_STATE.platformNameEn,
    heroSubtitleAr: settings.hero_subtitle_ar || DEFAULT_PLATFORM_STATE.heroSubtitleAr,
    heroSubtitleEn: settings.hero_subtitle_en || DEFAULT_PLATFORM_STATE.heroSubtitleEn,
    usdToLydRate: num(settings.usd_to_lyd_rate, DEFAULT_PLATFORM_STATE.usdToLydRate),
    newsEnabled: settings.news_enabled !== false,
    hiddenNewsIds,
    watchlist,
    predictions,
  };
}

export async function upsertPlatformSettings(
  state: Pick<
    PlatformState,
    | "platformNameAr"
    | "platformNameEn"
    | "heroSubtitleAr"
    | "heroSubtitleEn"
    | "usdToLydRate"
    | "newsEnabled"
  >,
): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;
  const { error } = await client.from("platform_settings").upsert(
    settingsToRow({
      ...DEFAULT_PLATFORM_STATE,
      ...state,
      watchlist: [],
      predictions: [],
      hiddenNewsIds: [],
    }),
    { onConflict: "id" },
  );
  return !error;
}

export async function upsertWatchlistStockRemote(
  stock: WatchlistStock,
): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;
  const { error } = await client
    .from("watchlist_stocks")
    .upsert(stockToRow(stock), { onConflict: "id" });
  return !error;
}

export async function removeWatchlistStockRemote(id: string): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;
  const { error } = await client.from("watchlist_stocks").delete().eq("id", id);
  return !error;
}

export async function upsertPredictionRemote(
  prediction: MarketPrediction,
): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;
  const { error } = await client
    .from("market_predictions")
    .upsert(predictionToRow(prediction), { onConflict: "id" });
  return !error;
}

export async function removePredictionRemote(id: string): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;
  const { error } = await client
    .from("market_predictions")
    .delete()
    .eq("id", id);
  return !error;
}

export async function upsertHiddenNewsRemote(
  newsId: string,
  headline?: string,
): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;
  const { error } = await client.from("hidden_news_items").upsert(
    {
      news_id: newsId,
      headline: headline ?? null,
    },
    { onConflict: "news_id" },
  );
  return !error;
}

export async function syncHiddenNewsRemote(
  hiddenNewsIds: string[],
): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;

  const ids = Array.from(
    new Set(hiddenNewsIds.map((id) => String(id).trim()).filter(Boolean)),
  );

  const { data: existing, error: readError } = await client
    .from("hidden_news_items")
    .select("news_id");
  if (readError) return false;

  const existingIds = new Set(
    ((existing ?? []) as HiddenNewsRow[]).map((row) => String(row.news_id)),
  );
  const nextIds = new Set(ids);

  const toDelete = [...existingIds].filter((id) => !nextIds.has(id));
  const toInsert = ids.filter((id) => !existingIds.has(id));

  if (toDelete.length > 0) {
    const { error } = await client
      .from("hidden_news_items")
      .delete()
      .in("news_id", toDelete);
    if (error) return false;
  }

  if (toInsert.length > 0) {
    const { error } = await client
      .from("hidden_news_items")
      .upsert(toInsert.map((news_id) => ({ news_id })), {
        onConflict: "news_id",
      });
    if (error) return false;
  }

  return true;
}

/** Push an entire platform snapshot (settings + rows). Used by Admin save/reset. */
export async function persistPlatformStateToSupabase(
  state: PlatformState,
): Promise<boolean> {
  const client = getSupabaseBrowserClient();
  if (!client) return false;

  const settingsOk = await upsertPlatformSettings(state);
  if (!settingsOk) return false;

  const { error: stocksError } = await client
    .from("watchlist_stocks")
    .upsert(state.watchlist.map(stockToRow), { onConflict: "id" });
  if (stocksError) return false;

  // Remove remote stocks no longer present
  const { data: remoteStocks } = await client
    .from("watchlist_stocks")
    .select("id");
  const localStockIds = new Set(state.watchlist.map((s) => s.id));
  const staleStocks = ((remoteStocks ?? []) as { id: string }[])
    .map((r) => r.id)
    .filter((id) => !localStockIds.has(id));
  if (staleStocks.length > 0) {
    await client.from("watchlist_stocks").delete().in("id", staleStocks);
  }

  if (state.predictions.length > 0) {
    const { error: predError } = await client
      .from("market_predictions")
      .upsert(state.predictions.map(predictionToRow), { onConflict: "id" });
    if (predError) return false;
  }

  const { data: remotePreds } = await client
    .from("market_predictions")
    .select("id");
  const localPredIds = new Set(state.predictions.map((p) => p.id));
  const stalePreds = ((remotePreds ?? []) as { id: string }[])
    .map((r) => r.id)
    .filter((id) => !localPredIds.has(id));
  if (stalePreds.length > 0) {
    await client.from("market_predictions").delete().in("id", stalePreds);
  }

  return syncHiddenNewsRemote(state.hiddenNewsIds);
}

const REALTIME_TABLES = [
  "platform_settings",
  "watchlist_stocks",
  "market_predictions",
  "hidden_news_items",
] as const;

/**
 * Subscribe to Realtime changes across platform tables.
 * Returns an unsubscribe function.
 */
export function subscribePlatformRealtime(
  onChange: () => void,
): () => void {
  const client = getSupabaseBrowserClient();
  if (!client) return () => undefined;

  let debounceTimer: number | null = null;
  const schedule = () => {
    if (debounceTimer != null) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      debounceTimer = null;
      onChange();
    }, 180);
  };

  // Unique name avoids Strict Mode remount colliding with an already-subscribed channel
  const channelName = `borsa-platform-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let channel: RealtimeChannel = client.channel(channelName);

  for (const table of REALTIME_TABLES) {
    channel = channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table },
      () => schedule(),
    );
  }

  channel.subscribe();

  return () => {
    if (debounceTimer != null) window.clearTimeout(debounceTimer);
    void client.removeChannel(channel);
  };
}
