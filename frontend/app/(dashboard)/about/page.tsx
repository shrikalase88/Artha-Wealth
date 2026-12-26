import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Calculator, Database, Scale, ShieldCheck, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="text-foreground font-sans space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Building2 className="h-5 w-5 stroke-[1.8]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">About Us</h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Built for Indian retail investors and financial creators — combining equity indices, direct mutual fund tracking, currency conversion, portfolio XIRR, and SIP planning in one fast workspace.
          </p>
        </div>

        <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold shrink-0 self-start sm:self-auto">
          Educational Use Only
        </span>
      </div>

      {/* Symmetrical 2x2 Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        <Card className="border-border bg-card rounded-2xl shadow-xs flex flex-col">
          <CardHeader className="p-5 pb-3 border-b border-border/70">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Market Data &amp; Feed Cadence</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5 flex-1">
            <p>
              <strong className="text-foreground">Equities &amp; Sectors:</strong> Global indices across India, US, Europe, Japan, China, and the Middle East use public delayed quotes (~15m) or last available close when exchanges are shut.
            </p>
            <p>
              <strong className="text-foreground">Mutual Funds &amp; FX:</strong> Direct Growth scheme NAVs update from official AMFI End-of-Day feeds (<code className="text-[11px]">mfapi.in</code>), and currencies reflect daily FX cross-rates.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card rounded-2xl shadow-xs flex flex-col">
          <CardHeader className="p-5 pb-3 border-b border-border/70">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Calculator className="h-4 w-4 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>Financial Calculation Standards</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5 flex-1">
            <p>
              <strong className="text-foreground">SIP &amp; Step-Up Planner:</strong> Computes monthly compounding, annual top-up escalation, and optional 6% inflation discounting on a pre-tax basis.
            </p>
            <p>
              <strong className="text-foreground">Portfolio XIRR:</strong> Solves exact cashflow-weighted annualized return (XIRR) directly against your purchase dates and latest AMFI NAVs.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card rounded-2xl shadow-xs flex flex-col">
          <CardHeader className="p-5 pb-3 border-b border-border/70">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Privacy &amp; Device Ownership</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5 flex-1">
            <p>
              <strong className="text-foreground">No Forced Login:</strong> Your watchlist, target price/NAV alerts, saved SIP goals, and holdings stay inside your browser&apos;s <code className="text-[11px]">localStorage</code>.
            </p>
            <p>
              <strong className="text-foreground">Explicit Submissions Only:</strong> Personal details are transmitted only when you submit a contact inquiry, B2B widget request, or consented portfolio review form.
            </p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/90 dark:border-amber-500/25 bg-amber-50/40 dark:bg-amber-500/[0.04] rounded-2xl shadow-xs flex flex-col">
          <CardHeader className="p-5 pb-3 border-b border-amber-200/70 dark:border-amber-500/15">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Scale className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Regulatory &amp; Data Disclosure</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5 flex-1">
            <p>
              <strong className="text-foreground">Artha Wealth</strong> — Built by{" "}
              <strong className="text-foreground">Shrikant Kalase</strong>. Educational market research &amp; calculation workspace only;{" "}
              <strong className="text-foreground">not a SEBI-registered Investment Adviser (RIA) or AMFI ARN distributor</strong>.
            </p>
            <p>
              Equity quotes may be delayed (~15m) or based on the last available close when markets are shut; MF NAVs reflect AMFI End-of-Day updates. Mutual fund investments are subject to market risks.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Governance & Direct Links Row */}
      <Card className="border-border bg-card rounded-2xl shadow-xs">
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-foreground">
              Maintained by Shrikant Kalase
            </p>
            <p className="text-xs text-muted-foreground">
              Questions about data methodology, B2B white-label licensing, or legal policies?
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold shrink-0">
            <Link href="/terms" className="text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Terms &amp; Disclaimer
            </Link>
            <Link href="/privacy" className="text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Privacy Policy
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90 transition-opacity"
            >
              <span>Contact Us</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
