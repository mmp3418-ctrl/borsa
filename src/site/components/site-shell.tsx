"use client";

import { Suspense, type ReactNode } from "react";
import { useLocale } from "@/components/locale-provider";
import { usePlatformStore } from "@/hooks/usePlatformStore";
import { SiteHeader } from "@/site/components/header";

interface SiteShellProps {
  children: ReactNode;
  lastUpdated?: Date | null;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function SiteShell({
  children,
  lastUpdated = null,
  refreshing,
  onRefresh,
}: SiteShellProps) {
  const { locale, tr } = useLocale();
  const {
    platformNameAr,
    platformNameEn,
    usdToLydRate,
    hydrated,
  } = usePlatformStore();

  const platformName =
    locale === "en"
      ? platformNameEn || platformNameAr
      : platformNameAr || platformNameEn;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* usePathname() inside SiteHeader needs a Suspense boundary under Cache Components */}
      <Suspense
        fallback={
          <div className="h-[4.5rem] border-b border-[var(--border)] bg-[var(--surface)]" />
        }
      >
        <SiteHeader
          platformName={
            hydrated
              ? platformName || tr("heroFallbackTitle")
              : tr("heroFallbackTitle")
          }
          usdToLydRate={usdToLydRate || 7.5}
          lastUpdated={lastUpdated}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      </Suspense>
      <main>{children}</main>
      <footer className="mx-auto w-full max-w-7xl border-t border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)] sm:px-6 lg:px-8">
        {(platformName || tr("heroFallbackTitle")) + " — " + tr("footer")}
      </footer>
    </div>
  );
}
