"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import {
  Bookmark,
  Calculator,
  Info,
  PieChart,
  Printer,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { buildSipProjections, calculateSipOutcome } from "@/lib/market-config";
import {
  deleteSipPlan,
  getSavedSipPlans,
  SavedSipPlan,
  saveSipPlan,
  STORAGE_CHANGE_EVENT,
} from "@/lib/artha-storage";
import { toast } from "sonner";

interface SipCalculatorPanelProps {
  compact?: boolean;
}

export function SipCalculatorPanel({ compact = false }: SipCalculatorPanelProps) {
  const [sipMonthly, setSipMonthly] = useState<number>(10000);
  const [sipReturn, setSipReturn] = useState<number>(12);
  const [sipYears, setSipYears] = useState<number>(15);
  const [sipMode, setSipMode] = useState<"sip" | "lumpsum">("sip");
  const [stepUpPct, setStepUpPct] = useState<number>(0);
  const [adjustInflation, setAdjustInflation] = useState<boolean>(false);
  const [planName, setPlanName] = useState<string>("");
  const [savedPlans, setSavedPlans] = useState<SavedSipPlan[]>([]);

  const inflationRate = adjustInflation ? 6 : 0;

  useEffect(() => {
    setSavedPlans(getSavedSipPlans());
    const sync = () => setSavedPlans(getSavedSipPlans());
    window.addEventListener(STORAGE_CHANGE_EVENT, sync);
    return () => window.removeEventListener(STORAGE_CHANGE_EVENT, sync);
  }, []);

  const sipCalculation = useMemo(
    () =>
      calculateSipOutcome(
        sipMonthly,
        sipReturn,
        sipYears,
        sipMode,
        sipMode === "sip" ? stepUpPct : 0,
        inflationRate
      ),
    [sipMonthly, sipReturn, sipYears, sipMode, stepUpPct, inflationRate]
  );

  const sipProjections = useMemo(
    () =>
      buildSipProjections(
        sipMonthly,
        sipReturn,
        sipYears,
        sipMode,
        sipMode === "sip" ? stepUpPct : 0,
        inflationRate
      ),
    [sipMonthly, sipReturn, sipYears, sipMode, stepUpPct, inflationRate]
  );

  // Compute exact milestone values independently of table step spacing
  const milestones = useMemo(() => {
    const rawTargets = [
      { yr: Math.min(sipYears, 3), label: "Short Term" },
      { yr: Math.min(sipYears, 5), label: "Medium Term" },
      { yr: Math.min(sipYears, 10), label: "Long Term" },
      { yr: sipYears, label: "Target Goal" },
    ];
    const seen = new Set<number>();
    const unique: Array<{ yr: number; label: string }> = [];
    for (const item of rawTargets) {
      if (!seen.has(item.yr)) {
        seen.add(item.yr);
        unique.push(item);
      }
    }
    return unique.map((m) => {
      const outcome = calculateSipOutcome(
        sipMonthly,
        sipReturn,
        m.yr,
        sipMode,
        sipMode === "sip" ? stepUpPct : 0,
        inflationRate
      );
      return {
        ...m,
        value: adjustInflation ? outcome.realMaturityValue : outcome.maturityValue,
      };
    });
  }, [sipMonthly, sipReturn, sipYears, sipMode, stepUpPct, adjustInflation, inflationRate]);

  const displayedMaturity = adjustInflation
    ? sipCalculation.realMaturityValue
    : sipCalculation.maturityValue;

  const displayedGains = Math.max(0, displayedMaturity - sipCalculation.totalInvested);

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      planName.trim() ||
      `${sipMode === "sip" ? `₹${sipMonthly.toLocaleString("en-IN")}/mo` : `₹${sipMonthly.toLocaleString("en-IN")} Lumpsum`} • ${sipYears}Y @ ${sipReturn}%`;
    const next = saveSipPlan({
      name: label,
      mode: sipMode,
      amount: sipMonthly,
      returnPct: sipReturn,
      years: sipYears,
      stepUpPct: sipMode === "sip" ? stepUpPct : 0,
      adjustInflation,
      maturityValue: displayedMaturity,
      totalInvested: sipCalculation.totalInvested,
    });
    setSavedPlans(next);
    setPlanName("");
    toast.success(`Saved "${label}" to this device`);
  };

  const handleLoadPlan = (plan: SavedSipPlan) => {
    setSipMode(plan.mode);
    setSipMonthly(plan.amount);
    setSipReturn(plan.returnPct);
    setSipYears(plan.years);
    setStepUpPct(plan.stepUpPct);
    setAdjustInflation(plan.adjustInflation);
    toast.success(`Loaded "${plan.name}"`);
  };

  const handleDeletePlan = (id: string) => {
    setSavedPlans(deleteSipPlan(id));
    toast.success("Plan removed");
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header / Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 backdrop-blur-xl shadow-xs dark:shadow-xl">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Calculator className="h-5 w-5 stroke-[1.8]" />
            </div>
            SIP &amp; Step-Up Wealth Planner
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Model monthly SIP, annual step-ups, or lump-sum compounding with optional 6% inflation discounting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setSipMode("sip")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 ${
                sipMode === "sip"
                  ? "bg-white dark:bg-white/[0.1] text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/20 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              Monthly SIP
            </button>
            <button
              type="button"
              onClick={() => setSipMode("lumpsum")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-95 ${
                sipMode === "lumpsum"
                  ? "bg-white dark:bg-white/[0.1] text-zinc-900 dark:text-white border border-zinc-200 dark:border-white/20 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              One-Time Lump Sum
            </button>
          </div>

          {!compact && (
            <button
              type="button"
              onClick={() => window.print()}
              className="print:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
              title="Export or Print SIP Report as PDF"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Export PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Sliders */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="border-zinc-200 dark:border-[#27272a] bg-white dark:bg-zinc-950/80 backdrop-blur-xl shadow-xs dark:shadow-xl p-5 sm:p-6 space-y-5">
            {/* Slider 1: Amount */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-sm">
                <label htmlFor="sip-amount-range" className="text-zinc-700 dark:text-zinc-300 font-medium">
                  {sipMode === "sip" ? "Starting Monthly SIP" : "Lump Sum Investment"}
                </label>
                <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-base">
                  ₹{sipMonthly.toLocaleString("en-IN")}
                </span>
              </div>
              <input
                id="sip-amount-range"
                type="range"
                min={sipMode === "sip" ? 500 : 5000}
                max={sipMode === "sip" ? 100000 : 1000000}
                step={sipMode === "sip" ? 500 : 5000}
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Number(e.target.value))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(sipMode === "sip" ? [2500, 5000, 10000, 25000, 50000] : [25000, 50000, 100000, 250000, 500000]).map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSipMonthly(amt)}
                    className={`text-[10px] px-2.5 py-1 rounded-lg border font-mono transition-colors cursor-pointer ${
                      sipMonthly === amt
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/40 font-bold"
                        : "bg-zinc-100 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    ₹{amt.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
            </div>

            {/* Slider 2: Expected Return Rate */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-sm">
                <label htmlFor="sip-return-range" className="text-zinc-700 dark:text-zinc-300 font-medium">
                  Assumed Return (p.a.)
                </label>
                <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-base">
                  {sipReturn}%
                </span>
              </div>
              <input
                id="sip-return-range"
                type="range"
                min={4}
                max={22}
                step={0.5}
                value={sipReturn}
                onChange={(e) => setSipReturn(Number(e.target.value))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500 transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  { r: 7.5, label: "7.5% Debt / Liquid" },
                  { r: 12, label: "12% Nifty / Large" },
                  { r: 14, label: "14% Flexi (Hist.)" },
                  { r: 16, label: "16% Mid/Small (High Risk)" },
                ].map((item) => (
                  <button
                    key={item.r}
                    type="button"
                    onClick={() => setSipReturn(item.r)}
                    className={`text-[10px] px-2.5 py-1 rounded-lg border font-mono transition-colors cursor-pointer ${
                      sipReturn === item.r
                        ? "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/40 font-bold"
                        : "bg-zinc-100 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Slider 3: Time Horizon */}
            <div className="space-y-2.5">
              <div className="flex justify-between items-center text-sm">
                <label htmlFor="sip-years-range" className="text-zinc-700 dark:text-zinc-300 font-medium">
                  Time Horizon (Years)
                </label>
                <span className="font-mono font-extrabold text-purple-600 dark:text-purple-400 text-base">
                  {sipYears} {sipYears === 1 ? "Year" : "Years"}
                </span>
              </div>
              <input
                id="sip-years-range"
                type="range"
                min={1}
                max={35}
                step={1}
                value={sipYears}
                onChange={(e) => setSipYears(Number(e.target.value))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-purple-600 dark:accent-purple-500 transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[3, 5, 10, 15, 20, 25, 30].map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setSipYears(y)}
                    className={`text-[10px] px-2.5 py-1 rounded-lg border font-mono transition-colors cursor-pointer ${
                      sipYears === y
                        ? "bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/40 font-bold"
                        : "bg-zinc-100 dark:bg-zinc-900/60 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {y}Y
                  </button>
                ))}
              </div>
            </div>

            {/* Annual Step-Up + Inflation Controls */}
            {sipMode === "sip" && (
              <div className="space-y-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                <div className="flex justify-between items-center text-sm">
                  <label htmlFor="sip-stepup-range" className="text-zinc-700 dark:text-zinc-300 font-medium">
                    Annual Step-Up (Top-Up)
                  </label>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-sm">
                    {stepUpPct}% / yr
                  </span>
                </div>
                <input
                  id="sip-stepup-range"
                  type="range"
                  min={0}
                  max={25}
                  step={5}
                  value={stepUpPct}
                  onChange={(e) => setStepUpPct(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>
            )}

            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
              <div>
                <label htmlFor="sip-inflation-toggle" className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 block cursor-pointer">
                  Adjust for 6% Inflation
                </label>
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  Shows today&apos;s purchasing power
                </span>
              </div>
              <input
                id="sip-inflation-toggle"
                type="checkbox"
                checked={adjustInflation}
                onChange={(e) => setAdjustInflation(e.target.checked)}
                className="h-4 w-4 accent-blue-600 rounded cursor-pointer"
              />
            </div>

            {!compact && (
              <form onSubmit={handleSavePlan} className="print:hidden pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex gap-2">
                <input
                  type="text"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="Name goal (e.g. Retirement Fund)"
                  maxLength={60}
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-zinc-200 dark:border-white/[0.1] bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Save Plan
                </button>
              </form>
            )}
          </Card>

          {!compact && savedPlans.length > 0 && (
            <Card className="print:hidden border-zinc-200 dark:border-[#27272a] bg-white dark:bg-zinc-950/80 p-4 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Saved SIP Goals (This Device)
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {savedPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-white/[0.06]"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadPlan(plan)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate hover:text-blue-600 dark:hover:text-blue-400">
                        {plan.name}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                        Est. ₹{plan.maturityValue.toLocaleString("en-IN")} ({plan.years}Y @ {plan.returnPct}%
                        {plan.stepUpPct > 0 ? `, +${plan.stepUpPct}% step-up` : ""})
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan.id)}
                      aria-label={`Delete saved plan ${plan.name}`}
                      className="p-1.5 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Outcomes, Milestones & Timeline */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-lg">
              <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Total Invested</p>
              <p className="text-xl sm:text-2xl font-mono font-bold text-zinc-900 dark:text-white mt-1">
                ₹{sipCalculation.totalInvested.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1">
                {stepUpPct > 0 && sipMode === "sip" ? `Includes +${stepUpPct}% annual step-up` : "Principal contribution"}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-lg">
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                {adjustInflation ? "Real Gains (After 6% Inf.)" : "Illustrative Gains"}
              </p>
              <p className="text-xl sm:text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                +₹{displayedGains.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-emerald-600/80 dark:text-emerald-500/80 mt-1 font-mono">
                {(displayedMaturity / (sipCalculation.totalInvested || 1)).toFixed(2)}x Multiple
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/[0.12] shadow-xs dark:shadow-lg">
              <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                {adjustInflation ? "Real Corpus (Today's ₹)" : "Projected Corpus"}
              </p>
              <p className="text-xl sm:text-2xl font-mono font-bold text-blue-600 dark:text-white mt-1">
                ₹{displayedMaturity.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-zinc-400 mt-1">Pre-tax, before fund expenses</p>
            </div>
          </div>

          {/* Visual Ratio & Accurate Milestones */}
          <Card className="border-zinc-200 dark:border-[#27272a] bg-white dark:bg-zinc-950/80 backdrop-blur-xl shadow-xs dark:shadow-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <PieChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Wealth Compounding Breakdown
              </h3>
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                Gain Share: {Math.round((displayedGains / (displayedMaturity || 1)) * 100)}%
              </span>
            </div>

            <div className="space-y-2">
              <div className="h-3.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex overflow-hidden p-0.5">
                <div
                  className="h-full bg-zinc-400 dark:bg-zinc-600 rounded-l-full transition-all duration-300"
                  style={{
                    width: `${Math.max(5, Math.min(95, Math.round((sipCalculation.totalInvested / (displayedMaturity || 1)) * 100)))}%`,
                  }}
                />
                <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-r-full transition-all duration-300 flex-1" />
              </div>
              <div className="flex justify-between text-[11px] text-zinc-600 dark:text-zinc-400 font-mono">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-600" />
                  Invested: ₹{sipCalculation.totalInvested.toLocaleString("en-IN")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  Gains: ₹{displayedGains.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-900 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {milestones.map((m) => (
                <div key={m.yr} className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/60">
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
                    {m.label} ({m.yr}Y)
                  </p>
                  <p className="text-xs sm:text-sm font-bold font-mono text-zinc-900 dark:text-white mt-0.5 truncate">
                    ₹{m.value.toLocaleString("en-IN")}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/20 p-3 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
              <Info className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <span>
                <strong>Illustrative math only:</strong> Projections compound at a steady assumed rate ({sipReturn}% p.a.). Equity mutual funds fluctuate year to year, do not guarantee returns, and outcomes exclude LTCG/STCG taxes &amp; exit loads.
              </span>
            </div>
          </Card>

          {!compact && (
            <Card className="border-zinc-200 dark:border-[#27272a] bg-white dark:bg-zinc-950/80 backdrop-blur-xl shadow-xs dark:shadow-xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Growth Schedule &amp; Compounding Timeline
                </h3>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                  {sipMode === "sip" ? `₹${sipMonthly.toLocaleString("en-IN")}/mo` : `₹${sipMonthly.toLocaleString("en-IN")} Lumpsum`} @ {sipReturn}% p.a.
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-800/80 text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900/40 text-[11px] font-semibold">
                      <th className="py-2.5 px-4">Timeline</th>
                      <th className="py-2.5 px-4 text-right">Invested</th>
                      <th className="py-2.5 px-4 text-right">{adjustInflation ? "Real Corpus" : "Est. Gains"}</th>
                      <th className="py-2.5 px-4 text-right">Nominal Corpus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50 font-mono">
                    {sipProjections.map((p) => (
                      <tr key={p.year} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors">
                        <td className="py-2.5 px-4 text-zinc-800 dark:text-zinc-300 font-sans font-medium">Year {p.year}</td>
                        <td className="py-2.5 px-4 text-right text-zinc-600 dark:text-zinc-400">₹{p.invested.toLocaleString("en-IN")}</td>
                        <td className="py-2.5 px-4 text-right text-emerald-600 dark:text-emerald-400 font-bold">
                          {adjustInflation ? `₹${p.realMaturity.toLocaleString("en-IN")}` : `+₹${p.wealthGained.toLocaleString("en-IN")}`}
                        </td>
                        <td className="py-2.5 px-4 text-right text-zinc-900 dark:text-white font-bold">₹{p.maturity.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
