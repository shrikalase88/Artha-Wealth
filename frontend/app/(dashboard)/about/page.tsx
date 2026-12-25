"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShieldCheck, Scale, Sparkles, Database } from "lucide-react";
import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 text-foreground font-sans">
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Sparkles className="h-6 w-6 stroke-[1.8]" />
            </div>
            <span>About Artha Wealth &amp; Methodology</span>
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            Independent Indian market tracker, mutual fund analyzer, FX converter, and SIP planning workspace built by{" "}
            <strong className="text-foreground">Shrikant Kalase</strong>.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-border bg-card backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl">
            <CardHeader className="p-5 pb-3 border-b border-border/80">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Database className="h-4 w-4 text-blue-500 stroke-[1.8]" />
                <span>Data Sources &amp; Refresh Policy</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Honest upstream sourcing and latency disclosures
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5">
              <p>
                <strong className="text-foreground">Equities &amp; Indices:</strong> Public delayed market quotes (~15 min exchange delay where live upstream is available; labeled clearly as Snapshot Fallback when rate-limited).
              </p>
              <p>
                <strong className="text-foreground">Mutual Funds (Direct Growth):</strong> Official daily End-of-Day AMFI NAV history fetched via <code className="text-[11px]">api.mfapi.in</code> with exact NAV dates shown per fund. Trailing 1Y/3Y returns and AUM are periodic curated benchmarks.
              </p>
              <p>
                <strong className="text-foreground">Currency Rates:</strong> Daily reference cross-rates via Open Exchange Rates / Yahoo FX indications; bank/card spreads apply at execution.
              </p>
            </CardContent>
          </Card>

          <Card className="border-border bg-card backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl">
            <CardHeader className="p-5 pb-3 border-b border-border/80">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500 stroke-[1.8]" />
                <span>Local-First Privacy</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Zero forced sign-up — your watchlist &amp; portfolio stay on your device
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground leading-relaxed space-y-2.5">
              <p>
                Your saved SIP plans, mutual fund watchlist, price alerts, and manual portfolio holdings are stored strictly in browser <code className="text-[11px]">localStorage</code> unless you explicitly submit an inquiry or portfolio review form.
              </p>
              <p>
                Calculation formulas (monthly SIP, annual step-up compounding, inflation discounting, and XIRR Newton-Raphson solver) execute deterministically on your device before taxes and exit loads.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-amber-200/90 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-500/5 rounded-2xl">
          <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">
                <Scale className="h-5 w-5 stroke-[1.8]" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Regulatory Disclaimer — Educational &amp; Informational Only
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Artha Wealth and Shrikant Kalase are <strong>not</strong> SEBI-registered Investment Advisers (RIA), Research Analysts, or AMFI-registered Mutual Fund Distributors (ARN). Nothing on this platform constitutes personalized financial advice or a recommendation to buy or sell securities. Mutual fund investments are subject to market risks; read all scheme-related documents carefully.
                </p>
              </div>
            </div>
            <Link
              href="/terms"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Read Terms &amp; Privacy →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
