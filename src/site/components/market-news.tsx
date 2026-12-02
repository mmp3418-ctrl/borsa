"use client";

import { ExternalLink, Newspaper } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { DeepFields } from "@/site/components/deep-fields";
import type { FinnhubNewsItem } from "@/lib/finnhub";

interface MarketNewsProps {
  hydrated: boolean;
  news: FinnhubNewsItem[];
  loading?: boolean;
  error?: string | null;
}

export function MarketNews({
  hydrated,
  news,
  loading = false,
  error = null,
}: MarketNewsProps) {
  const { locale, tr } = useLocale();
  if (!hydrated) return null;

  const preview = news.slice(0, 9);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-[var(--accent)]">
          <Newspaper className="h-5 w-5" />
          <span className="text-sm font-medium">{tr("newsTitle")}</span>
        </div>
        <h2 className="text-2xl font-bold">{tr("newsTitle")}</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">{tr("newsSubtitle")}</p>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-[var(--orange)]/30 bg-[var(--orange-soft)] px-4 py-3 text-sm text-[var(--orange)]">
          {error}
        </div>
      ) : null}

      {loading && news.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl bg-[var(--skeleton-from)]"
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
            {preview.map((item, index) => {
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
                  key={`${item.id ?? index}-${item.datetime ?? index}`}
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
                      <div className="mb-2 flex justify-between text-xs text-[var(--muted)]">
                        <span>{String(item.source ?? tr("naValue"))}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--orange)]" />
                      </div>
                      <h3 className="line-clamp-3 text-sm font-semibold leading-6">
                        {String(item.headline ?? tr("naValue"))}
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
            <DeepFields
              payload={news}
              title={tr("allGeneralNewsFields")}
            />
          </div>
        </>
      )}
    </section>
  );
}
