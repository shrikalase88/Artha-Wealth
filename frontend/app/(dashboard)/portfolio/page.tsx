"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Bell,
  Bookmark,
  Briefcase,
  Calculator,
  Download,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { DEFAULT_TOP_FUNDS, isNavStale, MutualFundItem } from "@/lib/market-config";
import { WaitlistForm } from "@/components/waitlist-form";
import {
  calculateXirr,
  deleteSipPlan,
  getPortfolioHoldings,
  getSavedSipPlans,
  getWatchlist,
  PortfolioHolding,
  removeWatchlistItem,
  SavedSipPlan,
  savePortfolioHoldings,
  STORAGE_CHANGE_EVENT,
  updateWatchlistAlert,
  WatchlistEntry,
} from "@/lib/artha-storage";
import { toast } from "sonner";

const fetcher = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null));

export default function PortfolioPage() {
  const { data: fundsPayload } = useSWR<MutualFundItem[] | { funds?: MutualFundItem[] }>(
    "/api/v1/market/top-funds",
    fetcher,
    {
      fallbackData: DEFAULT_TOP_FUNDS,
      revalidateOnFocus: false,
    }
  );
  const { data: indiaMarket } = useSWR("/api/v1/market/summary?region=india", fetcher, {
    revalidateOnFocus: false,
  });

  const funds = useMemo(
    () =>
      Array.isArray(fundsPayload)
        ? fundsPayload
        : fundsPayload?.funds || DEFAULT_TOP_FUNDS,
    [fundsPayload]
  );

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [holdings, setHoldings] = useState<PortfolioHolding[]>([]);
  const [sipPlans, setSipPlans] = useState<SavedSipPlan[]>([]);
  const [alertEdits, setAlertEdits] = useState<Record<string, string>>({});

  // Add holding form
  const [selectedSchemeCode, setSelectedSchemeCode] = useState<string>(DEFAULT_TOP_FUNDS[0].code);
  const [investedInput, setInvestedInput] = useState<string>("50000");
  const [unitsInput, setUnitsInput] = useState<string>("550");
  const [purchaseDateInput, setPurchaseDateInput] = useState<string>("2025-01-15");

  // Advisor review lead form
  const [reviewName, setReviewName] = useState("");
  const [reviewEmail, setReviewEmail] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewConsent, setReviewConsent] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [websiteTrap, setWebsiteTrap] = useState("");

  useEffect(() => {
    const sync = () => {
      setWatchlist(getWatchlist());
      setHoldings(getPortfolioHoldings());
      setSipPlans(getSavedSipPlans());
    };
    sync();
    window.addEventListener(STORAGE_CHANGE_EVENT, sync);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, sync);
  }, []);

  const livePriceLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of funds) map.set(`fund:${f.code}`, f.nav);
    for (const idx of indiaMarket?.indices || []) map.set(`symbol:${idx.symbol || idx.short}`, idx.price);
    for (const st of indiaMarket?.stocks || []) map.set(`symbol:${st.symbol}`, st.price);
    return map;
  }, [funds, indiaMarket]);

  const handleAddHolding = (e: React.FormEvent) => {
    e.preventDefault();
    const fund = funds.find((f) => f.code === selectedSchemeCode);
    const investedAmount = Number(investedInput);
    const units = Number(unitsInput);
    if (!fund || !Number.isFinite(investedAmount) || investedAmount <= 0 || !Number.isFinite(units) || units <= 0) {
      toast.error("Enter valid positive invested amount and units.");
      return;
    }
    const next: PortfolioHolding[] = [
      {
        id: `h_${Date.now()}`,
        code: fund.code,
        name: fund.name,
        investedAmount,
        units,
        purchaseDate: purchaseDateInput || new Date().toISOString().slice(0, 10),
      },
      ...holdings,
    ];
    savePortfolioHoldings(next);
    setHoldings(next);
    toast.success(`Added ${fund.name} to your local portfolio`);
  };

  const handleDeleteHolding = (id: string) => {
    const next = holdings.filter((h) => h.id !== id);
    savePortfolioHoldings(next);
    setHoldings(next);
    toast.success("Holding removed");
  };

  const portfolioMetrics = useMemo(() => {
    let totalInvested = 0;
    let totalCurrent = 0;
    const cashflows: Array<{ amount: number; date: Date }> = [];

    for (const h of holdings) {
      const liveNav = funds.find((f) => f.code === h.code)?.nav ?? 0;
      const currentVal = liveNav > 0 ? h.units * liveNav : h.investedAmount;
      totalInvested += h.investedAmount;
      totalCurrent += currentVal;
      cashflows.push({ amount: -h.investedAmount, date: new Date(h.purchaseDate || Date.now()) });
    }
    if (holdings.length > 0 && totalCurrent > 0) {
      cashflows.push({ amount: totalCurrent, date: new Date() });
    }

    const totalGain = totalCurrent - totalInvested;
    const absReturnPct = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;
    const xirr = calculateXirr(cashflows);

    return { totalInvested, totalCurrent, totalGain, absReturnPct, xirr };
  }, [holdings, funds]);

  const handleExportCsv = () => {
    if (holdings.length === 0) return;
    const header = "Scheme Code,Scheme Name,Purchase Date,Units,Invested INR,Current NAV,Current Value INR\n";
    const rows = holdings
      .map((h) => {
        const nav = funds.find((f) => f.code === h.code)?.nav ?? 0;
        const val = Math.round(h.units * nav);
        return `${h.code},"${h.name.replace(/"/g, '""')}",${h.purchaseDate},${h.units},${h.investedAmount},${nav},${val}`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `artha-portfolio-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Portfolio CSV exported");
  };

  const handleSaveAlert = (item: WatchlistEntry) => {
    const val = Number(alertEdits[item.id] ?? item.targetValue ?? "");
    if (!Number.isFinite(val) || val <= 0) {
      setWatchlist(updateWatchlistAlert(item.id, undefined, undefined));
      toast.success("Alert cleared");
      return;
    }
    const current = livePriceLookup.get(item.id) ?? val;
    const condition = val <= current ? "below" : "above";
    setWatchlist(updateWatchlistAlert(item.id, val, condition));
    toast.success(`Alert saved: trigger ${condition} ₹${val}`);
  };

  const handleRequestReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewEmail.trim() || !reviewConsent) {
      toast.error("Please enter name, email, and accept the advisor introduction consent.");
      return;
    }
    setReviewSubmitting(true);
    try {
      const res = await fetch("/api/v1/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "portfolio_review",
          name: reviewName,
          email: reviewEmail,
          message: reviewNotes,
          consent: reviewConsent,
          website_url: websiteTrap,
          portfolioSummary: `Holdings: ${holdings.length}, Invested: INR ${Math.round(
            portfolioMetrics.totalInvested
          )}, Plans: ${sipPlans.length}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error || "Could not submit review request.");
        return;
      }
      toast.success(`Request received (Ref: ${json.id}). A SEBI-registered partner will reach out.`);
      setReviewName("");
      setReviewEmail("");
      setReviewNotes("");
      setReviewConsent(false);
    } catch {
      toast.error("Network error while submitting request.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 text-foreground font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Briefcase className="h-6 w-6 stroke-[1.8]" />
            </div>
            <span>Watchlist, Alerts &amp; Portfolio Tracker</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Saved locally on this device — zero forced sign-up. NAV valuations update automatically from AMFI EOD feeds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={holdings.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-zinc-900 text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <Link
            href="/dashboard?tab=funds"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold"
          >
            Explore Funds
          </Link>
        </div>
      </div>

      {/* Portfolio Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Total Invested</p>
          <p className="text-xl font-bold font-mono mt-1">
            ₹{Math.round(portfolioMetrics.totalInvested).toLocaleString("en-IN")}
          </p>
        </Card>
        <Card className="p-4 border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Current Valuation</p>
          <p className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-1">
            ₹{Math.round(portfolioMetrics.totalCurrent).toLocaleString("en-IN")}
          </p>
        </Card>
        <Card className="p-4 border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Unrealized Gain/Loss</p>
          <p
            className={`text-xl font-bold font-mono mt-1 ${
              portfolioMetrics.totalGain >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {portfolioMetrics.totalGain >= 0 ? "+" : ""}
            ₹{Math.round(portfolioMetrics.totalGain).toLocaleString("en-IN")} (
            {portfolioMetrics.absReturnPct.toFixed(1)}%)
          </p>
        </Card>
        <Card className="p-4 border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Portfolio XIRR</p>
          <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {portfolioMetrics.xirr !== null ? `${portfolioMetrics.xirr}% p.a.` : "—"}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Holdings & Add Holding */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
            <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
              <CardTitle className="text-sm font-semibold">Add Mutual Fund Holding</CardTitle>
              <CardDescription className="text-xs">
                Track units &amp; compute AMFI EOD valuation + annualized XIRR locally
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-4">
              <form onSubmit={handleAddHolding} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="holding-scheme" className="text-xs font-medium">
                    Mutual Fund Scheme
                  </label>
                  <select
                    id="holding-scheme"
                    value={selectedSchemeCode}
                    onChange={(e) => setSelectedSchemeCode(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-medium"
                  >
                    {funds.map((f) => (
                      <option key={f.code} value={f.code}>
                        {f.name} (NAV ₹{f.nav})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="holding-invested" className="text-xs font-medium">
                    Invested Amount (₹)
                  </label>
                  <input
                    id="holding-invested"
                    type="number"
                    min="100"
                    step="any"
                    value={investedInput}
                    onChange={(e) => setInvestedInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-mono"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="holding-units" className="text-xs font-medium">
                    Allotted Units
                  </label>
                  <input
                    id="holding-units"
                    type="number"
                    min="0.001"
                    step="any"
                    value={unitsInput}
                    onChange={(e) => setUnitsInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-mono"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="holding-date" className="text-xs font-medium">
                    Purchase / Start Date
                  </label>
                  <input
                    id="holding-date"
                    type="date"
                    value={purchaseDateInput}
                    onChange={(e) => setPurchaseDateInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs font-mono"
                    required
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add to Portfolio
                  </button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 overflow-hidden">
            <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
              <CardTitle className="text-sm font-semibold">Your Holdings ({holdings.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {holdings.length === 0 ? (
                <p className="p-6 text-xs text-muted-foreground text-center">
                  No holdings added yet. Add a scheme above to see AMFI EOD valuation &amp; XIRR.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                  {holdings.map((h) => {
                    const fundObj = funds.find((f) => f.code === h.code);
                    const liveNav = fundObj?.nav ?? 0;
                    const currVal = liveNav > 0 ? h.units * liveNav : h.investedAmount;
                    const gain = currVal - h.investedAmount;
                    const navStale = fundObj?.nav_source === "live" && isNavStale(fundObj?.nav_date);
                    return (
                      <div key={h.id} className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs sm:text-sm font-semibold truncate">{h.name}</p>
                            {navStale && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25 text-[9.5px] font-mono font-semibold">
                                Stale
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                            {h.units} units @ NAV ₹{liveNav}
                            {fundObj?.nav_date ? ` (${fundObj.nav_date})` : ""} • Since {h.purchaseDate}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right font-mono">
                            <p className="text-xs sm:text-sm font-bold">₹{Math.round(currVal).toLocaleString("en-IN")}</p>
                            <p className={`text-[11px] ${gain >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                              {gain >= 0 ? "+" : ""}₹{Math.round(gain).toLocaleString("en-IN")}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteHolding(h.id)}
                            aria-label={`Remove ${h.name}`}
                            className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Saved SIP Plans */}
          <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
            <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06] flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Calculator className="h-4 w-4 text-purple-500" />
                Saved SIP Plans ({sipPlans.length})
              </CardTitle>
              <Link href="/dashboard?tab=sip" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Open Planner →
              </Link>
            </CardHeader>
            <CardContent className="p-4">
              {sipPlans.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Save goals inside the SIP &amp; Step-Up Wealth Planner to revisit them here.
                </p>
              ) : (
                <div className="space-y-2">
                  {sipPlans.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-white/[0.06]">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{p.name}</p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          Corpus ₹{p.maturityValue.toLocaleString("en-IN")} • {p.years}Y @ {p.returnPct}%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSipPlans(deleteSipPlan(p.id))}
                        aria-label={`Delete plan ${p.name}`}
                        className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Watchlist + Alerts & Advisor Review Lead Capture */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
            <CardHeader className="pb-3 border-b border-zinc-100 dark:border-white/[0.06]">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-amber-500" />
                Watchlist &amp; Target Alerts ({watchlist.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Browser-only checks when you open Artha Wealth — no email/push delivery yet on the free plan.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {watchlist.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Tap the bookmark icon on any index or mutual fund to watch it here.
                </p>
              ) : (
                watchlist.map((item) => {
                  const currentVal = livePriceLookup.get(item.id);
                  const triggered =
                    typeof currentVal === "number" &&
                    typeof item.targetValue === "number" &&
                    ((item.targetCondition === "below" && currentVal <= item.targetValue) ||
                      (item.targetCondition === "above" && currentVal >= item.targetValue));

                  return (
                    <div key={item.id} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-white/[0.06] space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-semibold truncate">{item.name}</p>
                            {triggered && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                <Bell className="h-2.5 w-2.5" />
                                Target Hit
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                            Current: {typeof currentVal === "number" ? `₹${currentVal.toLocaleString("en-IN")}` : "Syncing..."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setWatchlist(removeWatchlistItem(item.id))}
                          aria-label={`Remove ${item.name} from watchlist`}
                          className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="any"
                          placeholder={item.targetValue ? String(item.targetValue) : "Alert target price"}
                          value={alertEdits[item.id] ?? (item.targetValue ? String(item.targetValue) : "")}
                          onChange={(e) => setAlertEdits({ ...alertEdits, [item.id]: e.target.value })}
                          aria-label={`Target price alert for ${item.name}`}
                          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-input bg-background text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveAlert(item)}
                          className="px-2.5 h-8 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[11px] font-semibold cursor-pointer shrink-0"
                        >
                          Set Alert
                        </button>
                      </div>
                    </div>
                  );
                })
              )}

              <div className="pt-3 border-t border-zinc-200/80 dark:border-white/[0.06] space-y-2">
                <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  Want background email or push alerts?
                </p>
                <WaitlistForm
                  sourceLabel="Portfolio Watchlist — Email/Push Alert Delivery Beta"
                  buttonText="Join Alert Beta"
                  compact
                />
              </div>
            </CardContent>
          </Card>

          {/* Advisor Partner Lead Capture with Consent */}
          <Card className="border-blue-200/90 dark:border-blue-500/20 bg-blue-50/40 dark:bg-blue-500/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Request Free Portfolio Review
              </CardTitle>
              <CardDescription className="text-xs">
                Optional introduction to an independent SEBI-registered Investment Adviser (RIA).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRequestReview} className="space-y-3">
                <input
                  type="text"
                  tabIndex={-1}
                  aria-hidden="true"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                  className="hidden"
                />
                <div className="space-y-1">
                  <label htmlFor="review-name" className="text-xs font-medium">
                    Full Name
                  </label>
                  <input
                    id="review-name"
                    type="text"
                    autoComplete="name"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Rahul Sharma"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="review-email" className="text-xs font-medium">
                    Email Address
                  </label>
                  <input
                    id="review-email"
                    type="email"
                    autoComplete="email"
                    value={reviewEmail}
                    onChange={(e) => setReviewEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-input bg-background text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="review-notes" className="text-xs font-medium">
                    Goal / Portfolio Context (Optional)
                  </label>
                  <textarea
                    id="review-notes"
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="e.g. Looking to reduce mid-cap overlap or plan 10Y retirement SIP"
                    className="w-full p-2.5 rounded-xl border border-input bg-background text-xs resize-none"
                  />
                </div>
                <div className="flex items-start gap-2 pt-1">
                  <input
                    id="review-consent"
                    type="checkbox"
                    checked={reviewConsent}
                    onChange={(e) => setReviewConsent(e.target.checked)}
                    required
                    className="mt-0.5 h-4 w-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <label htmlFor="review-consent" className="text-[11px] text-muted-foreground leading-snug cursor-pointer">
                    I consent to Artha Wealth sharing my contact details and summary metrics with a partnered SEBI-registered Investment Adviser for a one-time portfolio review. Artha Wealth does not provide financial advice directly.
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {reviewSubmitting ? "Submitting..." : "Request Advisor Match"}
                </button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
