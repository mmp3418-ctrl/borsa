"use client";

import { useLocale } from "@/components/locale-provider";
import {
  formatChange,
  formatLyd,
  formatPercent,
  formatUsd,
  isValidQuote,
  labelForField,
  naLabel,
  type FinnhubProfile,
  type FinnhubQuote,
} from "@/lib/finnhub";
import type { Locale } from "@/i18n/dictionary";

export function MetricCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "up" | "down" | "neutral";
}) {
  const toneClass =
    tone === "up"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "down"
        ? "text-red-600 dark:text-red-400"
        : "text-[var(--foreground)]";

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow)]">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className={`mt-1 text-lg font-bold tabular-nums ${toneClass}`} dir="ltr">
        {value}
      </p>
      {sub ? (
        <p className="mt-1 text-xs tabular-nums text-[var(--muted)]">{sub}</p>
      ) : null}
    </div>
  );
}

export function QuoteMetricsGrid({
  quote,
  usdToLydRate,
}: {
  quote: FinnhubQuote | null;
  usdToLydRate: number;
}) {
  const { locale, tr } = useLocale();
  const valid = isValidQuote(quote);
  const positive = (quote?.dp ?? 0) >= 0;
  const tone = valid ? (positive ? "up" : "down") : "neutral";

  const items: Array<{
    label: string;
    value: string;
    sub?: string;
    tone?: "up" | "down" | "neutral";
  }> = [
    {
      label: tr("currentPrice"),
      value: valid ? formatUsd(quote!.c) : naLabel(locale),
      sub: valid ? formatLyd(quote!.c, usdToLydRate, locale) : undefined,
    },
    {
      label: tr("change"),
      value: valid ? `$${formatChange(quote!.d)}` : naLabel(locale),
      tone,
    },
    {
      label: tr("percent"),
      value: valid ? formatPercent(quote!.dp) : naLabel(locale),
      tone,
    },
    {
      label: tr("dayHigh"),
      value: valid ? formatUsd(quote!.h) : naLabel(locale),
      sub: valid ? formatLyd(quote!.h, usdToLydRate, locale) : undefined,
    },
    {
      label: tr("dayLow"),
      value: valid ? formatUsd(quote!.l) : naLabel(locale),
      sub: valid ? formatLyd(quote!.l, usdToLydRate, locale) : undefined,
    },
    {
      label: tr("open"),
      value: valid ? formatUsd(quote!.o) : naLabel(locale),
      sub: valid ? formatLyd(quote!.o, usdToLydRate, locale) : undefined,
    },
    {
      label: tr("prevClose"),
      value: valid ? formatUsd(quote!.pc) : naLabel(locale),
      sub: valid ? formatLyd(quote!.pc, usdToLydRate, locale) : undefined,
    },
    {
      label: tr("lastUpdated"),
      value:
        valid && quote!.t
          ? new Date(
              quote!.t < 1e12 ? quote!.t * 1000 : quote!.t,
            ).toLocaleString(locale === "ar" ? "ar-LY" : "en-US")
          : naLabel(locale),
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <MetricCard key={item.label} {...item} />
      ))}
    </div>
  );
}

const PROFILE_FIELDS: Array<{ key: keyof FinnhubProfile | string; labelKey?: string }> = [
  { key: "name" },
  { key: "ticker" },
  { key: "exchange" },
  { key: "currency" },
  { key: "country" },
  { key: "finnhubIndustry" },
  { key: "marketCapitalization" },
  { key: "shareOutstanding" },
  { key: "ipo" },
  { key: "phone" },
  { key: "weburl" },
];

function formatProfileValue(
  key: string,
  value: unknown,
  locale: Locale,
): string {
  if (value == null || value === "") return naLabel(locale);
  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(value);
  }
  return String(value);
}

