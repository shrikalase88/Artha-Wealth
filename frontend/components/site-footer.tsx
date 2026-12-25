import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-10 border-t border-zinc-200/90 dark:border-white/[0.08] pt-5 pb-6 px-4 sm:px-6 lg:px-8 text-[11px] text-zinc-500 dark:text-zinc-400">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        <p className="leading-relaxed max-w-3xl">
          <strong className="text-zinc-700 dark:text-zinc-300">Artha Wealth</strong> — Built by{" "}
          <span className="font-medium text-zinc-700 dark:text-zinc-300">Shrikant Kalase</span>. Educational market research &amp; calculation workspace only;{" "}
          <strong>not a SEBI-registered Investment Adviser (RIA) or AMFI ARN distributor</strong>. Equity quotes may be delayed (~15m) or fallback snapshots when upstream feeds throttle; MF NAVs reflect AMFI End-of-Day updates.
        </p>

        <nav aria-label="Legal and B2B links" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 shrink-0 font-medium">
          <Link href="/about" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            Methodology
          </Link>
          <Link href="/widgets" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            B2B Widgets
          </Link>
          <Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            Terms &amp; Disclaimer
          </Link>
          <Link href="/contact" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
