"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import { DynamicAllFieldsPanel } from "@/features/site/components/dynamic-all-fields-panel";
import { useLocale } from "@/components/locale-provider";
import { hasValidFinnhubKey } from "@/config/finnhub";
import {
  FinnhubError,
  fetchGeneralNews,
  type FinnhubNewsItem,
} from "@/lib/finnhub";

interface NewsSectionProps {
  hydrated: boolean;
  refreshToken: number;
}

export function NewsSection({ hydrated, refreshToken }: NewsSectionProps) {
  const { locale, tr } = useLocale();
  const [news, setNews] = useState<FinnhubNewsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) return;

    if (!hasValidFinnhubKey()) {
      setNews([]);
      setError(tr("placeholderKey"));
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const items = await fetchGeneralNews();
        if (!cancelled) {
          setNews(Array.isArray(items) ? items : []);
        }
      } catch (err) {
        if (!cancelled) {
          const status = err instanceof FinnhubError ? err.status : undefined;
          setError(
            status === 401 || status === 403 || status === 429
              ? tr("rateLimited")
              : tr("newsError"),
          );
          setNews([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [hydrated, refreshToken, tr]);

  if (!hydrated) return null;

  const preview = news.slice(0, 9);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
          <Newspaper className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("newsTitle")}</span>
        </div>
        <h2 className="text-2xl font-bold text-[var(--foreground)]">
          {tr("newsTitle")}
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{tr("newsSubtitle")}</p>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {error}
        </div>
      )}

      {loading && news.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl bg-[var(--skeleton-from)]"
            />
          ))}
        </div>
      ) : news.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center text-[var(--muted)]">
          {tr("emptyNews")}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {preview.map((item) => {
              const when =
                item.datetime && Number.isFinite(item.datetime)
                  ? new Date(
                      item.datetime < 1e12
                        ? item.datetime * 1000
                        : item.datetime,
                    ).toLocaleString(locale === "ar" ? "ar-LY" : "en-US")
                  : tr("naValue");

              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-[var(--surface-muted)]">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[var(--muted)]">
                          <Newspaper className="h-8 w-8 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                        <span>{item.source || tr("naValue")}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--orange)] opacity-70" />
                      </div>
                      <h3 className="line-clamp-3 text-sm font-semibold leading-6 text-[var(--foreground)]">
                        {item.headline || tr("naValue")}
                      </h3>
                      <p className="mt-2 text-[11px] tabular-nums text-[var(--muted)]">
                        {when}
                      </p>
                    </div>
                  </a>
                </article>
              );
            })}
          </div>

          <div className="mt-8">
            <DynamicAllFieldsPanel
              payload={news}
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
        </>
      )}
    </section>
  );
}
