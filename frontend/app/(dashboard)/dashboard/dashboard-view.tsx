"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import useSWR from "swr";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { SectorPerformanceChart } from "@/components/ui/sector-performance-chart";
import {
  TrendingUp,
  TrendingDown,
  Search,
  Activity,
  Calculator,
  ArrowRightLeft,
  ChevronDown,
  PieChart,
  Check,
  Copy,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  RefreshCw,
  Bookmark,
  GitCompareArrows,
  X,
} from "lucide-react";
import { MarketMoversCard } from "@/components/ui/market-movers-card";
import {
  BASE_CURRENCIES,
  BASELINE_DATA_AS_OF,
  CURRENCY_PAIR_CONFIG,
  DEFAULT_TOP_FUNDS,
  FX_SNAPSHOT_AS_OF,
  isNavStale,
  MarketRegion,
  MutualFundItem,
  REGIONAL_MARKET_CONFIGS,
} from "@/lib/market-config";
import { DataProvenanceBar } from "@/components/data-provenance-bar";
import {
  getCompareFundCodes,
  getWatchlist,
  STORAGE_CHANGE_EVENT,
  toggleCompareFundCode,
  toggleWatchlistItem,
} from "@/lib/artha-storage";
import { FundDetailDialog } from "@/components/fund-detail-dialog";
import { toast } from "sonner";

const SipCalculatorPanel = dynamic(
  () => import("@/components/sip-calculator-panel").then((m) => m.SipCalculatorPanel),
  { ssr: false }
);

