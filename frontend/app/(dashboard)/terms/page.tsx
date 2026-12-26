import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Scale } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="text-foreground font-sans">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Terms of Use &amp; Regulatory Disclaimer</h1>
            <p className="text-xs text-muted-foreground">Operator: Shrikant Kalase • Last updated December 2026</p>
          </div>
        </div>

        <Card className="border-border bg-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">1. Not Investment Advice (SEBI / AMFI Disclosure)</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground space-y-3 leading-relaxed">
            <p>
              Artha Wealth is an educational and analytical software utility. Neither Artha Wealth nor Shrikant Kalase is registered with SEBI as an Investment Adviser (RIA) or Research Analyst (RA), nor with AMFI as a Mutual Fund Distributor (ARN).
            </p>
            <p>
              Mutual fund rankings, category sort orders, SIP compounding tables, XIRR calculations, and market views are for personal research only and do not constitute an offer, solicitation, or recommendation to buy, hold, or sell any financial instrument.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">2. Data Accuracy, Delays &amp; Fallback Policy</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground space-y-3 leading-relaxed">
            <p>
              While we integrate public feeds from AMFI/mfapi.in, Yahoo Finance, and Open Exchange Rates, feeds may experience exchange delays (~15 minutes), EOD settlement lag, or rate-limiting. When markets are closed or live equity quotes are unavailable, the UI shows a Market Closed status based on the last available close. Always verify execution prices with your broker, registrar (CAMS/KFintech), or AMC before transacting.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">3. White-Label &amp; B2B Widgets</CardTitle>
          </CardHeader>
          <CardContent className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            B2B and white-label finance widgets are offered on an authorized per-domain partner basis; unauthorized framing of Artha Wealth pages is restricted. Commercial redistribution of exchange-delayed quotes requires appropriate upstream data licensing or partner-supplied feeds. Contact{" "}
            <a href="mailto:shrikalase88@gmail.com" className="text-blue-600 dark:text-blue-400 underline">
              shrikalase88@gmail.com
            </a>{" "}
            for commercial or white-label setup.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
