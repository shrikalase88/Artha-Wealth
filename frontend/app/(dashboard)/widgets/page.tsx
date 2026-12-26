"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowRightLeft,
  Calculator,
  CheckCircle2,
  Code2,
  Lock,
  Send,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

type WidgetKind = "sip" | "market" | "currency";
type PreviewTheme = "light" | "dark";

const WIDGET_CATALOG: Record<
  WidgetKind,
  { title: string; subtitle: string; badge: string }
> = {
  sip: {
    title: "SIP & Step-Up Wealth Planner",
    subtitle: "Monthly SIP, annual step-up %, 6% inflation adjustment, and milestone cards.",
    badge: "Highest Engagement",
  },
  market: {
    title: "India & Global Market Pulse",
    subtitle: "Nifty 50, Sensex, Bank Nifty & top sector movers with source/delay labeling.",
    badge: "Daily Return Traffic",
  },
  currency: {
    title: "INR & Cross-Currency FX Converter",
    subtitle: "USD, EUR, GBP, AED, SGD to INR conversion card for NRI & finance portals.",
    badge: "Newsletter Ready",
  },
};

export default function WidgetsPage() {
  const [selected, setSelected] = useState<WidgetKind>("sip");
  const [previewTheme, setPreviewTheme] = useState<PreviewTheme>("dark");

  // White-label access request form
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [domain, setDomain] = useState("");
  const [widgetBundle, setWidgetBundle] = useState("All 3 Widgets Bundle");
  const [notes, setNotes] = useState("");
  const [websiteTrap, setWebsiteTrap] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const isDarkPreview = previewTheme === "dark";

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !domain.trim()) {
      toast.error("Please enter your name, work email, and website domain.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "b2b_widget",
          name,
          email,
          domain,
          widgetBundle,
          message: notes || `Requested white-label access for: ${widgetBundle}`,
          website_url: websiteTrap,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Could not submit white-label request.");
        return;
      }
      setSubmittedRef(json.id);
      toast.success(`Request submitted (Ref: ${json.id}). We will follow up with custom branding & domain pricing.`);
      setName("");
      setEmail("");
      setDomain("");
      setNotes("");
    } catch {
      toast.error("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 text-foreground font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Code2 className="h-6 w-6 stroke-[1.8]" />
            </div>
            <span>B2B White-Label Finance Widgets</span>
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-2xl">
            White-label, domain-restricted widgets built for finance creators, CAs, newsletters, and SEBI-registered advisory sites — branded with your logo, colors, and zero competing links.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold shrink-0 self-start sm:self-auto">
          <Lock className="h-3.5 w-3.5" />
          <span>Domain-Locked Partner Access</span>
        </div>
      </div>

      {/* Widget Selector & Preview Theme Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(WIDGET_CATALOG) as WidgetKind[]).map((key) => (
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
              {WIDGET_CATALOG[key].title}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/[0.08]">
          {(["dark", "light"] as PreviewTheme[]).map((themeOption) => (
            <button
              key={themeOption}
              type="button"
              onClick={() => setPreviewTheme(themeOption)}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
                previewTheme === themeOption
                  ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-xs"
                  : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {themeOption} Sample
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sample Preview Gallery (No raw URL / No copyable embed code) */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 overflow-hidden">
            <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06] flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm font-semibold">{WIDGET_CATALOG[selected].title}</CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {WIDGET_CATALOG[selected].subtitle}
                </CardDescription>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shrink-0">
                {WIDGET_CATALOG[selected].badge}
              </span>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 select-none">
              {/* Mocked Partner Browser/Site Container */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 transition-colors space-y-4 ${
                  isDarkPreview
                    ? "bg-[#09090b] text-white border-white/10"
                    : "bg-zinc-50 text-zinc-900 border-zinc-200"
                }`}
              >
                {/* Partner Branding Chrome */}
                <div className="flex items-center justify-between border-b pb-3 border-current/10">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                      YB
                    </span>
                    <div>
                      <p className="text-xs font-bold leading-none">Your Brand / Advisory</p>
                      <p className={`text-[10px] font-mono mt-0.5 ${isDarkPreview ? "text-zinc-400" : "text-zinc-500"}`}>
                        tools.yourbrand.in • White-Label Sample
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono border ${
                    isDarkPreview
                      ? "bg-white/5 border-white/10 text-zinc-300"
                      : "bg-white border-zinc-200 text-zinc-600"
                  }`}>
                    White-Label Preview
                  </span>
                </div>

                {/* Sample Widget Visual */}
                {selected === "sip" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-bold">SIP &amp; Step-Up Goal Modeler</span>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-500 font-semibold">
                        +10% Annual Step-Up
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className={`p-3 rounded-xl border ${isDarkPreview ? "bg-zinc-900/80 border-white/10" : "bg-white border-zinc-200"}`}>
                        <p className="text-[10px] opacity-65 uppercase">Monthly SIP</p>
                        <p className="text-sm sm:text-base font-bold font-mono mt-1">₹15,000</p>
                      </div>
                      <div className={`p-3 rounded-xl border ${isDarkPreview ? "bg-zinc-900/80 border-white/10" : "bg-white border-zinc-200"}`}>
                        <p className="text-[10px] opacity-65 uppercase">Horizon</p>
                        <p className="text-sm sm:text-base font-bold font-mono mt-1">15 Years</p>
                      </div>
                      <div className={`p-3 rounded-xl border ${isDarkPreview ? "bg-blue-500/10 border-blue-500/30" : "bg-blue-50 border-blue-200"}`}>
                        <p className="text-[10px] text-blue-500 font-bold uppercase">Est. Corpus</p>
                        <p className="text-sm sm:text-base font-bold font-mono mt-1 text-blue-500">₹1.30 Cr</p>
                      </div>
                    </div>

                    <div className={`h-3 w-full rounded-full overflow-hidden flex ${isDarkPreview ? "bg-zinc-800" : "bg-zinc-200"}`}>
                      <div className="w-[44%] bg-zinc-500" />
                      <div className="flex-1 bg-gradient-to-r from-blue-500 to-emerald-400" />
                    </div>
                  </div>
                )}

                {selected === "market" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                        India Benchmark Pulse
                      </span>
                      <span className="text-[10px] font-mono opacity-65">Delayed Quotes (~15m)</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { label: "NIFTY 50", val: "25,280.40", pct: "+0.62%" },
                        { label: "SENSEX", val: "83,115.20", pct: "+0.58%" },
                        { label: "BANK NIFTY", val: "53,410.80", pct: "+0.41%" },
                      ].map((item) => (
                        <div key={item.label} className={`p-3 rounded-xl border ${isDarkPreview ? "bg-zinc-900/80 border-white/10" : "bg-white border-zinc-200"}`}>
                          <p className="text-[10px] opacity-65 font-semibold">{item.label}</p>
                          <p className="text-sm font-bold font-mono mt-0.5">{item.val}</p>
                          <p className="text-[10px] font-mono text-emerald-500 mt-0.5">{item.pct}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selected === "currency" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <ArrowRightLeft className="h-3.5 w-3.5 text-blue-500" />
                        Currency FX Converter
                      </span>
                      <span className="text-[10px] font-mono opacity-65">Daily FX Rates</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className={`p-3 rounded-xl border ${isDarkPreview ? "bg-zinc-900/80 border-white/10" : "bg-white border-zinc-200"}`}>
                        <p className="text-[10px] opacity-65">Convert Amount</p>
                        <p className="text-base font-bold font-mono mt-0.5">$1,000 USD</p>
                      </div>
                      <div className={`p-3 rounded-xl border ${isDarkPreview ? "bg-blue-500/10 border-blue-500/30" : "bg-blue-50 border-blue-200"}`}>
                        <p className="text-[10px] text-blue-500 font-bold">Converted Value</p>
                        <p className="text-base font-bold font-mono mt-0.5 text-blue-500">₹92,910.90 INR</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-current/10 text-[10px] opacity-65">
                  <span>Illustrative &amp; informational only</span>
                  <span>Custom Brand Attribution Option</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* What White-Label Partners Receive */}
          <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
              Included With White-Label Partner Setup
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                "Your brand logo, typography & accent palette",
                "Domain-restricted CSP (zero unauthorized hotlinking)",
                "Optional attribution removal on all widget cards",
                "Custom feed hookup (bring your own licensed quotes or AMFI EOD)",
              ].map((perk) => (
                <div key={perk} className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{perk}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* White-Label Access Request Form */}
        <Card className="lg:col-span-5 border-blue-200/90 dark:border-blue-500/20 bg-white dark:bg-zinc-900/60">
          <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Request White-Label Access
            </CardTitle>
            <CardDescription className="text-xs">
              Share your domain &amp; use case to receive custom embed credentials and licensing pricing.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            {submittedRef ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2 text-xs">
                <p className="font-bold text-emerald-700 dark:text-emerald-300">
                  White-Label Request Received (Ref: {submittedRef})
                </p>
                <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Thank you — Shrikant will reach out within 24 hours with a domain-locked demo URL and white-label setup details.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="text-blue-600 dark:text-blue-400 font-semibold underline cursor-pointer pt-1"
                >
                  Submit another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestAccess} className="space-y-3.5">
                <input
                  type="text"
                  tabIndex={-1}
                  aria-hidden="true"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                  className="hidden"
                />

                <div className="space-y-1">
                  <label htmlFor="wl-name" className="text-xs font-medium">
                    Full Name
                  </label>
                  <input
                    id="wl-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Deshmukh"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="wl-email" className="text-xs font-medium">
                    Work Email
                  </label>
                  <input
                    id="wl-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@firm.in"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="wl-domain" className="text-xs font-medium">
                    Website / Newsletter Domain
                  </label>
                  <input
                    id="wl-domain"
                    type="text"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="e.g. wealthcraft.in"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="wl-bundle" className="text-xs font-medium">
                    Interested Widget(s)
                  </label>
                  <select
                    id="wl-bundle"
                    value={widgetBundle}
                    onChange={(e) => setWidgetBundle(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-medium"
                  >
                    <option value="All 3 Widgets Bundle">All 3 Widgets Bundle (SIP + Market + FX)</option>
                    <option value="SIP & Step-Up Planner">SIP &amp; Step-Up Planner Only</option>
                    <option value="India & Global Market Pulse">India &amp; Global Market Pulse Only</option>
                    <option value="INR Currency Converter">INR Currency Converter Only</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="wl-notes" className="text-xs font-medium">
                    Branding / Traffic Notes (Optional)
                  </label>
                  <textarea
                    id="wl-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Brand hex colors, expected monthly readers, or custom mutual fund feeds needed..."
                    className="w-full p-2.5 rounded-xl border border-input bg-background text-xs resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{submitting ? "Submitting..." : "Request White-Label Quote"}</span>
                </button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