export function DashboardView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams ? searchParams.get("tab") : null;

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (tabParam && ["market", "funds", "currency", "sip"].includes(tabParam)) {
      return tabParam;
    }
    return "market";
  });

  useEffect(() => {
    if (tabParam && ["market", "funds", "currency", "sip"].includes(tabParam)) {
      setActiveTab(tabParam);
    } else if (!tabParam) {
      setActiveTab("market");
    }
  }, [tabParam]);

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e.detail && ["market", "funds", "currency", "sip"].includes(e.detail)) {
        setActiveTab(e.detail);
      }
    };
    window.addEventListener("artha:switch-tab", handleSwitchTab);
    return () => window.removeEventListener("artha:switch-tab", handleSwitchTab);
  }, []);

  const [fundFilterCategory, setFundFilterCategory] = useState<string>("all");
  const [fundSortOrder, setFundSortOrder] = useState<"desc" | "asc">("desc");
  const [selectedMarketRegion, setSelectedMarketRegion] = useState<MarketRegion>("india");

  // Detect user's preferred or timezone location to set regional market ticker & default currency
  useEffect(() => {
    try {
      const savedBase = localStorage.getItem("artha_base_currency");
      const savedTarget = localStorage.getItem("artha_target_currency");
      if (savedBase) setBaseCurrency(savedBase);
      if (savedTarget) setTargetCurrency(savedTarget);

      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz.includes("America/")) {
        setSelectedMarketRegion("us");
        if (!savedBase) setBaseCurrency("USD");
      } else if (tz.includes("Europe/") || tz.includes("Atlantic/")) {
        setSelectedMarketRegion("europe");
        if (!savedBase) setBaseCurrency(tz.includes("London") ? "GBP" : "EUR");
      } else if (tz.includes("Shanghai") || tz.includes("Hong_Kong") || tz.includes("Beijing")) {
        setSelectedMarketRegion("china");
        if (!savedBase) setBaseCurrency("USD");
      } else if (tz.includes("Tokyo") || tz.includes("Japan")) {
        setSelectedMarketRegion("japan");
        if (!savedBase) setBaseCurrency("JPY");
      } else if (tz.includes("Riyadh") || tz.includes("Dubai") || tz.includes("Muscat") || tz.includes("Qatar")) {
        setSelectedMarketRegion("arab");
        if (!savedBase) setBaseCurrency("AED");
      } else if (tz.includes("Australia/")) {
        if (!savedBase) setBaseCurrency("AUD");
      } else if (tz.includes("Singapore")) {
        if (!savedBase) setBaseCurrency("SGD");
      } else if (tz.includes("Canada/")) {
        if (!savedBase) setBaseCurrency("CAD");
      }
    } catch (e) {
      // Default to user settings
    }
  }, []);

  // Explicit baseline fallback metadata (never stamps current time on fallback data)
  const fallbackSummary = {
    ...REGIONAL_MARKET_CONFIGS[selectedMarketRegion],
    source: "fallback" as const,
    is_fallback: true,
    provider: "Baseline Snapshot (Syncing live quotes...)",
    delay_note: "Fallback Data — Syncing Live Feed",
    as_of: BASELINE_DATA_AS_OF,
    updated_at: BASELINE_DATA_AS_OF,
  };

  const fallbackCurrency = {
    rates: CURRENCY_PAIR_CONFIG,
    source: "fallback" as const,
    is_fallback: true,
    provider: "Baseline Snapshot (Syncing FX rates...)",
    delay_note: "Fallback FX — Syncing Live Feed",
    as_of: BASELINE_DATA_AS_OF,
    updated_at: BASELINE_DATA_AS_OF,
  };

  const fallbackFundsEnvelope = {
    funds: DEFAULT_TOP_FUNDS,
    source: "fallback" as const,
    is_fallback: true,
    provider: "Verified AMFI Baseline Master",
    delay_note: "Baseline Master (Syncing AMFI NAVs...)",
    as_of: BASELINE_DATA_AS_OF,
    updated_at: BASELINE_DATA_AS_OF,
  };

  const fetcher = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };

  const swrFastOptions = {
    revalidateOnFocus: false,
    revalidateOnMount: true,
    revalidateIfStale: true,
    dedupingInterval: 15000,
  };

  // Always query same-origin Next.js API routes so external env vars cannot serve stale Python snapshots
  const summaryUrl = `/api/v1/market/summary?region=${selectedMarketRegion}`;
  const currencyUrl = "/api/v1/market/currency";
  const fundsUrl = "/api/v1/market/top-funds";

  const { data: marketSummary, error: marketSummaryError, mutate: mutateSummary } = useSWR(
    summaryUrl,
    fetcher,
    { refreshInterval: 120000, fallbackData: fallbackSummary, ...swrFastOptions }
  );

  const { data: currencyRates, mutate: mutateCurrency } = useSWR(
    currencyUrl,
    fetcher,
    { refreshInterval: 300000, fallbackData: fallbackCurrency, ...swrFastOptions }
  );

  const { data: topFundsPayload, isLoading: fundsLoading, mutate: mutateFunds } = useSWR(
    fundsUrl,
    fetcher,
    { refreshInterval: 600000, fallbackData: fallbackFundsEnvelope, ...swrFastOptions }
  );

  const [isManualSyncing, setIsManualSyncing] = useState(false);

  const handleRefreshAll = useCallback(async (showToast = true) => {
    setIsManualSyncing(true);
    try {
      const jobs: Promise<unknown>[] = [
        fetcher(`${summaryUrl}&fresh=1`).then((d) => mutateSummary(d, { revalidate: false })),
        fetcher(`${currencyUrl}?fresh=1`).then((d) => mutateCurrency(d, { revalidate: false })),
        fetcher(`${fundsUrl}?fresh=1`).then((d) => mutateFunds(d, { revalidate: false })),
      ];
      const results = await Promise.allSettled(jobs);
      if (showToast) {
        const anyFailed = results.some((r) => r.status === "rejected");
        if (anyFailed) toast.info("Some feeds could not be refreshed right now.");
        else toast.success("Market, FX, and AMFI NAV feeds refreshed");
      }
    } finally {
      setIsManualSyncing(false);
    }
  }, [summaryUrl, currencyUrl, fundsUrl, mutateSummary, mutateCurrency, mutateFunds]);

  useEffect(() => {
    const onRefresh = () => {
      void handleRefreshAll(false);
    };
    window.addEventListener("artha:refresh", onRefresh);
    return () => window.removeEventListener("artha:refresh", onRefresh);
  }, [handleRefreshAll]);

  const topFunds: MutualFundItem[] = Array.isArray(topFundsPayload)
    ? topFundsPayload
    : topFundsPayload?.funds || DEFAULT_TOP_FUNDS;
  const topFundsMeta = !Array.isArray(topFundsPayload) ? topFundsPayload : null;
  const marketError = !!marketSummaryError && !marketSummary;
  const [selectedFund, setSelectedFund] = useState<MutualFundItem | null>(null);
  const [watchlistIds, setWatchlistIds] = useState<Set<string>>(new Set());
  const [compareCodes, setCompareCodes] = useState<string[]>([]);

  useEffect(() => {
    const syncStorage = () => {
      setWatchlistIds(new Set(getWatchlist().map((w) => w.id)));
      setCompareCodes(getCompareFundCodes());
    };
    syncStorage();
    window.addEventListener(STORAGE_CHANGE_EVENT, syncStorage);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, syncStorage);
  }, []);

  const handleToggleWatchlist = (
    id: string,
    kind: "fund" | "symbol",
    code: string,
    name: string,
    category?: string
  ) => {
    const res = toggleWatchlistItem({ id, kind, code, name, category });
    setWatchlistIds(new Set(res.items.map((w) => w.id)));
    toast.success(res.added ? `Saved ${name} to Watchlist` : `Removed ${name} from Watchlist`);
  };

  const handleToggleCompareFund = (fund: MutualFundItem) => {
    const res = toggleCompareFundCode(fund.code);
    if (res.limitReached) {
      toast.error("You can compare up to 3 mutual funds side-by-side.");
      return;
    }
    setCompareCodes(res.codes);
    toast.success(res.added ? `Added ${fund.name} to Compare` : `Removed ${fund.name} from Compare`);
  };

  const marketSource = (marketSummary?.source || "fallback") as "live" | "partial" | "fallback";
  const fxSource = (currencyRates?.source || "fallback") as "live" | "reference" | "fallback";
  const liveFundsCount = Array.isArray(topFunds)
    ? topFunds.filter((f: MutualFundItem) => f.nav_source === "live").length
    : 0;
  const totalFundsCount = Array.isArray(topFunds) ? topFunds.length : 0;
  const fundsFeedSource: "live" | "partial" | "fallback" =
    liveFundsCount === 0
      ? "fallback"
      : liveFundsCount >= totalFundsCount
      ? "live"
      : "partial";
  const liveNavDate = Array.isArray(topFunds)
    ? (topFunds.find((f: MutualFundItem) => f.nav_source === "live" && f.nav_date)?.nav_date ??
      topFunds.find((f: MutualFundItem) => f.nav_date)?.nav_date ??
      null)
    : null;

  const formatTimestamp = (iso?: string | null) => {
    if (!iso) return null;
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return null;
    return `${dt.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })} IST`;
  };

  const formatDateOnly = (iso?: string | null) => {
    if (!iso) return null;
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return null;
    return dt.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const checkMarketStatus = () => {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const istTime = new Date(utc + istOffset);
    const day = istTime.getDay();
    if (day === 0 || day === 6) return false;
    const mmdd = `${String(istTime.getMonth() + 1).padStart(2, "0")}-${String(istTime.getDate()).padStart(2, "0")}`;
    // Fixed national exchange holidays (NSE/BSE)
    if (["01-26", "05-01", "08-15", "10-02", "12-25"].includes(mmdd)) return false;
    const timeInMinutes = istTime.getHours() * 60 + istTime.getMinutes();
    return timeInMinutes >= 555 && timeInMinutes <= 930;
  };
  const isMarketOpen = checkMarketStatus();

  const marketAsOfLabel =
    marketSource !== "fallback" ? formatTimestamp(marketSummary?.as_of) : null;
  const marketClosedDate =
    marketSource !== "fallback" ? formatDateOnly(marketSummary?.as_of) : null;
  const fxAsOfLabel = formatTimestamp(currencyRates?.as_of || currencyRates?.updated_at);

  const activeFeedMeta =
    activeTab === "funds"
      ? {
          source: fundsFeedSource,
          provider: "AMFI / mfapi.in (EOD)",
          delayNote: "AMFI EOD",
          asOf: liveNavDate ? `NAV ${liveNavDate}` : undefined,
          isMarketOpen,
          closedDate: marketClosedDate,
        }
      : activeTab === "currency"
      ? {
          source: fxSource,
          provider: currencyRates?.provider || "Open Exchange Rates",
          delayNote:
            fxSource === "live"
              ? "Indicative Spot FX (Delayed)"
              : "Daily Reference FX Rate",
          asOf: fxAsOfLabel ? `As of ${fxAsOfLabel}` : undefined,
          isMarketOpen,
          closedDate: marketClosedDate,
        }
      : activeTab === "sip"
      ? {
          source: "reference" as const,
          provider: "Client-side compounding engine",
          delayNote: "Local Goal Planner (Pre-tax)",
          asOf: undefined,
          isMarketOpen,
          closedDate: marketClosedDate,
        }
      : {
          source: marketSource,
          provider: marketSummary?.provider || "Market Quotes",
          delayNote: isMarketOpen ? "Delayed Quotes (~15m)" : "Market Closed",
          asOf: marketAsOfLabel ? `As of ${marketAsOfLabel}` : undefined,
          isMarketOpen,
          closedDate: marketClosedDate,
        };

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("artha:feed-meta", { detail: activeFeedMeta }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeFeedMeta.source,
    activeFeedMeta.provider,
    activeFeedMeta.delayNote,
    activeFeedMeta.asOf,
    activeFeedMeta.isMarketOpen,
    activeFeedMeta.closedDate,
  ]);

  // Dismiss splash immediately after mount since fallbackData renders instant UI without blocking
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("artha:dashboard-ready"));
  }, []);

  const [currencyAmount, setCurrencyAmount] = useState<string>("1");
  const [baseCurrency, setBaseCurrency] = useState<string>("USD");
  const [targetCurrency, setTargetCurrency] = useState<string>("INR");
  const [currencySearch, setCurrencySearch] = useState<string>("");
  const [copiedRate, setCopiedRate] = useState<boolean>(false);

  const tickerBadgeLabel = isMarketOpen ? "Market Live" : "Market Closed";

  return (
    <div className="space-y-6">
      {/* Market indices ticker at the top */}
      {(() => {
        const liveIndices = (marketSummary && marketSummary.indices && marketSummary.indices.length > 0)
          ? marketSummary.indices
          : [
              { short: "NIFTY 50", price: 23767.45, change: -102.15, change_pct: -0.43 },
              { short: "SENSEX", price: 76059.77, change: -312.40, change_pct: -0.41 },
              { short: "BANK NIFTY", price: 51240.10, change: 185.30, change_pct: 0.36 },
            ];

        return (
          <div className="relative z-20 flex items-center w-full max-w-full my-2 overflow-hidden bg-white/95 dark:bg-[#09090b]/95 border-y border-zinc-200 dark:border-[#27272a] shadow-xs dark:shadow-lg backdrop-blur-xl">
            <div
              className={`flex shrink-0 items-center gap-1.5 z-20 bg-white dark:bg-[#09090b] px-4 py-2.5 text-[11px] sm:text-xs font-bold tracking-wider uppercase border-r border-zinc-200 dark:border-[#27272a] shadow-xs dark:shadow-md ${
                marketSummary?.is_fallback
                  ? "text-amber-600 dark:text-amber-400"
                  : isMarketOpen
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
              title={
                marketSummary?.is_fallback
                  ? "Fallback snapshot — live quotes unavailable"
                  : isMarketOpen
                  ? "Market Live (delayed quotes)"
                  : marketClosedDate
                  ? `Data based on close: ${marketClosedDate}`
                  : "Data based on last market close"
              }
            >
              <Activity className={`h-3.5 w-3.5 ${!marketSummary?.is_fallback && isMarketOpen ? "animate-pulse" : ""}`} />
              <span>{marketSummary?.is_fallback ? "Fallback Data" : tickerBadgeLabel}</span>
            </div>
            </div>

            <div className="overflow-hidden flex-1 relative flex items-center">
              <div 
                className="animate-marquee flex items-center gap-8 py-2.5 select-none hover:[animation-play-state:paused] cursor-pointer"
                style={{ animation: "marquee-slide 30s linear infinite" }}
              >
                {Array(2).fill(liveIndices).flat().map((idx: any, index: number) => {
                  const change = idx.change ?? 0;
                  const positive = change >= 0;
                  const Icon = positive ? TrendingUp : TrendingDown;
                  return (
                    <div key={`${idx.short}-${index}`} className="flex shrink-0 items-center gap-2 text-xs">
                      <span className="font-bold text-zinc-600 dark:text-zinc-300">{idx.short}</span>
                      <span className="font-extrabold text-zinc-900 dark:text-white tabular-nums">{Number(idx.price).toLocaleString("en-IN")}</span>
                      <span className={`flex items-center gap-0.5 font-semibold tabular-nums ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                        <Icon className="h-3.5 w-3.5" />
                        {positive ? "+" : ""}
                        {Number(change).toFixed(2)}
                        {typeof idx?.change_pct === "number" && ` (${positive ? "+" : ""}${Number(idx.change_pct).toFixed(2)}%)`}
                      </span>
                      <span className="text-zinc-300 dark:text-white/20 ml-2">•</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleRefreshAll(true)}
              disabled={isManualSyncing}
              className="lg:hidden flex shrink-0 items-center gap-1 px-3 py-2.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border-l border-zinc-200 dark:border-[#27272a] bg-white dark:bg-[#09090b] cursor-pointer active:scale-95 transition-all touch-manipulation"
              aria-label="Refresh market data"
              title="Refresh market data"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isManualSyncing ? "animate-spin text-blue-600 dark:text-blue-400" : ""}`} />
            </button>
          </div>
        );
      })()}

      <div className="px-4 sm:px-6 lg:px-8 space-y-6 pt-2 pb-4 sm:pb-6">
        <div className="hidden lg:flex sticky top-0 z-30 w-full border-b border-zinc-200/90 dark:border-white/[0.08] bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-xl py-3 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 mb-6 overflow-x-auto scrollbar-none">
          <div className="flex items-center justify-between gap-4 w-full min-w-max">
            <nav className="inline-flex items-center p-1 bg-zinc-100 dark:bg-zinc-900/90 backdrop-blur-2xl rounded-xl border border-zinc-200/90 dark:border-white/[0.08] shadow-sm gap-1 overflow-x-auto">
              {[
                { id: "market", name: "Markets", icon: TrendingUp },
                { id: "funds", name: "Funds", icon: PieChart },
                { id: "currency", name: "Currency", icon: ArrowRightLeft },
                { id: "sip", name: "SIP Calculator", icon: Calculator },
              ].map((tab) => {
                const active = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      router.push(`/dashboard?tab=${tab.id}`, { scroll: false });
                    }}
                    className={`flex items-center justify-center gap-2 py-2 px-4 rounded-lg transition-all duration-150 select-none whitespace-nowrap cursor-pointer active:scale-95 ${
                      active
                        ? "bg-white dark:bg-white/[0.08] text-zinc-900 dark:text-white font-semibold border border-zinc-200 dark:border-white/[0.1] shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/[0.03] border border-transparent font-medium"
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-zinc-900 dark:text-white stroke-[2.2]" : "text-zinc-500 dark:text-zinc-400 stroke-[1.8]"}`} />
                    <span className="text-xs font-semibold whitespace-nowrap">{tab.name}</span>
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <button
                type="button"
                onClick={() => handleRefreshAll(true)}
                disabled={isManualSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer active:scale-95"
                title="Refresh market data"
              >
                <RefreshCw className={`h-3 w-3 ${isManualSyncing ? "animate-spin text-blue-600 dark:text-blue-400" : ""}`} />
                <span className="font-sans text-[11px] font-medium">Refresh</span>
              </button>
            </div>
          </div>
        </div>
        {/* Market Closed date note (shown only when market is closed) */}
        {activeTab === "market" && !isMarketOpen && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg border border-zinc-200/70 dark:border-white/[0.06] text-[11px] text-zinc-500 dark:text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="h-1.5 w-1.5 rounded-full shrink-0 bg-zinc-400 dark:bg-zinc-500" />
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                Market Closed
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">·</span>
              <span>
                {marketClosedDate
                  ? `Data based on close: ${marketClosedDate}`
                  : "Data based on last market close"}
              </span>
            </div>
          </div>
        )}
        {/* -------------------- TAB: SIP & INVESTMENT GROWTH CALCULATOR -------------------- */}
        {activeTab === "sip" && <SipCalculatorPanel />}

        {/* -------------------- TAB 2: SHAREMARKET VIEW -------------------- */}
        {activeTab === "market" && (
          <div className="space-y-6 animate-fade-in-up">
            <DataProvenanceBar
              source={marketSummary?.source}
              isFallback={marketSummary?.is_fallback}
              provider={marketSummary?.provider}
              delayNote={marketSummary?.delay_note}
              asOf={marketSummary?.as_of}
            />
            {/* Regional Selector Sub-Options Bar - Apple/Google Segmented Pill Design */}
            <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible pb-1 pt-1.5 scrollbar-none select-none -mx-4 px-4 sm:mx-0 sm:px-0">
              {[
                { id: "india", label: "India", flag: "🇮🇳", sub: "Nifty & Sensex" },
                { id: "us", label: "US Market", flag: "🇺🇸", sub: "S&P 500 & Nasdaq" },
                { id: "europe", label: "Europe", flag: "🇪🇺", sub: "FTSE & DAX 40" },
                { id: "china", label: "China / HK", flag: "🇨🇳", sub: "Hang Seng & Tech" },
                { id: "japan", label: "Japan", flag: "🇯🇵", sub: "Nikkei 225 & Auto" },
                { id: "arab", label: "Middle East", flag: "🇸🇦", sub: "Tadawul & Energy" },
              ].map((region) => {
                const isActive = selectedMarketRegion === region.id;
                return (
                  <button
                    key={region.id}
                    type="button"
                    onClick={() => setSelectedMarketRegion(region.id as any)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-95 ${
                      isActive
                        ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold border border-zinc-900 dark:border-white shadow-xs"
                        : "bg-white/90 dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-white/[0.06] hover:border-zinc-300 dark:hover:border-white/20 shadow-2xs"
                    }`}
                  >
                    <span className="text-sm">{region.flag}</span>
                    <span>{region.label}</span>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md transition-colors ${
                      isActive ? "bg-white/20 text-white dark:bg-zinc-950/15 dark:text-zinc-950 font-bold" : "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400"
                    }`}>
                      {region.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Currency & Region Helper Wrapper */}
            {(() => {
              const currSymbol = marketSummary?.currency || (selectedMarketRegion === "us" ? "$" : selectedMarketRegion === "europe" ? "€" : selectedMarketRegion === "china" ? "HK$" : selectedMarketRegion === "japan" ? "¥" : selectedMarketRegion === "arab" ? "SAR" : "₹");
              return (
                <>
                  {/* Sector Performance Bar Chart & Top 5 Movers Donut Chart */}
                  {marketSummary && marketSummary.sectors && (
                    <div className="grid gap-4 md:grid-cols-2 pt-2 animate-fade-in-up stagger-1">
                      <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl overflow-hidden">
                        <CardHeader className="p-4 sm:p-5 pb-2 border-b border-zinc-100 dark:border-white/[0.06]">
                          <CardTitle className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-widest flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400 stroke-[1.8]" />
                              <span>Sector Performance (% Change)</span>
                            </div>
                            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium">
                              {isMarketOpen
                                ? "Delayed (~15m)"
                                : marketClosedDate
                                ? `Close: ${marketClosedDate}`
                                : "Market Closed"}
                            </span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="min-h-[270px] p-3 sm:p-4 flex flex-col justify-center">
                          <SectorPerformanceChart
                            data={marketSummary.sectors}
                            statusLabel={
                              isMarketOpen
                                ? "Exchange-Delayed"
                                : marketClosedDate
                                ? `Closed · ${marketClosedDate}`
                                : "Market Closed"
                            }
                            className="w-full"
                          />
                        </CardContent>
                      </Card>

                      <Card className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl rounded-2xl shadow-xs dark:shadow-xl overflow-hidden">
                        <CardHeader className="p-4 sm:p-5 pb-2 border-b border-zinc-100 dark:border-white/[0.06]">
                          <CardTitle className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-widest flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400 stroke-[2]" />
                              <span>Top 5 Market Movers</span>
                            </div>
                            <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 font-medium flex items-center gap-1.5">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isMarketOpen
                                    ? "bg-emerald-500 dark:bg-emerald-400"
                                    : "bg-zinc-400 dark:bg-zinc-500"
                                }`}
                              />
                              <span>
                                {isMarketOpen
                                  ? "Market Live"
                                  : marketClosedDate
                                  ? `Close: ${marketClosedDate}`
                                  : "Market Closed"}
                              </span>
                            </span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="min-h-[270px] p-3 sm:p-4 flex flex-col justify-center">
                          {(() => {
                            const sourceStocks = marketSummary?.stocks || [];
                            const dynamicMovers = [...sourceStocks]
                              .sort((a, b) => Math.abs(Number(b.change_pct ?? b.change ?? 0)) - Math.abs(Number(a.change_pct ?? a.change ?? 0)))
                              .slice(0, 5);

                            const chartData = dynamicMovers.map((s: any) => ({
                              name: s.short || s.name || "Stock",
                              value: Number(s.price || 0),
                              change_pct: s.change_pct !== undefined ? Number(s.change_pct) : undefined,
                              change: s.change !== undefined ? Number(s.change) : undefined,
                              symbol: s.symbol,
                            }));

                            return (
                              <MarketMoversCard
                                data={chartData}
                                currencySymbol={currSymbol}
                                className="w-full"
                              />
                            );
                          })()}
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* Indices Cards */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                        <div className="h-px w-4 bg-zinc-300 dark:bg-zinc-600" /> Major Indices
                      </h3>
                      <span className="text-[11px] font-mono text-zinc-500">
                        {isMarketOpen
                          ? "Delayed Quotes"
                          : marketClosedDate
                          ? `Closed · ${marketClosedDate}`
                          : "Last Close"}{" "}
                        ({currSymbol})
                      </span>
                    </div>

                    {marketSummary ? (
                      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                        {marketSummary.indices.map((idx: any) => {
                          const change = idx.change ?? 0;
                          const positive = change >= 0;
                          const price = Number(idx.price || 0);
                          const hasRealRange =
                            typeof idx.day_low === "number" &&
                            typeof idx.day_high === "number" &&
                            idx.day_high > idx.day_low;
                          const posPct = hasRealRange
                            ? Math.min(98, Math.max(2, ((price - idx.day_low) / (idx.day_high - idx.day_low)) * 100))
                            : 50;
                          const watchId = `symbol:${idx.symbol || idx.short}`;
                          const isWatched = watchlistIds.has(watchId);

                          return (
                            <Card 
                              key={idx.short} 
                              className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl rounded-2xl hover:border-zinc-300 dark:hover:border-white/20 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 transition-all duration-200 overflow-hidden group shadow-xs active:scale-[0.99]"
                            >
                              <CardContent className="p-3.5 sm:p-4 flex flex-col justify-between h-full space-y-3">
                                {/* Header row */}
                                <div className="flex flex-col gap-1.5 sm:flex-row sm:justify-between sm:items-start">
                                  <div className="min-w-0">
                                    <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white tracking-tight truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                      {idx.short || idx.name}
                                    </p>
                                    <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider whitespace-nowrap">
                                      {selectedMarketRegion.toUpperCase()} · Index
                                    </p>
                                  </div>
                                  <div className="flex items-center justify-between sm:justify-end gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleWatchlist(
                                          watchId,
                                          "symbol",
                                          idx.symbol || idx.short,
                                          idx.name || idx.short,
                                          `${selectedMarketRegion.toUpperCase()} Index`
                                        )
                                      }
                                      aria-label={isWatched ? `Remove ${idx.short} from watchlist` : `Save ${idx.short} to watchlist`}
                                      className={`p-1 rounded-md border transition-colors cursor-pointer ${
                                        isWatched
                                          ? "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400"
                                          : "border-transparent text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                                      }`}
                                    >
                                      <Bookmark className="h-3 w-3" />
                                    </button>
                                    <div className={`flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border whitespace-nowrap ${
                                      positive ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                                    }`}>
                                      {positive ? <TrendingUp className="h-3 w-3 stroke-[2]" /> : <TrendingDown className="h-3 w-3 stroke-[2]" />}
                                      {positive ? "+" : ""}{typeof idx?.change_pct === "number" ? Number(idx.change_pct).toFixed(2) : "0.00"}%
                                    </div>
                                  </div>
                                </div>

                                {/* Price & points */}
                                <div>
                                  <h4 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white font-mono tracking-tight">
                                    {currSymbol}{price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </h4>
                                  <p className={`text-[11px] font-mono font-medium mt-0.5 ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                                    {positive ? "+" : ""}{Number(change).toFixed(2)} pts
                                  </p>
                                </div>

                                {/* Day High/Low visual range slider bar (only shown when real exchange values exist) */}
                                <div className="pt-2 border-t border-zinc-100 dark:border-white/[0.06] space-y-1">
                                  {hasRealRange ? (
                                    <>
                                      <div className="flex justify-between text-[9px] font-mono text-zinc-500 dark:text-zinc-400">
                                        <span>Low {currSymbol}{Number(idx.day_low).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                                        <span>High {currSymbol}{Number(idx.day_high).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                                      </div>
                                      <div className="relative h-1.5 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full rounded-full transition-all duration-300 ${positive ? "bg-emerald-500" : "bg-rose-500"}`}
                                          style={{ width: `${posPct}%` }}
                                        />
                                      </div>
                                    </>
                                  ) : (
                                    <div className="flex justify-between items-center text-[9.5px] font-mono text-zinc-500 dark:text-zinc-400">
                                      <span>
                                        {isMarketOpen
                                          ? "Delayed quote"
                                          : marketClosedDate
                                          ? `Close · ${marketClosedDate}`
                                          : "Last close"}
                                      </span>
                                      <span>{idx.symbol}</span>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    ) : marketError ? (
                      <div className="p-6 border border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300 rounded-2xl text-xs font-mono flex items-center gap-3">
                        <Activity className="h-4 w-4 stroke-[1.8]" /> Unable to refresh market indices right now. Retrying...
                      </div>
                    ) : (
                      <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 animate-pulse">
                        {[1, 2, 3, 4].map((n) => (
                          <div key={n} className="h-36 bg-zinc-100 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/[0.08] rounded-2xl" />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Sector Categories */}
                  <div className="space-y-3 pt-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                        <div className="h-px w-4 bg-zinc-300 dark:bg-zinc-600" /> Sector Performance
                      </h3>
                      <span className="text-[11px] font-mono text-zinc-500">Market Breakdown</span>
                    </div>
                    
                    <div className="grid gap-3.5 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                      {(marketSummary?.sectors || []).map((sector: any) => {
                        const positive = (sector.change_pct || 0) >= 0;
                        const price = Number(sector.price || 0);

                        return (
                          <Card key={sector.name} className="border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl rounded-2xl hover:border-zinc-300 dark:hover:border-white/20 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 transition-all duration-200 group cursor-pointer shadow-xs active:scale-[0.99]">
                            <CardContent className="p-3.5 flex flex-col justify-between h-full space-y-2.5">
                              <div className="flex justify-between items-start gap-1">
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 group-hover:text-blue-600 dark:group-hover:text-white transition-colors truncate">{sector.name}</p>
                                  <p className="text-[9px] font-mono text-zinc-500">Sector Benchmark</p>
                                </div>
                                <div className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 border ${
                                  positive ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                                }`}>
                                  {positive ? <TrendingUp className="h-3 w-3 stroke-[2]" /> : <TrendingDown className="h-3 w-3 stroke-[2]" />}
                                  {positive ? "+" : ""}{sector.change_pct}%
                                </div>
                              </div>

                              <div>
                                <p className="text-base font-bold text-zinc-900 dark:text-white font-mono tracking-tight">{currSymbol}{price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                              </div>

                              <div className="pt-2 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between text-[9.5px]">
                                <span className="text-zinc-500 font-medium">Status</span>
                                <span className={`font-semibold font-mono ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                                  {positive ? "Outperforming" : "Underperforming"}
                                </span>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>

                  {/* Stocks Listing - Active Movers */}
                  <div className="space-y-4 pt-4">
                    <h3 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                      <div className="h-px w-4 bg-zinc-300 dark:bg-zinc-600" /> Active Movers ({currSymbol})
                    </h3>
                    
                    <div className="border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl rounded-2xl overflow-hidden shadow-xs dark:shadow-xl">
                      {marketSummary && marketSummary.stocks ? (
                        <div className="divide-y divide-zinc-100 dark:divide-white/[0.04]">
                          <div className="grid grid-cols-12 gap-3 p-3.5 sm:p-4 text-[10px] font-mono font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest bg-zinc-50 dark:bg-white/[0.02]">
                            <div className="col-span-5 sm:col-span-4">Company</div>
                            <div className="col-span-2 hidden sm:block">Ticker</div>
                            <div className="col-span-4 sm:col-span-2 text-right">Last Price</div>
                            <div className="col-span-2 hidden sm:block text-right">Change</div>
                            <div className="col-span-3 sm:col-span-2 text-right">Trend</div>
                          </div>
                          {marketSummary.stocks.map((stock: any) => {
                            const change = stock.change ?? 0;
                            const positive = change >= 0;
                            return (
                              <div key={stock.symbol} className="grid grid-cols-12 gap-3 p-3.5 sm:p-4 items-center hover:bg-zinc-50 dark:hover:bg-white/[0.02] transition-colors border-b border-zinc-100 dark:border-white/[0.04] last:border-0">
                                {/* Company Name */}
                                <div className="col-span-5 sm:col-span-4 min-w-0">
                                  <p className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white tracking-tight truncate">{stock.short}</p>
                                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate pr-2">{stock.name}</p>
                                </div>
                                
                                {/* Ticker badge (sm+) */}
                                <div className="col-span-2 hidden sm:flex items-center">
                                  <span className="text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300 px-2 py-0.5 rounded-md font-medium">
                                    {stock.symbol}
                                  </span>
                                </div>
                                
                                {/* Last Price */}
                                <div className="col-span-4 sm:col-span-2 text-right">
                                  <p className="text-xs sm:text-sm font-bold font-mono text-zinc-900 dark:text-white">
                                    {currSymbol}{Number(stock.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </p>
                                </div>
                                
                                {/* Absolute Change (sm+) */}
                                <div className="col-span-2 hidden sm:block text-right">
                                  <p className={`text-xs sm:text-sm font-mono font-medium ${positive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                                    {positive ? "+" : ""}{change.toFixed(2)}
                                  </p>
                                </div>
                                
                                {/* Change Percent Pill */}
                                <div className="col-span-3 sm:col-span-2 flex justify-end">
                                  <span className={`text-[11px] sm:text-xs font-mono font-bold px-2 py-1 rounded-md flex items-center justify-center gap-0.5 min-w-[70px] sm:min-w-[76px] border ${
                                    positive 
                                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" 
                                      : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                                  }`}>
                                    {positive ? <ArrowUpRight className="h-3 w-3 stroke-[2.2] shrink-0" /> : <ArrowDownRight className="h-3 w-3 stroke-[2.2] shrink-0" />}
                                    {positive ? "+" : ""}{typeof stock?.change_pct === "number" ? Number(stock.change_pct).toFixed(2) : "0.00"}%
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="divide-y divide-zinc-100 dark:divide-white/[0.04]">
                          <div className="grid grid-cols-12 gap-3 p-3.5 sm:p-4 text-[10px] font-mono font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest bg-zinc-50 dark:bg-white/[0.02]">
                            <div className="col-span-5 sm:col-span-4">Company</div>
                            <div className="col-span-2 hidden sm:block">Ticker</div>
                            <div className="col-span-4 sm:col-span-2 text-right">Last Price</div>
                            <div className="col-span-2 hidden sm:block text-right">Change</div>
                            <div className="col-span-3 sm:col-span-2 text-right">Trend</div>
                          </div>
                          {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="grid grid-cols-12 gap-3 p-3.5 sm:p-4 items-center border-b border-zinc-100 dark:border-white/[0.04] last:border-0 animate-pulse">
                              <div className="col-span-5 sm:col-span-4 flex items-center gap-3">
                                <Skeleton className="h-8 w-8 rounded-md bg-zinc-200/70 dark:bg-white/5" />
                                <div className="flex flex-col gap-1.5">
                                  <Skeleton className="h-4 w-24 bg-zinc-200/70 dark:bg-white/5" />
                                  <Skeleton className="h-3 w-16 bg-zinc-200/70 dark:bg-white/5" />
                                </div>
                              </div>
                              <div className="col-span-2 hidden sm:block">
                                <Skeleton className="h-5 w-16 bg-zinc-200/70 dark:bg-white/5" />
                              </div>
                              <div className="col-span-4 sm:col-span-2 text-right">
                                <Skeleton className="h-4.5 w-16 bg-zinc-200/70 dark:bg-white/5 ml-auto" />
                              </div>
                              <div className="col-span-2 hidden sm:block text-right">
                                <Skeleton className="h-4 w-12 bg-zinc-200/70 dark:bg-white/5 ml-auto" />
                              </div>
                              <div className="col-span-3 sm:col-span-2 flex justify-end">
                                <Skeleton className="h-6 w-16 bg-zinc-200/70 dark:bg-white/5" />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* -------------------- TAB 3: MUTUAL FUND AGGREGATOR VIEW -------------------- */}
        {activeTab === "funds" && (
          <div className="space-y-6 animate-fade-in-up">
            {/* Interactive Dynamic Sub-filters */}
            {(() => {
              const filterOptions = [
                { id: "all", label: "All Funds" },
                { id: "flexi", label: "Flexi & Multi Cap" },
                { id: "large", label: "Large Cap" },
                { id: "mid", label: "Mid Cap" },
                { id: "small", label: "Small Cap" },
                { id: "index", label: "Index Funds" },
                { id: "elss", label: "ELSS (Tax Saver)" },
                { id: "debt", label: "Debt & Other" },
              ];

              const matchesFundCategory = (fund: any, catId: string) => {
                if (catId === "all") return true;
                const cat = (fund.category || "").toLowerCase();
                if (catId === "large") return cat.includes("large");
                if (catId === "mid") return cat.includes("mid");
                if (catId === "small") return cat.includes("small");
                if (catId === "flexi") return cat.includes("flexi") || cat.includes("multi");
                if (catId === "index") return cat.includes("index");
                if (catId === "elss") return cat.includes("elss") || cat.includes("tax");
                if (catId === "debt") {
                  return (
                    cat.includes("debt") ||
                    cat.includes("g-sec") ||
                    cat.includes("liquid") ||
                    cat.includes("contra") ||
                    cat.includes("arbitrage") ||
                    cat.includes("international")
                  );
                }
                return true;
              };

              const getCategoryCount = (catId: string) =>
                topFunds.filter((fund: any) => matchesFundCategory(fund, catId)).length;

              const displayFunds = topFunds
                .filter((fund: any) => matchesFundCategory(fund, fundFilterCategory))
                .sort((a: any, b: any) => {
                  const dir = fundSortOrder === "desc" ? 1 : -1;
                  const diff1y = (Number(b.return_1y) || 0) - (Number(a.return_1y) || 0);
                  if (diff1y !== 0) return diff1y * dir;
                  return ((Number(b.return_3y) || 0) - (Number(a.return_3y) || 0)) * dir;
                });

              return (
                <div className="space-y-6">
                  <DataProvenanceBar
                    source={topFundsMeta?.source || (liveNavDate ? "live" : "fallback")}
                    isFallback={topFundsMeta?.is_fallback ?? !liveNavDate}
                    provider={topFundsMeta?.provider || "AMFI India Master"}
                    delayNote={
                      topFundsMeta?.delay_note ||
                      (liveNavDate ? `AMFI Official EOD NAV (${liveNavDate})` : "Baseline AMFI Master")
                    }
                    asOf={topFundsMeta?.as_of || BASELINE_DATA_AS_OF}
                  />
                  {/* Category Filter Pills Bar + Annual Return Sort Toggle */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible pb-1 scrollbar-none select-none -mx-4 px-4 sm:mx-0 sm:px-0">
                      {filterOptions.map((opt) => {
                        const isActive = fundFilterCategory === opt.id;
                        const count = getCategoryCount(opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFundFilterCategory(opt.id)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-95 ${
                              isActive
                                ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold border border-zinc-900 dark:border-white shadow-xs"
                                : "bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-white/[0.06] hover:border-zinc-300 dark:hover:border-white/20 shadow-2xs"
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono transition-colors ${
                                isActive
                                  ? "bg-white/20 text-white dark:bg-zinc-950/15 dark:text-zinc-950 font-bold"
                                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Annual Return Sort Control */}
                    <div className="inline-flex items-center self-start sm:self-auto shrink-0 p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-900/80 border border-zinc-200/90 dark:border-white/[0.08] select-none">
                      <button
                        type="button"
                        onClick={() => setFundSortOrder("desc")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-95 ${
                          fundSortOrder === "desc"
                            ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold shadow-xs"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                        }`}
                      >
                        Highest Return
                      </button>
                      <button
                        type="button"
                        onClick={() => setFundSortOrder("asc")}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-95 ${
                          fundSortOrder === "asc"
                            ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white font-semibold shadow-xs"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                        }`}
                      >
                        Lowest Return
                      </button>
                    </div>
                  </div>

                  {/* Side-by-Side Fund Compare Panel */}
                  {compareCodes.length > 0 && (() => {
                    const comparedFunds = compareCodes
                      .map((c) => topFunds.find((f: MutualFundItem) => f.code === c))
                      .filter(Boolean) as MutualFundItem[];
                    if (comparedFunds.length === 0) return null;
                    return (
                      <div className="rounded-2xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/60 dark:bg-blue-500/5 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-blue-700 dark:text-blue-300">
                            <GitCompareArrows className="h-4 w-4" />
                            <span>
                              Fund Comparison ({comparedFunds.length}/3)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              comparedFunds.forEach((f) => toggleCompareFundCode(f.code));
                              setCompareCodes([]);
                            }}
                            className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                          >
                            Clear Compare
                          </button>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-blue-200/70 dark:border-white/[0.08] text-[10px] uppercase tracking-wider text-zinc-500">
                                <th className="py-2 pr-3">Scheme</th>
                                <th className="py-2 px-3">Category</th>
                                <th className="py-2 px-3 text-right">NAV</th>
                                <th className="py-2 px-3 text-right">1Y</th>
                                <th className="py-2 px-3 text-right">3Y</th>
                                <th className="py-2 px-3 text-right">AUM</th>
                                <th className="py-2 pl-2" />
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-blue-200/40 dark:divide-white/[0.06]">
                              {comparedFunds.map((cf) => (
                                <tr key={cf.code}>
                                  <td className="py-2 pr-3 font-semibold text-zinc-900 dark:text-white max-w-[220px] truncate">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedFund(cf)}
                                      className="hover:text-blue-600 dark:hover:text-blue-400 text-left cursor-pointer"
                                    >
                                      {cf.name}
                                    </button>
                                  </td>
                                  <td className="py-2 px-3 text-zinc-600 dark:text-zinc-400">{cf.category}</td>
                                  <td className="py-2 px-3 text-right font-mono">₹{cf.nav}</td>
                                  <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">{cf.return_1y}%</td>
                                  <td className="py-2 px-3 text-right font-mono">{cf.return_3y}%</td>
                                  <td className="py-2 px-3 text-right font-mono text-zinc-600 dark:text-zinc-400">₹{cf.aum}</td>
                                  <td className="py-2 pl-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleCompareFund(cf)}
                                      aria-label={`Remove ${cf.name} from compare`}
                                      className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Fund Grid */}
                  {fundsLoading ? (
                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div key={n} className="h-44 bg-zinc-100 dark:bg-zinc-900/60 border border-zinc-200 dark:border-white/[0.08] rounded-2xl" />
                      ))}
                    </div>
                  ) : displayFunds.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {displayFunds.map((fund: MutualFundItem) => {
                        const positive = fund.change >= 0;
                        const watchId = `fund:${fund.code}`;
                        const isWatched = watchlistIds.has(watchId);
                        const isComparing = compareCodes.includes(fund.code);

                        const catLower = (fund.category || "").toLowerCase();
                        const colorClasses = catLower.includes("mid")
                          ? "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20"
                          : catLower.includes("small")
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                          : catLower.includes("large") || catLower.includes("flexi")
                          ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";

                        return (
                          <div
                            key={fund.code}
                            className="group relative flex flex-col justify-between rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl p-5 hover:border-zinc-300 dark:hover:border-white/20 hover:bg-zinc-50 dark:hover:bg-zinc-900/80 transition-all duration-200 shadow-xs"
                          >
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${colorClasses}`}>
                                  {fund.category}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleWatchlist(
                                        watchId,
                                        "fund",
                                        fund.code,
                                        fund.name,
                                        fund.category
                                      )
                                    }
                                    aria-label={isWatched ? `Remove ${fund.name} from watchlist` : `Save ${fund.name} to watchlist`}
                                    title={isWatched ? "Saved in Watchlist" : "Save to Watchlist"}
                                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                      isWatched
                                        ? "bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400"
                                        : "border-zinc-200/80 dark:border-white/[0.08] text-zinc-400 hover:text-zinc-800 dark:hover:text-white"
                                    }`}
                                  >
                                    <Bookmark className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCompareFund(fund)}
                                    aria-label={isComparing ? `Remove ${fund.name} from compare` : `Compare ${fund.name}`}
                                    title={isComparing ? "Added to Compare" : "Compare Fund"}
                                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                                      isComparing
                                        ? "bg-blue-500/15 border-blue-500/30 text-blue-600 dark:text-blue-400"
                                        : "border-zinc-200/80 dark:border-white/[0.08] text-zinc-400 hover:text-zinc-800 dark:hover:text-white"
                                    }`}
                                  >
                                    <GitCompareArrows className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedFund(fund)}
                                className="text-left w-full cursor-pointer focus:outline-none"
                              >
                                <h3 className="font-semibold text-sm sm:text-base text-zinc-900 dark:text-zinc-200 group-hover:text-blue-600 dark:group-hover:text-white line-clamp-2 tracking-tight transition-colors">
                                  {fund.name}
                                </h3>
                                <p className="mt-1 text-[11px] font-medium text-zinc-500 flex items-center justify-between gap-2">
                                  <span className="truncate">
                                    {fund.fund_house ? fund.fund_house.replace(" Mutual Fund", "") : `AMFI #${fund.code}`} • ₹{fund.aum}
                                  </span>
                                  {fund.nav_source === "live" && isNavStale(fund.nav_date) ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25 font-mono text-[9.5px] font-semibold shrink-0">
                                      Stale
                                    </span>
                                  ) : (
                                    <span className="font-mono text-[10px] text-zinc-400 shrink-0">
                                      {fund.nav_date ? `AMFI ${fund.nav_date}` : `#${fund.code}`}
                                    </span>
                                  )}
                                </p>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedFund(fund)}
                              className="mt-5 grid grid-cols-2 gap-2 border-t border-zinc-100 dark:border-white/[0.06] pt-3 text-left cursor-pointer w-full"
                            >
                              <div>
                                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                                  AMFI EOD NAV
                                </p>
                                <p className="text-base font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">₹{fund.nav}</p>
                                <span className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded mt-1 border ${positive ? "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/20"}`}>
                                  {positive ? <TrendingUp className="h-3 w-3 stroke-[2]" /> : <TrendingDown className="h-3 w-3 stroke-[2]" />}
                                  {Math.abs(fund.change_pct)}%
                                </span>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Trailing Returns</p>
                                <p className={`text-base font-bold font-mono mt-0.5 ${fund.return_1y < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                  {fund.return_1y}% <span className="text-[10px] text-zinc-500 font-normal">1Y</span>
                                </p>
                                <p className="text-xs font-semibold font-mono text-zinc-600 dark:text-zinc-400 mt-1">
                                  {fund.return_3y}% <span className="text-[10px] text-zinc-500 font-normal">3Y</span>
                                </p>
                              </div>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-zinc-50 dark:bg-slate-900/40 rounded-2xl border border-zinc-200 dark:border-slate-800 flex flex-col items-center gap-3">
                      <p className="text-sm font-medium text-zinc-600 dark:text-slate-400">No mutual funds found matching this category.</p>
                      <button
                        type="button"
                        onClick={() => setFundFilterCategory("all")}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                      >
                        Reset Filter
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* -------------------- TAB 4: CURRENCY REVAMPED (ANY BASE & TARGET CURRENCY) -------------------- */}
        {activeTab === "currency" && (() => {
          const liveRateMap = new Map<
            string,
            { price: number; change_pct: number | null; rate_source?: "live" | "reference" | "fallback" }
          >();
          if (Array.isArray(currencyRates?.rates)) {
            for (const liveR of currencyRates.rates) {
              if (liveR?.short && liveR?.price) {
                liveRateMap.set(liveR.short, {
                  price: Number(liveR.price),
                  change_pct: typeof liveR.change_pct === "number" ? liveR.change_pct : null,
                  rate_source: liveR.rate_source,
                });
              }
            }
          }

          const CURRENCIES = BASE_CURRENCIES.map((c) => {
            if (c.short === "INR") return c;
            const live = liveRateMap.get(c.short);
            return live
              ? {
                  ...c,
                  inrPrice: live.price,
                  change_pct: live.change_pct,
                  rate_source: live.rate_source || fxSource,
                }
              : c;
          });

          const baseCurrObj = CURRENCIES.find((c) => c.short === baseCurrency) || CURRENCIES[0];
          const targetCurrObj = CURRENCIES.find((c) => c.short === targetCurrency) || CURRENCIES[3];

          // Cross rate: 1 Base = X Target
          const crossRate = targetCurrObj.inrPrice > 0 ? baseCurrObj.inrPrice / targetCurrObj.inrPrice : 1;
          const inverseRate = crossRate > 0 ? 1 / crossRate : 0;
          const parsedAmount = Math.max(0, Number(currencyAmount) || 0);
          const convertedTotal = parsedAmount * crossRate;

          const swapCurrencies = () => {
            const oldBase = baseCurrency;
            const oldTarget = targetCurrency;
            setBaseCurrency(oldTarget);
            setTargetCurrency(oldBase);
            localStorage.setItem("artha_base_currency", oldTarget);
            localStorage.setItem("artha_target_currency", oldBase);
          };

          const handleSelectBase = (short: string) => {
            if (short === targetCurrency) {
              setTargetCurrency(baseCurrency);
              localStorage.setItem("artha_target_currency", baseCurrency);
            }
            setBaseCurrency(short);
            localStorage.setItem("artha_base_currency", short);
          };

          const handleSelectTarget = (short: string) => {
            if (short === baseCurrency) {
              setBaseCurrency(targetCurrency);
              localStorage.setItem("artha_base_currency", targetCurrency);
            }
            setTargetCurrency(short);
            localStorage.setItem("artha_target_currency", short);
          };

          const copyConversionToClipboard = () => {
            const text = `${parsedAmount.toLocaleString()} ${baseCurrObj.short} = ${convertedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${targetCurrObj.short} (Exchange rate: 1 ${baseCurrObj.short} = ${crossRate.toFixed(4)} ${targetCurrObj.short})`;
            navigator.clipboard.writeText(text);
            setCopiedRate(true);
            toast.success("Conversion copied to clipboard!");
            setTimeout(() => setCopiedRate(false), 2000);
          };

          const filteredCurrencies = CURRENCIES.filter((c) => {
            if (!currencySearch.trim()) return true;
            const q = currencySearch.toLowerCase();
            return (
              c.name.toLowerCase().includes(q) ||
              c.short.toLowerCase().includes(q)
            );
          });

          return (
            <div className="space-y-6 animate-fade-in-up">
              <DataProvenanceBar
                source={currencyRates?.source}
                isFallback={currencyRates?.is_fallback}
                provider={currencyRates?.provider}
                delayNote={currencyRates?.delay_note}
                asOf={currencyRates?.as_of}
              />
              {/* Regional/Base Currency Quick Selector Bar - Apple/Google Segmented Design */}
              <div className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible pb-1 pt-1 scrollbar-none select-none -mx-4 px-4 sm:mx-0 sm:px-0">
                {CURRENCIES.map((c) => {
                  const isActive = baseCurrency === c.short;
                  return (
                    <button
                      key={c.short}
                      type="button"
                      onClick={() => handleSelectBase(c.short)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer touch-manipulation active:scale-95 ${
                        isActive
                          ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 font-semibold border border-zinc-900 dark:border-white shadow-xs"
                          : "bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-50 dark:hover:bg-white/[0.06] hover:border-zinc-300 dark:hover:border-white/20 shadow-2xs"
                      }`}
                    >
                      <span className="text-base leading-none">{c.flag}</span>
                      <span>{c.short}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md transition-colors ${
                        isActive ? "bg-white/20 text-white dark:bg-zinc-950/15 dark:text-zinc-950 font-bold" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-400"
                      }`}>
                        {c.symbol}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Currency Converter Card: Obsidian Glass matching Markets & Funds */}
              <div className="rounded-2xl border border-zinc-200/90 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 backdrop-blur-xl p-4 sm:p-5 space-y-4 shadow-xs dark:shadow-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 shrink-0">
                      <ArrowRightLeft className="w-4 h-4 stroke-[1.8]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-white tracking-tight">Currency Converter</h3>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {fxSource === "live"
                          ? "Indicative spot FX cross rates (delayed)"
                          : "Daily reference FX cross rates"}
                        {fxAsOfLabel ? ` • ${fxAsOfLabel}` : ""}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={swapCurrencies}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-white/[0.08] text-xs font-medium transition-all active:scale-95 cursor-pointer touch-manipulation"
                    title="Swap base & target currencies"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 stroke-[1.8]" />
                    <span className="hidden sm:inline">Swap</span>
                  </button>
                </div>

                {/* Input Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  {/* Amount in Base Currency */}
                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
                      You Convert ({baseCurrObj.short})
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={currencyAmount}
                        onChange={(e) => setCurrencyAmount(e.target.value)}
                        className="w-full bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-white/[0.08] rounded-xl pl-3 pr-20 py-2.5 text-base sm:text-lg font-bold font-mono text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all"
                        placeholder="1"
                      />
                      <div className="absolute right-2 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-white/[0.06] text-xs font-semibold font-mono text-zinc-700 dark:text-zinc-200 pointer-events-none">
                        <span>{baseCurrObj.flag}</span>
                        <span>{baseCurrObj.short}</span>
                      </div>
                    </div>
                  </div>

                  {/* Swap Button Divider */}
                  <div className="sm:col-span-2 flex justify-center items-center py-1 sm:py-0 sm:pt-4">
                    <button
                      type="button"
                      onClick={swapCurrencies}
                      className="p-2.5 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700/80 border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-200 active:scale-90 active:rotate-180 transition-all duration-200 cursor-pointer touch-manipulation"
                      title="Swap Currencies"
                    >
                      <ArrowRightLeft className="w-4 h-4 stroke-[1.8]" />
                    </button>
                  </div>

                  {/* Target Currency Selector */}
                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-[10px] font-bold text-zinc-500 dark:text-slate-400 uppercase tracking-wider block">
                      Target Currency ({targetCurrObj.short})
                    </label>
                    <div className="relative">
                      <select
                        value={targetCurrency}
                        onChange={(e) => handleSelectTarget(e.target.value)}
                        className="w-full bg-zinc-50 dark:bg-slate-950/80 border border-zinc-200 dark:border-white/10 rounded-xl pl-3 pr-8 py-2.5 text-xs sm:text-sm font-bold text-zinc-900 dark:text-white focus:outline-none focus:border-blue-500 cursor-pointer appearance-none"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c.short} value={c.short} className="bg-white dark:bg-slate-900 text-zinc-900 dark:text-white">
                            {c.flag} {c.short} — {c.name} ({c.symbol})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 dark:text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* Conversion Result Banner */}
                <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-gradient-to-r dark:from-blue-950/40 dark:via-slate-900/60 dark:to-cyan-950/40 border border-blue-200 dark:border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                      Converted Total ({targetCurrObj.short})
                    </span>
                    <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-white font-mono tracking-tight tabular-nums mt-0.5">
                      {targetCurrObj.symbol}{" "}
                      {convertedTotal.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4,
                      })}{" "}
                      <span className="text-xs font-normal text-zinc-500 dark:text-slate-400 font-sans">{targetCurrObj.short}</span>
                    </div>
                    <p className="text-[10px] text-zinc-500 dark:text-slate-400 font-mono mt-1">
                      1 {baseCurrObj.short} = {crossRate.toFixed(4)} {targetCurrObj.short} • 1 {targetCurrObj.short} = {inverseRate.toFixed(4)} {baseCurrObj.short}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={copyConversionToClipboard}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-zinc-100 dark:bg-slate-800/80 dark:hover:bg-slate-700 active:scale-95 text-xs font-semibold text-zinc-800 dark:text-slate-200 border border-zinc-200 dark:border-white/10 transition-colors cursor-pointer self-start sm:self-auto shrink-0 touch-manipulation"
                  >
                    {copiedRate ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedRate ? "Copied!" : "Copy"}</span>
                  </button>
                </div>
              </div>

              {/* Global Rates Section: Matching Funds Grid Layout */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <div className="h-px w-4 bg-slate-400/30" /> Rates vs {baseCurrObj.flag} {baseCurrObj.short}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Tap any card to set it as target currency • {currencyRates?.delay_note || "Reference FX"}
                    </p>
                  </div>

                  {/* Search Input for currencies */}
                  <div className="relative w-full sm:w-56">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400 dark:text-slate-500" />
                    <Input
                      placeholder="Search currency..."
                      value={currencySearch}
                      onChange={(e) => setCurrencySearch(e.target.value)}
                      className="pl-8 h-8 text-xs bg-zinc-50 dark:bg-slate-900/80 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-slate-600 focus:border-blue-500/50 rounded-xl"
                    />
                  </div>
                </div>

                {/* Currencies Grid: 1 col on mobile, 2 on tablet, 3 on desktop (Exact match with Funds) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredCurrencies.length === 0 ? (
                    <div className="col-span-full p-8 text-center text-sm text-zinc-500 dark:text-slate-500 border border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-slate-900/30 rounded-2xl">
                      No currencies match "{currencySearch}".
                    </div>
                  ) : (
                    filteredCurrencies.map((item) => {
                      const isTarget = targetCurrency === item.short;
                      const isBase = baseCurrency === item.short;
                      const hasDelta = typeof item.change_pct === "number";
                      const positive = (item.change_pct ?? 0) >= 0;

                      const rateForCard = item.inrPrice > 0 ? baseCurrObj.inrPrice / item.inrPrice : 1;
                      const inverseForCard = rateForCard > 0 ? 1 / rateForCard : 0;

                      return (
                        <div
                          key={item.short}
                          onClick={() => {
                            if (!isBase) handleSelectTarget(item.short);
                          }}
                          className={`rounded-2xl border p-4 transition-all duration-200 cursor-pointer active:scale-[0.99] touch-manipulation flex flex-col justify-between gap-3 ${
                            isTarget
                              ? "bg-blue-50/80 dark:bg-blue-600/10 border-blue-500/50 shadow-md shadow-blue-500/10 ring-1 ring-blue-500/30"
                              : isBase
                              ? "bg-emerald-50/80 dark:bg-emerald-500/5 border-emerald-500/30 opacity-90"
                              : "bg-white dark:bg-slate-900/40 border-zinc-200/90 dark:border-white/5 hover:bg-zinc-50 dark:hover:bg-slate-900/70 hover:border-zinc-300 dark:hover:border-white/15 shadow-xs"
                          }`}
                        >
                          {/* Top: Flag, Name, Code, Badges */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span className="text-2xl shrink-0">{item.flag}</span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white tracking-tight">
                                    {item.name}
                                  </span>
                                  {isBase && (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold shrink-0">
                                      Base
                                    </span>
                                  )}
                                  {isTarget && (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-700 dark:text-blue-300 font-semibold shrink-0">
                                      Target
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-zinc-500 dark:text-slate-400 font-mono mt-0.5">
                                  {baseCurrObj.short} / {item.short}
                                </p>
                              </div>
                            </div>

                            {/* Honest Delta or Source Pill */}
                            {hasDelta ? (
                              <div
                                className={`flex items-center gap-0.5 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold shrink-0 ${
                                  positive
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                                    : "bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20"
                                }`}
                              >
                                {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                {positive ? "+" : ""}
                                {item.change_pct}%
                              </div>
                            ) : (
                              <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-semibold shrink-0 border bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-white/10">
                                Daily Ref
                              </span>
                            )}
                          </div>

                          {/* Bottom: 2-column metrics */}
                          <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-zinc-100 dark:border-white/5">
                            <div>
                              <span className="text-[10px] text-zinc-500 dark:text-slate-500 uppercase tracking-wider block font-medium">
                                1 {baseCurrObj.short} =
                              </span>
                              <span className="text-sm sm:text-base font-black font-mono text-zinc-900 dark:text-white tabular-nums block mt-0.5">
                                {item.symbol} {rateForCard.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                              </span>
                            </div>

                            <div className="text-right">
                              <span className="text-[10px] text-zinc-500 dark:text-slate-500 uppercase tracking-wider block font-medium">
                                1 {item.short} =
                              </span>
                              <span className="text-xs sm:text-sm font-semibold font-mono text-zinc-700 dark:text-slate-300 tabular-nums block mt-0.5">
                                {baseCurrObj.symbol} {inverseForCard.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      <FundDetailDialog
        fund={selectedFund}
        onClose={() => setSelectedFund(null)}
        isSaved={selectedFund ? watchlistIds.has(`fund:${selectedFund.code}`) : false}
        isComparing={selectedFund ? compareCodes.includes(selectedFund.code) : false}
        onToggleSave={(f) =>
          handleToggleWatchlist(`fund:${f.code}`, "fund", f.code, f.name, f.category)
        }
        onToggleCompare={handleToggleCompareFund}
        onSimulateSip={() => {
          setActiveTab("sip");
          window.dispatchEvent(new CustomEvent("artha:switch-tab", { detail: "sip" }));
          router.push("/dashboard?tab=sip", { scroll: false });
        }}
      />
    </div>
  );
}
