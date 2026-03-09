import { StoreHeader } from "@/components/layout/store-header";
import { IntroSplashOnce } from "@/components/motion/intro-splash-once";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grain-overlay relative min-h-screen overflow-x-clip">
      <IntroSplashOnce />
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-6 top-0 h-full w-px bg-gradient-to-b from-foreground/25 via-foreground/10 to-transparent" />
        <div className="absolute right-6 top-0 h-full w-px bg-gradient-to-b from-foreground/25 via-foreground/10 to-transparent" />
        <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_30%_10%,rgba(27,43,67,0.16),transparent_58%)]" />
      </div>
      <StoreHeader />
      <div className="relative mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 md:py-10">{children}</div>
      <footer className="mx-auto mt-14 w-full max-w-7xl border-t border-foreground/12 px-4 pb-12 pt-6 text-xs uppercase tracking-[0.18em] text-muted-foreground sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>Diff Editorial Commerce</p>
          <p>Bangkok Studio · 2026</p>
        </div>
      </footer>
    </div>
  );
}
