"use client";

import { useState, type ReactNode } from "react";
import { Braces, Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import {
  formatApiDisplayValue,
  isEmptyApiValue,
  labelForField,
} from "@/lib/finnhub";
import type { Locale } from "@/i18n/dictionary";

type JsonPayload = Record<string, unknown> | unknown[] | null | undefined;

interface DynamicAllFieldsPanelProps {
  payload: JsonPayload;
  title?: string;
  usdToLydRate?: number;
  preferKeys?: string[];
  className?: string;
  defaultShowRaw?: boolean;
  compact?: boolean;
  showCopy?: boolean;
}

function na(locale: Locale) {
  return locale === "ar" ? "غير متوفر / N/A" : "N/A / غير متوفر";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function orderEntries(
  record: Record<string, unknown>,
  preferKeys?: string[],
): [string, unknown][] {
  const entries = Object.entries(record);
  if (!preferKeys?.length) return entries;

  const preferred = preferKeys
    .filter((key) => Object.prototype.hasOwnProperty.call(record, key))
    .map((key) => [key, record[key]] as [string, unknown]);

  const rest = entries.filter(([key]) => !preferKeys.includes(key));
  return [...preferred, ...rest];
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
    return (
      <span className="text-[var(--muted)] tabular-nums">{na(locale)}</span>
    );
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
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-2"
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[var(--orange)]">
              [{index}]
            </p>
            {isPlainObject(item) || Array.isArray(item) ? (
              <ObjectEntries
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
        <ObjectEntries
          data={value}
          locale={locale}
          usdToLydRate={usdToLydRate}
          depth={depth + 1}
        />
      </div>
    );
  }

  const display = formatApiDisplayValue(
    fieldKey,
    value,
    locale,
    usdToLydRate,
  );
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
        className="break-all text-sm font-semibold text-[var(--accent)] underline-offset-2 hover:underline"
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

function ObjectEntries({
  data,
  locale,
  usdToLydRate,
  preferKeys,
  depth = 0,
}: {
  data: Record<string, unknown> | unknown[];
  locale: Locale;
  usdToLydRate?: number;
  preferKeys?: string[];
  depth?: number;
}) {
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return (
        <p className="text-sm text-[var(--muted)]">
          {locale === "ar" ? "مصفوفة فارغة" : "Empty array"}
        </p>
      );
    }

    return (
      <div className="space-y-3">
        {data.map((item, index) => (
          <div
            key={`arr-${index}`}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
          >
            <p className="mb-2 text-xs font-semibold text-[var(--orange)]">
              #{index + 1}
            </p>
            {isPlainObject(item) || Array.isArray(item) ? (
              <ObjectEntries
                data={item}
                locale={locale}
                usdToLydRate={usdToLydRate}
                depth={depth + 1}
              />
            ) : (
              <span className="break-all text-sm tabular-nums" dir="ltr">
                {isEmptyApiValue(item) ? na(locale) : String(item)}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  const ordered = orderEntries(data, preferKeys);

  return (
    <dl
      className={`grid gap-2 ${depth === 0 ? "sm:grid-cols-2" : "grid-cols-1"}`}
    >
      {ordered.map(([key, value]) => (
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
          <dd className="mt-1 text-[var(--foreground)]">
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

export function DynamicAllFieldsPanel({
  payload,
  title,
  usdToLydRate,
  preferKeys,
  className = "",
  defaultShowRaw = false,
  compact = false,
  showCopy = true,
}: DynamicAllFieldsPanelProps) {
  const { locale, tr } = useLocale();
  const [showRaw, setShowRaw] = useState(defaultShowRaw);
  const [copied, setCopied] = useState(false);

  const empty =
    payload == null ||
    (Array.isArray(payload) && payload.length === 0) ||
    (isPlainObject(payload) && Object.keys(payload).length === 0);

  const rawJson = empty ? "" : JSON.stringify(payload, null, 2);

  const handleCopy = async () => {
    if (!rawJson) return;
    try {
      await navigator.clipboard.writeText(rawJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  let body: ReactNode;

  if (empty) {
    body = (
      <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-4 py-6 text-center text-sm text-[var(--muted)]">
        {tr("noApiData")}
      </div>
    );
  } else if (showRaw) {
    body = (
      <pre
        className={`overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-start text-xs leading-5 text-[var(--foreground)] ${
          compact ? "max-h-48" : "max-h-96"
        }`}
        dir="ltr"
      >
        {rawJson}
      </pre>
    );
  } else if (Array.isArray(payload) || isPlainObject(payload)) {
    body = (
      <ObjectEntries
        data={payload}
        locale={locale}
        usdToLydRate={usdToLydRate}
        preferKeys={preferKeys}
      />
    );
  } else {
    body = (
      <p className="text-sm tabular-nums" dir="ltr">
        {String(payload)}
      </p>
    );
  }

  return (
    <div className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {title ? (
          <h4 className="text-sm font-semibold text-[var(--foreground)]">
            {title}
          </h4>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-2">
          {showCopy && !empty ? (
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[var(--orange)]" />
              )}
              {copied ? tr("copiedJson") : tr("copyJson")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setShowRaw((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
          >
            <Braces className="h-3.5 w-3.5 text-[var(--orange)]" />
            {showRaw ? tr("hideRawJson") : tr("showRawJson")}
            {showRaw ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
      {body}
    </div>
  );
}
