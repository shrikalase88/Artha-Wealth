"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, Code2, Copy, ExternalLink } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

type WidgetKind = "sip" | "market" | "currency";

const WIDGET_SPECS: Record<
  WidgetKind,
  { title: string; path: string; height: number; description: string }
> = {
  sip: {
    title: "SIP & Step-Up Wealth Planner",
    path: "/embed/sip",
    height: 620,
    description: "Interactive SIP + lump-sum + step-up + 6% inflation widget with SEBI-safe disclaimers.",
  },
  market: {
    title: "Indian & Global Market Pulse",
    path: "/embed/market?region=india",
    height: 360,
    description: "Compact indices & top equity movers ticker with transparent delay labeling.",
  },
  currency: {
    title: "INR & Multi-Currency FX Converter",
    path: "/embed/currency",
    height: 220,
    description: "Live-backed USD/EUR/GBP/AED to INR converter for NRI & finance creator sites.",
  },
};

export default function WidgetsPage() {
  const [selected, setSelected] = useState<WidgetKind>("sip");
  const [region, setRegion] = useState<"india" | "us" | "europe" | "japan">("india");
  const [copied, setCopied] = useState(false);

  const spec = WIDGET_SPECS[selected];
  const embedPath =
    selected === "market" ? `/embed/market?region=${region}` : spec.path;
  const fullUrl = `https://artha-wealth.vercel.app${embedPath}`;
  const iframeSnippet = `<iframe src="${fullUrl}" title="${spec.title} — Artha Wealth" width="100%" height="${spec.height}" style="border:0;border-radius:16px;overflow:hidden;" loading="lazy"></iframe>`;

  const handleCopy = () => {
    navigator.clipboard.writeText(iframeSnippet);
    setCopied(true);
    toast.success("HTML embed code copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 text-foreground font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Code2 className="h-6 w-6 stroke-[1.8]" />
            </div>
            <span>Embeddable B2B &amp; Creator Widgets</span>
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Drop Artha Wealth calculators and market cards onto finance blogs, advisor sites, CA portals, or newsletters in 10 seconds. Free with attribution; white-label licenses available.
          </p>
        </div>

        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold shrink-0 self-start sm:self-auto"
        >
          Request White-Label License →
        </Link>
      </div>

      {/* Selector */}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(WIDGET_SPECS) as WidgetKind[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSelected(key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              selected === key
                ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 border-zinc-900 dark:border-white"
                : "bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300"
            }`}
          >
            {WIDGET_SPECS[key].title}
          </button>
        ))}

        {selected === "market" && (
          <select
            aria-label="Widget market region"
            value={region}
            onChange={(e) => setRegion(e.target.value as "india" | "us" | "europe" | "japan")}
            className="h-9 px-3 rounded-xl border border-input bg-background text-xs font-medium"
          >
            <option value="india">Region: India (Nifty &amp; Sensex)</option>
            <option value="us">Region: US (S&amp;P &amp; Nasdaq)</option>
            <option value="europe">Region: Europe (FTSE &amp; DAX)</option>
            <option value="japan">Region: Japan (Nikkei)</option>
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Embed Code Box */}
        <Card className="lg:col-span-5 border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
          <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
            <CardTitle className="text-sm font-semibold">{spec.title}</CardTitle>
            <CardDescription className="text-xs">{spec.description}</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <pre className="p-3 rounded-xl bg-zinc-950 text-zinc-100 text-[11px] font-mono overflow-x-auto whitespace-pre-wrap break-all">
              {iframeSnippet}
            </pre>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied Snippet" : "Copy Embed Code"}
              </button>
              <Link
                href={embedPath}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 h-9 rounded-xl border border-zinc-200 dark:border-white/[0.1] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Raw
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Live Iframe Preview */}
        <Card className="lg:col-span-7 border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 overflow-hidden">
          <CardHeader className="pb-2 border-b border-zinc-100 dark:border-white/[0.06]">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-zinc-500">
              Live Iframe Preview ({embedPath})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <iframe
              key={embedPath}
              src={embedPath}
              title={spec.title}
              className="w-full rounded-xl border border-zinc-200/80 dark:border-white/[0.08]"
              style={{ height: `${spec.height}px` }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
