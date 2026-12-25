import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 text-foreground font-sans">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-muted-foreground">Operator: Shrikant Kalase • Last updated December 2026</p>
          </div>
        </div>

        <Card className="border-border bg-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">1. Local-First Browser Storage</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground space-y-3 leading-relaxed">
            <p>
              Watchlist items, price/NAV alert targets, saved SIP calculations, theme selection, currency preferences, and manual portfolio holdings are stored locally inside your browser via <code className="text-[11px]">localStorage</code>. We do not collect or sell your portfolio holdings or calculations.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">2. Inquiries, Portfolio Review &amp; Email Briefs</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground space-y-3 leading-relaxed">
            <p>
              When you voluntarily submit a contact message, B2B widget request, daily brief signup, or optional portfolio review request, we collect only the name, email/phone, and message you submit along with explicit consent timestamps.
            </p>
            <p>
              If you consent to a <strong>Free Portfolio Review partner match</strong>, your details are used solely to introduce you to a SEBI-registered investment adviser or qualified partner, never sold to unrelated marketing brokers. You may request deletion anytime at{" "}
              <a href="mailto:shrikantkalase1998@gmail.com" className="text-blue-600 dark:text-blue-400 underline">
                shrikantkalase1998@gmail.com
              </a>.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">3. Third-Party Data Providers</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Market quotes, mutual fund NAVs, and reference FX rates are fetched server-side from Yahoo Finance, AMFI/mfapi.in, and Open Exchange Rates without transmitting your personal identity.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
