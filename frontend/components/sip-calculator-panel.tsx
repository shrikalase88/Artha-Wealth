"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Calculator, PieChart, TrendingUp } from "lucide-react";
import { buildSipProjections, calculateSipOutcome } from "@/lib/market-config";

export function SipCalculatorPanel() {
  const [sipMonthly, setSipMonthly] = useState<number>(10000);
  const [sipReturn, setSipReturn] = useState<number>(14);
  const [sipYears, setSipYears] = useState<number>(15);
  const [sipMode, setSipMode] = useState<"sip" | "lumpsum">("sip");

  const sipCalculation = useMemo(
    () => calculateSipOutcome(sipMonthly, sipReturn, sipYears, sipMode),
    [sipMonthly, sipReturn, sipYears, sipMode]
  );

  const sipProjections = useMemo(
    () => buildSipProjections(sipMonthly, sipReturn, sipYears, sipMode),
    [sipMonthly, sipReturn, sipYears, sipMode]
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header / Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 backdrop-blur-xl shadow-xs dark:shadow-xl">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              <Calculator className="h-5 w-5 stroke-[1.8]" />
            </div>
            SIP &amp; Wealth Growth Engine
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Simulate systematic compounding growth, calculate future maturity values, and analyze returns over customizable horizons.
          </p>
        </div>

        {/* Mode Switcher Pill */}
        <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-white/[0.08] self-start sm:self-auto">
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
      </div>

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Sliders */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-zinc-200 dark:border-[#27272a] bg-white dark:bg-zinc-950/80 backdrop-blur-xl shadow-xs dark:shadow-xl p-5 sm:p-6 space-y-6">
            {/* Slider 1: Monthly / Lumpsum Amount */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                  {sipMode === "sip" ? "Monthly Investment" : "Lump Sum Investment"}
                </span>
                <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-base">
                  ₹{sipMonthly.toLocaleString("en-IN")}
                </span>
              </div>
              <input
                type="range"
                min={sipMode === "sip" ? 500 : 5000}
                max={sipMode === "sip" ? 100000 : 1000000}
                step={sipMode === "sip" ? 500 : 5000}
                value={sipMonthly}
                onChange={(e) => setSipMonthly(Number(e.target.value))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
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
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-700 dark:text-zinc-300 font-medium">Expected Return Rate (p.a.)</span>
                <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-base">
                  {sipReturn}%
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={30}
                step={0.5}
                value={sipReturn}
                onChange={(e) => setSipReturn(Number(e.target.value))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-blue-600 dark:accent-blue-500 transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  { r: 8, label: "8% (Debt/FD)" },
                  { r: 12, label: "12% (Index/Large)" },
                  { r: 15, label: "15% (Flexi Cap)" },
                  { r: 18, label: "18% (Mid/Small)" },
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
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-700 dark:text-zinc-300 font-medium">Time Horizon (Years)</span>
                <span className="font-mono font-extrabold text-purple-600 dark:text-purple-400 text-base">
                  {sipYears} {sipYears === 1 ? "Year" : "Years"}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                step={1}
                value={sipYears}
                onChange={(e) => setSipYears(Number(e.target.value))}
                className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-purple-600 dark:accent-purple-500 transition-all"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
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
          </Card>
        </div>

        {/* Right Column: Outcomes, Split & Milestones */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-lg">
              <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Total Invested</p>
              <p className="text-xl sm:text-2xl font-mono font-bold text-zinc-900 dark:text-white mt-1">
                ₹{sipCalculation.totalInvested.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-1">Principal contribution</p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/60 border border-zinc-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-lg">
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Wealth Gained</p>
              <p className="text-xl sm:text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                +₹{sipCalculation.wealthGained.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-emerald-600/80 dark:text-emerald-500/80 mt-1 font-mono">
                {(sipCalculation.maturityValue / (sipCalculation.totalInvested || 1)).toFixed(1)}x Multiple
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-white/[0.12] shadow-xs dark:shadow-lg">
              <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Maturity Value</p>
              <p className="text-xl sm:text-2xl font-mono font-bold text-blue-600 dark:text-white mt-1">
                ₹{sipCalculation.maturityValue.toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-zinc-400 mt-1">Estimated total corpus</p>
            </div>
          </div>

          {/* Visual Ratio & Milestones */}
          <Card className="border-zinc-200 dark:border-[#27272a] bg-white dark:bg-zinc-950/80 backdrop-blur-xl shadow-xs dark:shadow-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <PieChart className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Wealth Compounding Breakdown
              </h3>
              <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                Profit Share: {Math.round((sipCalculation.wealthGained / (sipCalculation.maturityValue || 1)) * 100)}%
              </span>
            </div>

            <div className="space-y-2">
              <div className="h-3.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex overflow-hidden p-0.5">
                <div
                  className="h-full bg-zinc-400 dark:bg-zinc-600 rounded-l-full transition-all duration-300"
                  style={{
                    width: `${Math.max(5, Math.min(95, Math.round((sipCalculation.totalInvested / (sipCalculation.maturityValue || 1)) * 100)))}%`,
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
                  Profit: ₹{sipCalculation.wealthGained.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-900 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { yr: Math.min(sipYears, 3), label: "Short Term" },
                { yr: Math.min(sipYears, 5), label: "Medium Term" },
                { yr: Math.min(sipYears, 10), label: "Long Term" },
                { yr: sipYears, label: "Target Goal" },
              ].map((m, idx) => {
                const proj = sipProjections.find((p) => p.year === m.yr) || sipProjections[sipProjections.length - 1];
                return (
                  <div key={idx} className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/60">
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">{m.label} ({m.yr}Y)</p>
                    <p className="text-xs sm:text-sm font-bold font-mono text-zinc-900 dark:text-white mt-0.5 truncate">
                      ₹{proj?.maturity.toLocaleString("en-IN") || "—"}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Year-by-Year Growth Projections Table */}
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
                    <th className="py-2.5 px-4 text-right">Interest / Gains</th>
                    <th className="py-2.5 px-4 text-right">Total Corpus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/50 font-mono">
                  {sipProjections.map((p) => (
                    <tr key={p.year} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="py-2.5 px-4 text-zinc-800 dark:text-zinc-300 font-sans font-medium">Year {p.year}</td>
                      <td className="py-2.5 px-4 text-right text-zinc-600 dark:text-zinc-400">₹{p.invested.toLocaleString("en-IN")}</td>
                      <td className="py-2.5 px-4 text-right text-emerald-600 dark:text-emerald-400 font-bold">+₹{p.wealthGained.toLocaleString("en-IN")}</td>
                      <td className="py-2.5 px-4 text-right text-zinc-900 dark:text-white font-bold">₹{p.maturity.toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
