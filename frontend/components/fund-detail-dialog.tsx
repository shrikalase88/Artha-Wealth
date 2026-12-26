"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Calculator,
  GitCompareArrows,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { MutualFundItem, calculateSipOutcome, isNavStale } from "@/lib/market-config";

interface FundHistoryPoint {
  date: string;
  nav: number;
}

interface FundDetailApiResponse {
  fund: MutualFundItem;
  scheme_meta: {
    fund_house: string;
    scheme_type: string;
    scheme_category: string;
    isin_growth: string | null;
  };
  history: FundHistoryPoint[];
  source: string;
  as_of?: string | null;
}

interface FundDetailDialogProps {
  fund: MutualFundItem | null;
  onClose: () => void;
  isSaved: boolean;
  isComparing: boolean;
  onToggleSave: (fund: MutualFundItem) => void;
  onToggleCompare: (fund: MutualFundItem) => void;
  onSimulateSip: (fund: MutualFundItem) => void;
}

export function FundDetailDialog({
  fund,
  onClose,
  isSaved,
  isComparing,
  onToggleSave,
  onToggleCompare,
  onSimulateSip,
}: FundDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const [detail, setDetail] = useState<FundDetailApiResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (fund) {
      if (!dialog.open) dialog.showModal();
      setDetail(null);
      setLoading(true);
      const controller = new AbortController();
      fetch(`/api/v1/market/fund/${encodeURIComponent(fund.code)}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) setDetail(data);
        })
        .catch(() => {
          // Graceful fallback to card metrics
        })
        .finally(() => setLoading(false));
      return () => controller.abort();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [fund]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.returnValue = "";
      dialog.close();
    }
    onClose();
  };

  const activeFund = detail?.fund
    ? {
        ...fund,
        ...detail.fund,
        isin: detail.fund.isin || fund?.isin,
        amc: detail.fund.amc || fund?.amc,
        aum: fund?.aum || detail.fund.aum,
      }
    : fund;

  const isPositive = (activeFund?.change ?? 0) >= 0;
  const isFallback = activeFund?.nav_source === "fallback";
  const isStale = Boolean(activeFund && isNavStale(activeFund.nav_date));
  const illustrativeAssumedRate = Math.min(15, Math.max(8, activeFund?.return_3y ?? 12));
  const illustrative5Y = useMemo(
    () => (activeFund ? calculateSipOutcome(10000, illustrativeAssumedRate, 5, "sip") : null),
    [activeFund, illustrativeAssumedRate]
  );

  // Build normalized SVG polyline points for recent NAV curve
  const sparkPoints = useMemo(() => {
    const pts = detail?.history ?? [];
    if (pts.length < 2) return null;
    const min = Math.min(...pts.map((p) => p.nav));
    const max = Math.max(...pts.map((p) => p.nav));
    const span = max - min || 1;
    return pts
      .map((p, idx) => {
        const x = (idx / (pts.length - 1)) * 320;
        const y = 76 - ((p.nav - min) / span) * 64 - 6;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [detail]);

  const pointerOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // eslint-disable-next-line react/no-unknown-property
      closedby="any"
      onClose={handleClose}
      onPointerDown={(e) => {
        pressedOutsideRef.current = pointerOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && pointerOutside(e)) {
          handleClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(94vw,640px)] max-h-[88vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#09090b] text-zinc-900 dark:text-white p-0 shadow-2xl"
    >
      {activeFund && (
        <div className="p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20">
                  {activeFund.category}
                </span>
                <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  AMFI #{activeFund.code}
                </span>
                {activeFund.nav_date && (
                  <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                    NAV as of {activeFund.nav_date}
                  </span>
                )}
                {!isFallback && isStale && (
                  <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                    <AlertTriangle className="h-3 w-3" />
                    Stale NAV
                  </span>
                )}
              </div>
              <h1 id={titleId} className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {activeFund.name}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {detail?.scheme_meta?.fund_house || activeFund.fund_house || activeFund.amc || "Direct Plan • Growth"}
                {(detail?.scheme_meta?.isin_growth || activeFund.isin)
                  ? ` • ISIN ${detail?.scheme_meta?.isin_growth || activeFund.isin}`
                  : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close fund details"
              className="p-2 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Core Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-white/[0.06]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                AMFI EOD NAV
              </p>
              <p className="text-lg font-mono font-bold mt-0.5">₹{activeFund.nav}</p>
              <span
                className={`inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold ${
                  isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                {isPositive ? "+" : ""}
                {activeFund.change_pct}%
              </span>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-white/[0.06]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">1Y Trailing</p>
              <p
                className={`text-lg font-mono font-bold mt-0.5 ${
                  (activeFund.return_1y ?? 0) < 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {activeFund.return_1y ?? "—"}%
              </p>
              <p className="text-[10px] text-zinc-500">AMFI NAV history</p>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-white/[0.06]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">3Y CAGR</p>
              <p className="text-lg font-mono font-bold mt-0.5">{activeFund.return_3y ?? "—"}%</p>
              <p className="text-[10px] text-zinc-500">Annualized</p>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-white/[0.06]">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Est. AUM</p>
              <p className="text-lg font-mono font-bold mt-0.5">₹{activeFund.aum}</p>
              <p className="text-[10px] text-zinc-500">Curated ref.</p>
            </div>
          </div>

          {/* 30-Session NAV Trend */}
          <div className="p-4 rounded-xl border border-zinc-200/90 dark:border-white/[0.08] bg-zinc-50/60 dark:bg-zinc-900/40 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                Recent AMFI NAV Curve (Last 30 Updates)
              </span>
              <span className="text-[10px] font-mono text-zinc-500 text-right">
                {detail?.source || "Loading AMFI / mfapi.in..."}
              </span>
            </div>

            {loading ? (
              <div className="h-20 rounded-lg bg-zinc-200/60 dark:bg-zinc-800/50 animate-pulse" />
            ) : sparkPoints ? (
              <svg viewBox="0 0 320 80" className="w-full h-20 overflow-visible" role="img" aria-label="30-day NAV sparkline">
                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparkPoints}
                />
              </svg>
            ) : (
              <p className="text-xs text-zinc-500 py-4 text-center">
                Historical curve temporarily unavailable; displaying latest available NAV.
              </p>
            )}
          </div>

          {/* In-App SIP Quick Projection */}
          {illustrative5Y && (
            <div className="p-4 rounded-xl border border-blue-200/80 dark:border-blue-500/20 bg-blue-50/50 dark:bg-blue-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                  ₹10,000/mo for 5Y @ {illustrativeAssumedRate}% illustrative rate
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                  Est. corpus{" "}
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    ₹{illustrative5Y.maturityValue.toLocaleString("en-IN")}
                  </span>{" "}
                  on ₹{illustrative5Y.totalInvested.toLocaleString("en-IN")} invested (not guaranteed)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onSimulateSip(activeFund);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                <Calculator className="h-3.5 w-3.5" />
                Open SIP Planner
              </button>
            </div>
          )}

          {/* Retention Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-zinc-200 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleSave(activeFund)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  isSaved
                    ? "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-white/10 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {isSaved ? "Saved in Watchlist" : "Add to Watchlist"}
              </button>

              <button
                type="button"
                onClick={() => onToggleCompare(activeFund)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  isComparing
                    ? "bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-300"
                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-white/10 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                }`}
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                {isComparing ? "Added to Compare" : "Compare Fund"}
              </button>
            </div>

            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
              Educational view only • Past returns do not predict future results
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
