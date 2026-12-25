import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="print:hidden mt-10 border-t border-zinc-200/90 dark:border-white/[0.08] py-5 px-4 sm:px-6 lg:px-8 text-[11px] text-zinc-500 dark:text-zinc-400">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="font-medium text-zinc-600 dark:text-zinc-400">
          Artha Wealth • Built by <span className="text-zinc-800 dark:text-zinc-200">Shrikant Kalase</span>
        </p>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-medium">
          <Link href="/about" className="hover:text-zinc-900 dark:hover:text-white transition-colors">
            About Us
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
