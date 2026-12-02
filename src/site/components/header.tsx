"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CandlestickChart, Moon, Newspaper, RefreshCw, Sun } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { useTheme } from "@/components/theme-provider";

interface SiteHeaderProps {
  platformName: string;
  usdToLydRate: number;
  lastUpdated?: Date | null;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function SiteHeader({
  platformName,
  usdToLydRate,
  lastUpdated = null,
  refreshing = false,
  onRefresh,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { theme, toggleTheme, hydrated: themeHydrated } = useTheme();
  const { locale, setLocale, tr, hydrated: localeHydrated } = useLocale();

  const nav = [
    { href: "/", label: tr("navStocks"), icon: CandlestickChart },
    { href: "/news", label: tr("navNews"), icon: Newspaper },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <Link
            href="/"
            className="block truncate text-base font-bold tracking-tight text-[var(--foreground)] sm:text-lg"
          >
            {platformName}
          </Link>
          {lastUpdated ? (
            <p className="mt-1 text-xs tabular-nums text-[var(--muted)]">
              {tr("lastUpdated")}{" "}
              {lastUpdated.toLocaleTimeString(
                locale === "ar" ? "ar-LY" : "en-US",
              )}
            </p>
          ) : null}
        </div>

        <nav className="flex flex-wrap items-center gap-1.5">
          {nav.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/stocks/")
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)] hover:bg-[var(--hover)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-medium sm:text-sm"
            dir="ltr"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--orange)]" />
            <span className="tabular-nums">
              1 USD = {Number(usdToLydRate).toFixed(2)} LYD
            </span>
          </div>

          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm font-medium transition-colors hover:bg-[var(--hover)] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">{tr("refreshNow")}</span>
            </button>
          ) : null}

          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
            <button
              type="button"
              onClick={() => setLocale("ar")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                localeHydrated && locale === "ar"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              AR
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                localeHydrated && locale === "en"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? tr("themeLight") : tr("themeDark")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] transition-colors hover:bg-[var(--hover)]"
          >
            {themeHydrated && theme === "dark" ? (
              <Sun className="h-4 w-4 text-[var(--orange)]" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
