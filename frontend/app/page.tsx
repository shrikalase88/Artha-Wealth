import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { ArthaBrandIcon } from "@/components/brand-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { WaitlistForm } from "@/components/waitlist-form";

const PREVIEW_FUNDS = [
  {
    name: "Motilal Oswal Midcap Fund",
    meta: "Motilal Oswal · #127042",
    nav: "₹120.24",
    cagr: "14.3% 3Y",
    asOf: "24 Dec",
  },
  {
    name: "Parag Parikh Flexi Cap Fund",
    meta: "PPFAS · #122639",
    nav: "₹95.64",
    cagr: "11.2% 3Y",
    asOf: "24 Dec",
  },
  {
    name: "HDFC Mid Cap Fund",
    meta: "HDFC · #118989",
    nav: "₹230.81",
    cagr: "13.4% 3Y",
    asOf: "24 Dec",
  },
];

const MODULES = [
  {
    index: "01",
    title: "Global Markets",
    desc: "Indices, sectors, and movers across India, US, Europe, Japan, China/HK, and the Middle East with exchange-delayed quotes and market-closed state.",
    href: "/dashboard?tab=market",
    cta: "Open Markets",
  },
  {
    index: "02",
    title: "Mutual Funds",
    desc: "57 audited Direct Growth schemes with AMC metadata, ISIN, 30-update AMFI NAV curves, trailing 1Y/3Y CAGRs, and 3-fund comparison.",
    href: "/dashboard?tab=funds",
    cta: "Browse Funds",
  },
  {
    index: "03",
    title: "Currency Exchange",
    desc: "11-currency cross converter backed by daily reference FX rates from Open Exchange Rates, stamped with exact update time.",
    href: "/dashboard?tab=currency",
    cta: "Convert FX",
  },
  {
    index: "04",
    title: "SIP & Portfolio XIRR",
    desc: "Monthly compounding with annual step-up and inflation adjustment, saved goals, local watchlist alerts, and CSV portfolio export.",
    href: "/portfolio",
    cta: "Track Portfolio",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 dark:border-white/[0.08] bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto h-15 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 shadow-xs">
              <ArthaBrandIcon className="w-5 h-5" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-bold tracking-[0.12em] uppercase">Artha</span>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Wealth</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <Link href="/dashboard?tab=market" className="hover:text-foreground transition-colors">
              Markets
            </Link>
            <Link href="/dashboard?tab=funds" className="hover:text-foreground transition-colors">
              Funds
            </Link>
            <Link href="/dashboard?tab=sip" className="hover:text-foreground transition-colors">
              SIP Planner
            </Link>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              Pricing
            </a>
            <Link href="/widgets" className="hover:text-foreground transition-colors">
              Widgets
            </Link>
            <Link href="/contact" className="hover:text-foreground transition-colors">
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <Link
              href="/dashboard?tab=market"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <span>Open Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Split Hero */}
        <section className="relative border-b border-zinc-200/80 dark:border-white/[0.06]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: Editorial Copy */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-[11px] font-mono font-medium uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                India &amp; Global Finance Workspace
              </p>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.035em] text-zinc-900 dark:text-white leading-[1.08]">
                Clear numbers for Indian investors.
              </h1>

              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
                Track regional indices, audited AMFI Direct Growth mutual funds, daily reference FX rates, step-up SIPs, and portfolio XIRR in one quiet workspace — with source and timestamp on every feed.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/dashboard?tab=market"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-zinc-300 text-xs sm:text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                >
                  <span>Pricing</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>AMFI / mfapi.in EOD</span>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span>Open Exchange Rates</span>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span>Local-first, no login required</span>
              </div>
            </div>

            {/* Right: Authentic Product Snapshot Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.1] bg-white dark:bg-zinc-950/90 shadow-lg shadow-zinc-900/[0.04] dark:shadow-black/50 overflow-hidden">
                {/* Panel Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-100 dark:border-white/[0.06] bg-zinc-50/70 dark:bg-white/[0.02]">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Workspace Snapshot
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono text-zinc-500 dark:text-zinc-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    AMFI EOD · 24 Dec 2026
                  </span>
                </div>

                {/* Funds List */}
                <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                  {PREVIEW_FUNDS.map((fund) => (
                    <Link
                      key={fund.name}
                      href="/dashboard?tab=funds"
                      className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-zinc-50/80 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-[13px] font-semibold text-zinc-900 dark:text-white truncate">
                          {fund.name}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {fund.meta}
                        </p>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white tabular-nums">
                          {fund.nav}
                        </p>
                        <p className="text-[10.5px] text-emerald-600 dark:text-emerald-400">
                          {fund.cagr} · {fund.asOf}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Bottom Metrics Row: FX + SIP */}
                <div className="grid grid-cols-2 divide-x divide-zinc-100 dark:divide-white/[0.06] border-t border-zinc-100 dark:border-white/[0.06] bg-zinc-50/60 dark:bg-white/[0.015]">
                  <Link
                    href="/dashboard?tab=currency"
                    className="p-4 hover:bg-zinc-100/60 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      USD / INR · Daily Ref
                    </p>
                    <p className="text-lg font-bold font-mono text-zinc-900 dark:text-white mt-1 tabular-nums">
                      ₹92.95
                    </p>
                    <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
                      Open Exchange Rates
                    </p>
                  </Link>
                  <Link
                    href="/dashboard?tab=sip"
                    className="p-4 hover:bg-zinc-100/60 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      5Y SIP · ₹10k/mo @ 12%
                    </p>
                    <p className="text-lg font-bold font-mono text-zinc-900 dark:text-white mt-1 tabular-nums">
                      ₹8,24,864
                    </p>
                    <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
                      Illustrative · pre-tax
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Modules Index — Editorial Hairline Grid */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-zinc-200/80 dark:border-white/[0.08]">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500">
                Workspace
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-1">
                Four focused tools, one consistent interface
              </h2>
            </div>
            <p className="text-xs text-muted-foreground max-w-sm">
              When an upstream market feed throttles, cards fall back explicitly to a cached snapshot instead of displaying stale numbers as live.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-x-10">
            {MODULES.map((mod) => (
              <Link
                key={mod.index}
                href={mod.href}
                className="group py-6 border-b border-zinc-200/70 dark:border-white/[0.06] flex items-start justify-between gap-6"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 pt-1 shrink-0">
                    {mod.index}
                  </span>
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold tracking-tight text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white shrink-0 mt-1 transition-colors" />
              </Link>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section
          id="pricing"
          className="border-t border-zinc-200/80 dark:border-white/[0.06] bg-zinc-50/60 dark:bg-white/[0.015] scroll-mt-16"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8">
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-500">
                Pricing
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Free to use. Early access for alerts and embeds.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {/* Free */}
              <div className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold">Free</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Individual research &amp; SIP planning</p>
                  </div>
                  <p className="text-3xl font-bold font-mono tracking-tight">
                    ₹0 <span className="text-xs font-sans font-normal text-muted-foreground">/ forever</span>
                  </p>
                  <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {[
                      "Markets, 57 AMFI funds & FX converter",
                      "Step-up SIP & inflation goal planner",
                      "Local watchlist, alerts & XIRR CSV export",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/dashboard?tab=market"
                  className="w-full h-9.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center transition-colors"
                >
                  Open Workspace
                </Link>
              </div>

              {/* Pro Alerts */}
              <div className="rounded-2xl border border-zinc-900/20 dark:border-white/25 bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between gap-6 shadow-xs">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">Pro Alerts</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">Email, push &amp; cloud sync</p>
                    </div>
                    <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-white/10">
                      Waitlist
                    </span>
                  </div>
                  <p className="text-3xl font-bold font-mono tracking-tight">
                    ₹149 <span className="text-xs font-sans font-normal text-muted-foreground">/ mo planned</span>
                  </p>
                  <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {[
                      "Background email & web-push target alerts",
                      "Multi-device portfolio & watchlist sync",
                      "Weekly XIRR & SIP progress digest",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/pricing"
                  className="w-full h-9.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90 text-xs font-semibold flex items-center justify-center transition-opacity"
                >
                  Join Waitlist
                </Link>
              </div>

              {/* B2B Widgets */}
              <div className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-950 p-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold">B2B Widgets</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Creators, CAs, newsletters &amp; RIAs</p>
                  </div>
                  <p className="text-3xl font-bold font-mono tracking-tight">
                    ₹2,999 <span className="text-xs font-sans font-normal text-muted-foreground">/ mo pilot</span>
                  </p>
                  <ul className="space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {[
                      "White-label SIP, Market & FX cards",
                      "Domain-restricted partner embeds",
                      "Bring-your-own licensed quote feed",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/widgets"
                  className="w-full h-9.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center transition-colors"
                >
                  Request Quote
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Email Capture Strip */}
        <section className="border-t border-zinc-200/80 dark:border-white/[0.06]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1 max-w-lg">
              <h2 className="text-base sm:text-lg font-bold tracking-tight">
                Alerts &amp; morning market brief
              </h2>
              <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                Alerts currently check inside your browser when Artha Wealth is open. Leave your email for early access to background email and push delivery.
              </p>
            </div>
            <div className="w-full lg:w-auto lg:min-w-[360px]">
              <WaitlistForm
                sourceLabel="Landing Page — Morning Brief & Email/Push Alerts"
                buttonText="Notify Me"
                compact
              />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
