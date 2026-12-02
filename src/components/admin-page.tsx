"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Moon,
  Plus,
  Save,
  Sun,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { useTheme } from "@/components/theme-provider";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import type {
  MarketPrediction,
  SignalType,
  WatchlistStock,
} from "@/types/platform";

const emptyStockForm = {
  symbol: "",
  nameAr: "",
  nameEn: "",
  isActive: true,
  sortOrder: 0,
};

const emptyPredictionForm = {
  assetNameAr: "",
  assetNameEn: "",
  symbol: "",
  signal: "watch" as SignalType,
  entryPrice: 0,
  targetPrice: 0,
  stopLoss: 0,
  noteAr: "",
  noteEn: "",
  isActive: true,
  sortOrder: 0,
};

export function AdminPage() {
  const {
    platformNameAr,
    platformNameEn,
    heroSubtitleAr,
    heroSubtitleEn,
    usdToLydRate,
    newsEnabled,
    hiddenNewsIds,
    watchlist,
    predictions,
    hydrated,
    syncSource,
    updateState,
    upsertWatchlistStock,
    removeWatchlistStock,
    upsertPrediction,
    removePrediction,
    hideNewsItem,
    unhideNewsItem,
    setNewsEnabled,
  } = usePlatformStore();
  const { theme, toggleTheme, hydrated: themeHydrated } = useTheme();
  const { locale, setLocale, tr } = useLocale();

  const [settings, setSettings] = useState({
    platformNameAr,
    platformNameEn,
    heroSubtitleAr,
    heroSubtitleEn,
    usdToLydRate,
  });
  const [stockForm, setStockForm] = useState(emptyStockForm);
  const [predictionForm, setPredictionForm] = useState(emptyPredictionForm);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [editingPredictionId, setEditingPredictionId] = useState<string | null>(
    null,
  );
  const [savedFlash, setSavedFlash] = useState(false);
  const [hiddenNewsInput, setHiddenNewsInput] = useState("");

  useEffect(() => {
    if (!hydrated) return;
    setSettings({
      platformNameAr,
      platformNameEn,
      heroSubtitleAr,
      heroSubtitleEn,
      usdToLydRate,
    });
  }, [
    hydrated,
    platformNameAr,
    platformNameEn,
    heroSubtitleAr,
    heroSubtitleEn,
    usdToLydRate,
  ]);

  const sortedWatchlist = useMemo(
    () => [...watchlist].sort((a, b) => a.sortOrder - b.sortOrder),
    [watchlist],
  );

  const sortedPredictions = useMemo(
    () => [...predictions].sort((a, b) => a.sortOrder - b.sortOrder),
    [predictions],
  );

  const handleSaveSettings = (event: FormEvent) => {
    event.preventDefault();
    updateState({
      platformNameAr: settings.platformNameAr.trim() || platformNameAr,
      platformNameEn: settings.platformNameEn.trim() || platformNameEn,
      heroSubtitleAr: settings.heroSubtitleAr.trim() || heroSubtitleAr,
      heroSubtitleEn: settings.heroSubtitleEn.trim() || heroSubtitleEn,
      usdToLydRate: Number(settings.usdToLydRate) || usdToLydRate,
    });
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  const resetStockForm = () => {
    setStockForm(emptyStockForm);
    setEditingStockId(null);
  };

  const resetPredictionForm = () => {
    setPredictionForm(emptyPredictionForm);
    setEditingPredictionId(null);
  };

  const handleSubmitStock = (event: FormEvent) => {
    event.preventDefault();
    if (!stockForm.symbol.trim() || !stockForm.nameAr.trim()) return;

    const stock: WatchlistStock = {
      id: editingStockId ?? crypto.randomUUID(),
      symbol: stockForm.symbol.trim().toUpperCase(),
      nameAr: stockForm.nameAr.trim(),
      nameEn: stockForm.nameEn.trim() || stockForm.nameAr.trim(),
      isActive: stockForm.isActive,
      sortOrder: Number(stockForm.sortOrder) || 0,
    };

    upsertWatchlistStock(stock);
    resetStockForm();
  };

  const handleSubmitPrediction = (event: FormEvent) => {
    event.preventDefault();
    if (!predictionForm.assetNameAr.trim() || !predictionForm.noteAr.trim()) {
      return;
    }

    const prediction: MarketPrediction = {
      id: editingPredictionId ?? crypto.randomUUID(),
      assetNameAr: predictionForm.assetNameAr.trim(),
      assetNameEn:
        predictionForm.assetNameEn.trim() || predictionForm.assetNameAr.trim(),
      symbol: predictionForm.symbol.trim().toUpperCase(),
      signal: predictionForm.signal,
      entryPrice: Number(predictionForm.entryPrice) || 0,
      targetPrice: Number(predictionForm.targetPrice) || 0,
      stopLoss: Number(predictionForm.stopLoss) || 0,
      noteAr: predictionForm.noteAr.trim(),
      noteEn: predictionForm.noteEn.trim() || predictionForm.noteAr.trim(),
      isActive: predictionForm.isActive,
      sortOrder: Number(predictionForm.sortOrder) || 0,
    };

    upsertPrediction(prediction);
    resetPredictionForm();
  };

  const startEditStock = (stock: WatchlistStock) => {
    setEditingStockId(stock.id);
    setStockForm({
      symbol: stock.symbol,
      nameAr: stock.nameAr,
      nameEn: stock.nameEn,
      isActive: stock.isActive,
      sortOrder: stock.sortOrder,
    });
  };

  const startEditPrediction = (prediction: MarketPrediction) => {
    setEditingPredictionId(prediction.id);
    setPredictionForm({
      assetNameAr: prediction.assetNameAr,
      assetNameEn: prediction.assetNameEn,
      symbol: prediction.symbol,
      signal: prediction.signal,
      entryPrice: prediction.entryPrice,
      targetPrice: prediction.targetPrice,
      stopLoss: prediction.stopLoss,
      noteAr: prediction.noteAr,
      noteEn: prediction.noteEn,
      isActive: prediction.isActive,
      sortOrder: prediction.sortOrder,
    });
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)] text-[var(--muted)]">
        {tr("loading")}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs text-[var(--muted)]">{tr("adminBadge")}</p>
            <h1 className="text-lg font-bold sm:text-xl">{tr("adminTitle")}</h1>
            <p className="mt-1 text-[11px] text-[var(--accent)]">
              {syncSource === "supabase"
                ? tr("syncSourceSupabase")
                : tr("syncSourceLocal")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
              <button
                type="button"
                onClick={() => setLocale("ar")}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  locale === "ar"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)]"
                }`}
              >
                AR
              </button>
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  locale === "en"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)]"
                }`}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="theme"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]"
            >
              {themeHydrated && theme === "dark" ? (
                <Sun className="h-4 w-4 text-[var(--orange)]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm font-medium"
            >
              <ArrowRight className="h-4 w-4" />
              {tr("backHome")}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-8 sm:px-6">
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">{tr("settingsTitle")}</h2>
            {savedFlash && (
              <span className="text-sm text-[var(--accent)]">{tr("saved")}</span>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("platformNameAr")}</span>
              <input
                value={settings.platformNameAr}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, platformNameAr: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("platformNameEn")}</span>
              <input
                value={settings.platformNameEn}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, platformNameEn: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("heroSubtitleAr")}</span>
              <input
                value={settings.heroSubtitleAr}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, heroSubtitleAr: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("heroSubtitleEn")}</span>
              <input
                value={settings.heroSubtitleEn}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, heroSubtitleEn: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("usdRate")}</span>
              <input
                type="number"
                step="0.01"
                value={settings.usdToLydRate}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    usdToLydRate: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
          </div>

          <button
            type="submit"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Save className="h-4 w-4" />
            {tr("saveSettings")}
          </button>
        </form>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
          <h2 className="mb-4 text-lg font-bold">{tr("newsSettingsTitle")}</h2>
          <label className="mb-5 flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={newsEnabled}
              onChange={(e) => setNewsEnabled(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>{tr("newsEnabledLabel")}</span>
          </label>

          <h3 className="mb-2 text-sm font-semibold">{tr("hiddenNewsTitle")}</h3>
          <p className="mb-3 text-xs text-[var(--muted)]">{tr("hiddenNewsHint")}</p>
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              value={hiddenNewsInput}
              onChange={(e) => setHiddenNewsInput(e.target.value)}
              placeholder={tr("hiddenNewsIdPlaceholder")}
              className="h-11 min-w-[180px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm outline-none focus:border-[var(--accent)]"
              dir="ltr"
            />
            <button
              type="button"
              onClick={() => {
                const id = hiddenNewsInput.trim();
                if (!id) return;
                hideNewsItem(id);
                setHiddenNewsInput("");
              }}
              className="inline-flex h-11 items-center rounded-xl bg-[var(--orange)] px-4 text-sm font-semibold text-white"
            >
              {tr("hideNewsBtn")}
            </button>
          </div>

          {hiddenNewsIds.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">{tr("noHiddenNews")}</p>
          ) : (
            <ul className="grid gap-2">
              {hiddenNewsIds.map((id) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2"
                >
                  <span className="font-mono text-xs tabular-nums" dir="ltr">
                    {id}
                  </span>
                  <button
                    type="button"
                    onClick={() => unhideNewsItem(id)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold"
                  >
                    {tr("unhideNewsBtn")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleSubmitStock}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6"
        >
          <h2 className="mb-5 text-lg font-bold">
            {editingStockId ? tr("editStock") : tr("addStock")}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("ticker")}</span>
              <input
                value={stockForm.symbol}
                onChange={(e) =>
                  setStockForm((f) => ({ ...f, symbol: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                placeholder="AAPL"
                dir="ltr"
                required
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("sortOrder")}</span>
              <input
                type="number"
                value={stockForm.sortOrder}
                onChange={(e) =>
                  setStockForm((f) => ({
                    ...f,
                    sortOrder: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("nameAr")}</span>
              <input
                value={stockForm.nameAr}
                onChange={(e) =>
                  setStockForm((f) => ({ ...f, nameAr: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                required
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("nameEn")}</span>
              <input
                value={stockForm.nameEn}
                onChange={(e) =>
                  setStockForm((f) => ({ ...f, nameEn: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="flex items-center gap-3 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={stockForm.isActive}
                onChange={(e) =>
                  setStockForm((f) => ({ ...f, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>{tr("activeOnBoard")}</span>
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white"
            >
              {editingStockId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editingStockId ? tr("updateStock") : tr("addStockBtn")}
            </button>
            {editingStockId && (
              <button
                type="button"
                onClick={resetStockForm}
                className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm"
              >
                {tr("cancelEdit")}
              </button>
            )}
          </div>
        </form>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
          <h2 className="mb-5 text-lg font-bold">
            {tr("watchlistCount")} ({watchlist.length})
          </h2>
          {sortedWatchlist.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">{tr("noStocks")}</p>
          ) : (
            <ul className="grid gap-3">
              {sortedWatchlist.map((stock) => (
                <li
                  key={stock.id}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">
                        {locale === "en"
                          ? stock.nameEn || stock.nameAr
                          : stock.nameAr}
                      </h3>
                      <span
                        className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-[var(--accent)]"
                        dir="ltr"
                      >
                        {stock.symbol}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        upsertWatchlistStock({
                          ...stock,
                          isActive: !stock.isActive,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                    >
                      {stock.isActive ? (
                        <>
                          <ToggleRight className="h-4 w-4 text-[var(--accent)]" />
                          {tr("active")}
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="h-4 w-4" />
                          {tr("inactive")}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditStock(stock)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                    >
                      {tr("edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeWatchlistStock(stock.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {tr("delete")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          onSubmit={handleSubmitPrediction}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6"
        >
          <h2 className="mb-5 text-lg font-bold">
            {editingPredictionId ? tr("editPrediction") : tr("addPrediction")}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("assetNameAr")}</span>
              <input
                value={predictionForm.assetNameAr}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    assetNameAr: e.target.value,
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                required
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("assetNameEn")}</span>
              <input
                value={predictionForm.assetNameEn}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    assetNameEn: e.target.value,
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("symbolOptional")}</span>
              <input
                value={predictionForm.symbol}
                onChange={(e) =>
                  setPredictionForm((f) => ({ ...f, symbol: e.target.value }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("signal")}</span>
              <select
                value={predictionForm.signal}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    signal: e.target.value as SignalType,
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
              >
                <option value="buy">{tr("buy")}</option>
                <option value="sell">{tr("sell")}</option>
                <option value="watch">{tr("watch")}</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("entry")}</span>
              <input
                type="number"
                step="0.01"
                value={predictionForm.entryPrice}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    entryPrice: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("target")}</span>
              <input
                type="number"
                step="0.01"
                value={predictionForm.targetPrice}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    targetPrice: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("stopLoss")}</span>
              <input
                type="number"
                step="0.01"
                value={predictionForm.stopLoss}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    stopLoss: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="text-[var(--muted)]">{tr("sortOrder")}</span>
              <input
                type="number"
                value={predictionForm.sortOrder}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    sortOrder: Number(e.target.value),
                  }))
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="grid gap-2 text-sm sm:col-span-2">
              <span className="text-[var(--muted)]">{tr("noteAr")}</span>
              <textarea
                value={predictionForm.noteAr}
                onChange={(e) =>
                  setPredictionForm((f) => ({ ...f, noteAr: e.target.value }))
                }
                rows={3}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                required
              />
            </label>
            <label className="grid gap-2 text-sm sm:col-span-2">
              <span className="text-[var(--muted)]">{tr("noteEn")}</span>
              <textarea
                value={predictionForm.noteEn}
                onChange={(e) =>
                  setPredictionForm((f) => ({ ...f, noteEn: e.target.value }))
                }
                rows={3}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
                dir="ltr"
              />
            </label>
            <label className="flex items-center gap-3 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={predictionForm.isActive}
                onChange={(e) =>
                  setPredictionForm((f) => ({
                    ...f,
                    isActive: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>{tr("activeOnHome")}</span>
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white"
            >
              {editingPredictionId ? (
                <Save className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editingPredictionId ? tr("updateNote") : tr("addNote")}
            </button>
            {editingPredictionId && (
              <button
                type="button"
                onClick={resetPredictionForm}
                className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm"
              >
                {tr("cancelEdit")}
              </button>
            )}
          </div>
        </form>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow)] sm:p-6">
          <h2 className="mb-5 text-lg font-bold">
            {tr("predictionsCount")} ({predictions.length})
          </h2>
          {sortedPredictions.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">{tr("noNotes")}</p>
          ) : (
            <ul className="grid gap-3">
              {sortedPredictions.map((prediction) => (
                <li
                  key={prediction.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">
                          {locale === "en"
                            ? prediction.assetNameEn || prediction.assetNameAr
                            : prediction.assetNameAr}
                        </h3>
                        <span className="rounded-md bg-[var(--orange-soft)] px-2 py-0.5 text-xs text-[var(--orange)]">
                          {tr(prediction.signal)}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">
                        {locale === "en"
                          ? prediction.noteEn || prediction.noteAr
                          : prediction.noteAr}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          upsertPrediction({
                            ...prediction,
                            isActive: !prediction.isActive,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                      >
                        {prediction.isActive ? tr("active") : tr("inactive")}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditPrediction(prediction)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                      >
                        {tr("edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePrediction(prediction.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {tr("delete")}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
