import { Suspense } from "react";
import { DataDumpPage } from "@/site/data-dump-page";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">
          Loading…
        </div>
      }
    >
      <DataDumpPage />
    </Suspense>
  );
}
