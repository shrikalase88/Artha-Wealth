import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Tag } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WaitlistForm } from "@/components/waitlist-form";

export default function PricingPage() {
  return (
    <div className="space-y-8 text-foreground font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-white/10">
              <Tag className="h-5 w-5 stroke-[1.8]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Pricing</h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            The core research and planning workspace is free with no login required. Email/push alert delivery and cloud sync are in waitlist beta.
          </p>
        </div>

        <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 text-xs font-medium shrink-0 self-start sm:self-auto">
          Free Core · Local-First
        </span>
      </div>

      {/* 3-Tier Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Free Tier */}
        <Card className="border-border bg-card rounded-2xl shadow-xs flex flex-col">
          <CardHeader className="p-6 pb-4 border-b border-border/70">
            <CardTitle className="text-base font-bold">Free</CardTitle>
            <CardDescription className="text-xs mt-1">
              Individual research &amp; SIP planning
            </CardDescription>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-3xl font-bold font-mono tracking-tight">₹0</span>
              <span className="text-xs text-muted-foreground">/ forever</span>
            </div>
          </CardHeader>
          <CardContent className="p-6 flex flex-col flex-1 justify-between gap-6">
            <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
              {[
                "India & global indices (delayed quotes, source-labeled)",
                "57 AMFI-verified Direct Growth mutual funds + compare",
                "Daily reference FX converter (11 currencies)",
                "SIP, step-up & inflation-adjusted goal planner",
                "Local watchlist, browser alerts & XIRR CSV export",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/dashboard?tab=market"
              className="w-full h-10 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Open Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Pro Alerts (Waitlist) */}
        <Card className="border-zinc-900/20 dark:border-white/25 bg-card rounded-2xl shadow-sm flex flex-col">
          <CardHeader className="p-6 pb-4 border-b border-border/70">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold">Pro Alerts</CardTitle>
                <CardDescription className="text-xs mt-1">
                  Email, push &amp; multi-device sync
                </CardDescription>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-300 text-[10px] font-mono font-medium">
                Waitlist
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-3xl font-bold font-mono tracking-tight">₹149</span>
              <span className="text-xs text-muted-foreground">/ mo planned</span>
            </div>
          </CardHeader>
          <CardContent className="p-6 flex flex-col flex-1 justify-between gap-6">
            <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
              {[
                "Everything in Free",
                "Email & web-push price/NAV target alerts",
                "Cloud-synced watchlist & portfolio across devices",
                "Weekly morning market & XIRR summary digest",
                "Early-access rate locked for beta signups",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-2">
              <WaitlistForm
                sourceLabel="Pro Alerts & Sync Plan (₹149/mo planned)"
                buttonText="Notify Me"
                compact
              />
              <p className="text-[10.5px] text-muted-foreground">
                No payment is collected until alert delivery launches.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* B2B White-Label Widgets */}
        <Card className="border-border bg-card rounded-2xl shadow-xs flex flex-col">
          <CardHeader className="p-6 pb-4 border-b border-border/70">
            <CardTitle className="text-base font-bold">B2B Widgets</CardTitle>
            <CardDescription className="text-xs mt-1">
              Creators, CAs, newsletters &amp; RIAs
            </CardDescription>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-3xl font-bold font-mono tracking-tight">₹2,999</span>
              <span className="text-xs text-muted-foreground">/ mo pilot</span>
            </div>
          </CardHeader>
          <CardContent className="p-6 flex flex-col flex-1 justify-between gap-6">
            <ul className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
              {[
                "Embeddable SIP, Market Pulse & FX cards",
                "Your brand logo, typography & light/dark colors",
                "Domain-restricted CSP (blocks unauthorized framing)",
                "Optional attribution removal on widget cards",
                "Bring-your-own licensed quote feed supported",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/widgets"
              className="w-full h-10 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 hover:opacity-90 text-xs font-semibold flex items-center justify-center gap-1.5 transition-opacity"
            >
              <span>Preview &amp; Request Quote</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Disclosure */}
      <div className="p-4 rounded-2xl border border-border bg-zinc-50/70 dark:bg-zinc-900/40 flex items-start gap-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-zinc-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Artha Wealth is an educational software utility — not a SEBI-registered Investment Adviser or AMFI ARN distributor. Equity quotes are exchange-delayed (~15m) or based on the last market close when exchanges are closed; mutual fund NAVs update from AMFI / mfapi.in End-of-Day feeds.
        </p>
      </div>
    </div>
  );
}
