interface HeroSectionProps {
  platformName: string;
  heroSubtitle: string;
}

export function HeroSection({ platformName, heroSubtitle }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b border-[var(--border)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(13,148,136,0.16),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(234,88,12,0.1),_transparent_45%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,var(--grid-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--grid-line)_1px,transparent_1px)] [background-size:48px_48px]"
      />

      <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
        <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-tight text-[var(--foreground)] sm:text-5xl">
          {platformName}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
          {heroSubtitle}
        </p>
      </div>
    </section>
  );
}
