import { Suspense } from "react";
import { connection } from "next/server";
import { StockDetailsPage } from "@/site/stock-details-page";

interface PageProps {
  params: Promise<{ symbol: string }>;
}

function decodeSymbolParam(raw: string): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function StockPageContent({ params }: PageProps) {
  // Request-time rendering (replaces force-dynamic under cacheComponents)
  await connection();
  const resolved = await params;
  const symbol = decodeSymbolParam(resolved.symbol);

  return <StockDetailsPage symbol={symbol} />;
}

export default function StockPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--background)] text-sm text-[var(--muted)]">
          Loading…
        </div>
      }
    >
      <StockPageContent params={props.params} />
    </Suspense>
  );
}
