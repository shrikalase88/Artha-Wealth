"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShieldCheck, Scale, Database, Info, Calculator } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 text-foreground font-sans">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              About Us
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Independent Indian market tracker, mutual fund analyzer, currency converter, and SIP planning workspace built by{" "}
              <strong className="text-foreground">Shrikant Kalase</strong>.
            </p>
          </div>

          <Link
            href="/terms"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs font-semibold shrink-0 self-start sm:self-auto"
          >
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Educational Only</span>
          </Link>
        </div>

        {/* Consolidated Regulatory & Data Feed Disclosure (moved from footer & header) */}
        <Card className="border-amber-200/90 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-500/5 rounded-2xl">
          <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                <Scale className="h-5 w-5 stroke-[1.8]" />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-semibold text-foreground">
                  Educational Workspace &amp; Regulatory Notice
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  <strong className="text-foreground">Artha Wealth</strong> — Built by{" "}
                  <strong className="text-foreground">Shrikant Kalase</strong>. Educational market research &amp; calculation workspace only;{" "}
                  <strong className="text-foreground">not a SEBI-registered Investment Adviser (RIA) or AMFI ARN distributor</strong>. Equity quotes may be delayed (~15m) or fallback snapshots when upstream feeds throttle; MF NAVs reflect AMFI End-of-Day updates.
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Nothing on this platform constitutes personalized investment advice, solicitation, or a buy/sell recommendation. Mutual fund investments are subject to market risks; read all scheme-related documents carefully before investing.
                </p>
              </div>
            </div>
            <div className="flex sm:flex-col gap-3 shrink-0 text-xs font-semibold">
              <Link href="/terms" className="text-blue-600 dark:text-blue-400 hover:underline">
                Terms &amp; Disclaimer →
              </Link>
              <Link href="/privacy" className="text-blue-600 dark:text-blue-400 hover:underline">
                Privacy Policy →
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Data Sources + Methodology + Privacy Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border bg-card backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl">
            <CardHeader className="p-5 pb-3 border-b border-border/80">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Database className="h-4 w-4 text-blue-500 stroke-[1.8]" />
                <span>Data Sources &amp; Refresh Policy</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Transparent upstream attribution and delay labeling
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5">
              <p>
                <strong className="text-foreground">Equities &amp; Indices:</strong> Public delayed market quotes (~15m exchange delay where upstream allows; labeled explicitly as Partial or Snapshot Fallback if rate-limited or during exchange holidays).
              </p>
              <p>
                <strong className="text-foreground">Mutual Funds (Direct Growth):</strong> Official AMFI daily End-of-Day NAV history via <code className="text-[11px]">api.mfapi.in</code> with exact NAV dates displayed per fund.
              </p>
              <p>
                <strong className="text-foreground">Currency Rates:</strong> Reference daily FX cross-rates via Open Exchange Rates / Yahoo FX indications; bank spreads apply at execution.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl">
            <CardHeader className="p-5 pb-3 border-b border-border/80">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calculator className="h-4 w-4 text-purple-500 stroke-[1.8]" />
                <span>Calculation Methodology</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Deterministic math computed transparently on your device
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5">
              <p>
                <strong className="text-foreground">SIP &amp; Step-Up Planner:</strong> Monthly compounding with optional annual top-up escalation and 6% inflation purchasing-power discounting (pre-tax and before expense ratios/exit loads).
              </p>
              <p>
                <strong className="text-foreground">Portfolio XIRR:</strong> Exact cashflow internal rate of return solved via Newton-Raphson over user-entered purchase dates and live AMFI NAV valuations.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border bg-card backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl">
          <CardContent className="p-5 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
              <ShieldCheck className="h-5 w-5 stroke-[1.8]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">Local-First Privacy Architecture</p>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                No forced login is required. Your watchlist, price/NAV alerts, saved SIP plans, and manual portfolio holdings stay in your browser&apos;s <code className="text-[11px]">localStorage</code> unless you explicitly submit a contact, B2B widget, or advisor-introduction request.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