export function ProfileSummary({
  profile,
}: {
  profile: FinnhubProfile | Record<string, unknown> | null;
}) {
  const { locale, tr } = useLocale();

  if (!profile) {
    return (
      <p className="text-sm text-[var(--muted)]">{tr("noApiData")}</p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PROFILE_FIELDS.map(({ key }) => {
        const fieldKey = String(key);
        const value = (profile as Record<string, unknown>)[fieldKey];
        if (fieldKey === "logo") return null;
        const isUrl =
          typeof value === "string" &&
          (fieldKey === "weburl" || fieldKey === "logo") &&
          value.startsWith("http");

        return (
          <div
            key={fieldKey}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
          >
            <p className="text-xs text-[var(--muted)]">
              {labelForField(fieldKey, locale)}
            </p>
            <div className="mt-1 text-sm font-semibold break-all" dir="ltr">
              {isUrl ? (
                <a
                  href={value}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent)] hover:underline"
                >
                  {value}
                </a>
              ) : (
                formatProfileValue(fieldKey, value, locale)
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Curated metrics from /stock/metric — labels only, no raw key codes. */
export function BasicMetricsSummary({
  metricPayload,
}: {
  metricPayload: unknown;
}) {
  const { locale, tr } = useLocale();
  const metric =
    metricPayload &&
    typeof metricPayload === "object" &&
    "metric" in (metricPayload as object)
      ? ((metricPayload as { metric?: Record<string, unknown> }).metric ?? null)
      : null;

  const curated: Array<{ key: string; label: { ar: string; en: string } }> = [
    { key: "52WeekHigh", label: { ar: "أعلى 52 أسبوعاً", en: "52-Week High" } },
    { key: "52WeekLow", label: { ar: "أدنى 52 أسبوعاً", en: "52-Week Low" } },
    { key: "10DayAverageTradingVolume", label: { ar: "متوسط حجم 10 أيام", en: "10-Day Avg Volume" } },
    { key: "beta", label: { ar: "بيتا", en: "Beta" } },
    { key: "marketCapitalization", label: { ar: "القيمة السوقية", en: "Market Cap" } },
    { key: "peBasicExclExtraTTM", label: { ar: "مكرر الربحية", en: "P/E (TTM)" } },
    { key: "epsBasicExclExtraItemsTTM", label: { ar: "ربحية السهم", en: "EPS (TTM)" } },
    { key: "dividendYieldIndicatedAnnual", label: { ar: "عائد التوزيعات", en: "Dividend Yield" } },
  ];

  if (!metric) {
    return <p className="text-sm text-[var(--muted)]">{tr("noApiData")}</p>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {curated.map(({ key, label }) => {
        const value = metric[key];
        return (
          <MetricCard
            key={key}
            label={locale === "ar" ? label.ar : label.en}
            value={
              value == null || value === ""
                ? naLabel(locale)
                : typeof value === "number"
                  ? value.toLocaleString("en-US", { maximumFractionDigits: 4 })
                  : String(value)
            }
          />
        );
      })}
    </div>
  );
}

export function RecommendationsSummary({
  recommendations,
}: {
  recommendations: unknown;
}) {
  const { locale, tr } = useLocale();
  const rows = Array.isArray(recommendations) ? recommendations : [];

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--muted)]">{tr("noApiData")}</p>;
  }

  const latest = rows[0] as Record<string, unknown>;
  const fields = [
    { key: "period", ar: "الفترة", en: "Period" },
    { key: "strongBuy", ar: "شراء قوي", en: "Strong Buy" },
    { key: "buy", ar: "شراء", en: "Buy" },
    { key: "hold", ar: "احتفاظ", en: "Hold" },
    { key: "sell", ar: "بيع", en: "Sell" },
    { key: "strongSell", ar: "بيع قوي", en: "Strong Sell" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map(({ key, ar, en }) => (
        <MetricCard
          key={key}
          label={locale === "ar" ? ar : en}
          value={
            latest[key] == null || latest[key] === ""
              ? naLabel(locale)
              : String(latest[key])
          }
        />
      ))}
    </div>
  );
}
