"use client";

import { useLocale } from "@/components/locale-provider";
import {
  formatApiDisplayValue,
  isEmptyApiValue,
  labelForField,
  naLabel,
} from "@/lib/finnhub";
import type { Locale } from "@/i18n/dictionary";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function FieldValue({
  fieldKey,
  value,
  locale,
  usdToLydRate,
  depth,
}: {
  fieldKey: string;
  value: unknown;
  locale: Locale;
  usdToLydRate?: number;
  depth: number;
}) {
  if (isEmptyApiValue(value)) {
    return <span className="text-[var(--muted)]">{naLabel(locale)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-[var(--muted)]">[]</span>;
    }
    return (
      <div className="mt-2 space-y-2">
        {value.map((item, index) => (
          <div
            key={`${fieldKey}-${index}`}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5"
          >
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[var(--orange)]">
              [{index}]
            </p>
            {isPlainObject(item) || Array.isArray(item) ? (
              <DeepEntries
                data={item}
                locale={locale}
                usdToLydRate={usdToLydRate}
                depth={depth + 1}
              />
            ) : (
              <span className="break-all text-sm tabular-nums" dir="ltr">
                {formatApiDisplayValue(fieldKey, item, locale, usdToLydRate)}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (isPlainObject(value)) {
    return (
      <div className="mt-2">
        <DeepEntries
          data={value}
          locale={locale}
          usdToLydRate={usdToLydRate}
          depth={depth + 1}
        />
      </div>
    );
  }

  const display = formatApiDisplayValue(fieldKey, value, locale, usdToLydRate);
  const isUrl =
    typeof value === "string" &&
    (fieldKey === "url" || fieldKey === "weburl" || fieldKey === "logo") &&
    value.startsWith("http");

  if (isUrl) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-sm font-semibold text-[var(--accent)] hover:underline"
        dir="ltr"
      >
        {display}
      </a>
    );
  }

  return (
    <span className="break-all text-sm font-semibold tabular-nums" dir="ltr">
      {display}
    </span>
  );
}

export function DeepEntries({
  data,
  locale,
  usdToLydRate,
  depth = 0,
}: {
  data: Record<string, unknown> | unknown[];
  locale: Locale;
  usdToLydRate?: number;
  depth?: number;
}) {
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return <p className="text-sm text-[var(--muted)]">[]</p>;
    }
    return (
      <div className="space-y-3">
        {data.map((item, index) => (
          <div
            key={`row-${index}`}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
          >
            <p className="mb-2 text-xs font-semibold text-[var(--orange)]">
              #{index + 1}
            </p>
            {isPlainObject(item) || Array.isArray(item) ? (
              <DeepEntries
                data={item}
                locale={locale}
                usdToLydRate={usdToLydRate}
                depth={depth + 1}
              />
            ) : (
              <span className="break-all text-sm tabular-nums" dir="ltr">
                {isEmptyApiValue(item) ? naLabel(locale) : String(item)}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <p className="text-sm text-[var(--muted)]">{"{}"}</p>;
  }

  return (
    <dl className={`grid gap-2 ${depth === 0 ? "sm:grid-cols-2" : ""}`}>
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
        >
          <dt className="text-[11px] font-medium text-[var(--muted)]">
            {labelForField(key, locale)}
            <span className="ms-1 opacity-50" dir="ltr">
              ({key})
            </span>
          </dt>
          <dd className="mt-1">
            <FieldValue
              fieldKey={key}
              value={value}
              locale={locale}
              usdToLydRate={usdToLydRate}
              depth={depth}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function DeepFields({
  payload,
  title,
  usdToLydRate,
  emptyLabel,
}: {
  payload: unknown;
  title?: string;
  usdToLydRate?: number;
  emptyLabel?: string;
}) {
  const { locale, tr } = useLocale();

  const empty =
    payload == null ||
    (Array.isArray(payload) && payload.length === 0) ||
    (isPlainObject(payload) && Object.keys(payload).length === 0);

  return (
    <div>
      {title ? (
        <h4 className="mb-3 text-sm font-semibold text-[var(--foreground)]">
          {title}
        </h4>
      ) : null}
      {empty ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-4 py-6 text-center text-sm text-[var(--muted)]">
          {emptyLabel || tr("noApiData")}
        </div>
      ) : isPlainObject(payload) || Array.isArray(payload) ? (
        <DeepEntries
          data={payload}
          locale={locale}
          usdToLydRate={usdToLydRate}
        />
      ) : (
        <p className="text-sm tabular-nums" dir="ltr">
          {isEmptyApiValue(payload) ? naLabel(locale) : String(payload)}
        </p>
      )}
    </div>
  );
}
