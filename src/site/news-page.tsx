"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { FINNHUB_API_KEY, hasValidFinnhubKey } from "@/config/finnhub";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import { softFinnhubFetch, type FinnhubNewsItem } from "@/lib/finnhub";
import { SiteShell } from "@/site/components/site-shell";

function newsItemId(item: FinnhubNewsItem, index: number): string {
  if (item.id != null && String(item.id).trim()) return String(item.id);
  if (item.datetime != null) return `dt-${item.datetime}-${index}`;
  return `idx-${index}`;
}

export function NewsPage() {
  const { locale, tr } = useLocale();
  const { newsEnabled, hiddenNewsIds, hydrated } = usePlatformStore();
  const [news, setNews] = useState<FinnhubNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const hiddenSet = useMemo(
    () => new Set(hiddenNewsIds.map((id) => String(id))),
    [hiddenNewsIds],
  );

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!newsEnabled) {
        setNews([]);
        setError(null);
        setLoading(false);
        return;
      }
      if (!hasValidFinnhubKey(FINNHUB_API_KEY)) {
        setError(tr("placeholderKey"));
        setNews([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      const result = await softFinnhubFetch<FinnhubNewsItem[]>(
        "generalNews",
        "/news?category=general",
        FINNHUB_API_KEY,
      );
      if (cancelled) return;
      if (result.ok && Array.isArray(result.data)) {
        setNews(result.data);
        setError(null);
      } else {
        setNews([]);
        setError(result.error || tr("newsError"));
      }
      setLoading(false);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshToken, tr, newsEnabled]);

  const visibleNews = useMemo(
    () =>
      news.filter((item, index) => !hiddenSet.has(newsItemId(item, index))),
    [news, hiddenSet],
  );

  return (
    <SiteShell
      refreshing={loading}
      onRefresh={() => setRefreshToken((v) => v + 1)}
    >
      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
            <Newspaper className="h-5 w-5" />
            <span className="text-sm font-medium">{tr("newsTitle")}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{tr("newsTitle")}</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">{tr("newsSubtitle")}</p>
        </div>

        {hydrated && !newsEnabled ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center text-[var(--muted)]">
            {tr("newsDisabledBanner")}
          </div>
        ) : (
          <>
            {error ? (
              <div className="mb-4 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
                {error}
              </div>
            ) : null}

            {loading && visibleNews.length === 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-56 animate-pulse rounded-2xl bg-[var(--skeleton-from)]"
                  />
                ))}
              </div>
            ) : visibleNews.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center text-[var(--muted)]">
                {tr("emptyNews")}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleNews.map((item, index) => {
                  const when =
                    item.datetime && Number.isFinite(item.datetime)
                      ? new Date(
                          (item.datetime as number) < 1e12
                            ? (item.datetime as number) * 1000
                            : (item.datetime as number),
                        ).toLocaleString(locale === "ar" ? "ar-LY" : "en-US")
                      : tr("naValue");

                  return (
                    <article
                      key={`${newsItemId(item, index)}-${item.datetime ?? index}`}
                      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] transition-transform hover:-translate-y-0.5"
                    >
                      <a
                        href={String(item.url ?? "#")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block"
                      >
                        <div className="aspect-[16/10] bg-[var(--surface-muted)]">
                          {item.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={String(item.image)}
                              alt=""
                              className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[var(--muted)]">
                              <Newspaper className="h-8 w-8 opacity-40" />
                            </div>
                          )}
                        </div>
                        <div className="p-4">
                          <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
                            <span>{String(item.source ?? tr("naValue"))}</span>
                            <ExternalLink className="h-3.5 w-3.5 text-[var(--orange)]" />
                          </div>
                          <h2 className="line-clamp-3 text-sm font-semibold leading-6">
                            {String(item.headline ?? tr("naValue"))}
                          </h2>
                          {item.summary ? (
                            <p className="mt-2 line-clamp-3 text-xs leading-5 text-[var(--muted)]">
                              {String(item.summary)}
                            </p>
                          ) : null}
                          <p className="mt-3 text-[11px] tabular-nums text-[var(--muted)]">
                            {when}
                          </p>
                        </div>
                      </a>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </SiteShell>
  );
}
