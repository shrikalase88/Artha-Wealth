"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { ArrowRightLeft } from "lucide-react";
import { BASE_CURRENCIES, CURRENCY_PAIR_CONFIG } from "@/lib/market-config";

const fetcher = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null));

export default function EmbedCurrencyPage() {
  const { data } = useSWR("/api/v1/market/currency", fetcher, {
    fallbackData: { rates: CURRENCY_PAIR_CONFIG, delay_note: "Reference FX Rates" },
    refreshInterval: 60000,
    revalidateOnFocus: false,
  });

  const [amount, setAmount] = useState("100");
  const [fromCode, setFromCode] = useState("USD");
  const [toCode, setToCode] = useState("INR");

  const currencies = useMemo(() => {
    const rateMap = new Map<string, number>();
    for (const r of data?.rates || []) {
      if (r?.short && r?.price) rateMap.set(r.short, Number(r.price));
    }
    return BASE_CURRENCIES.map((c) => ({
      ...c,
      inrPrice: rateMap.get(c.short) ?? c.inrPrice,
    }));
  }, [data]);

  const fromObj = currencies.find((c) => c.short === fromCode) || currencies[0];
  const toObj = currencies.find((c) => c.short === toCode) || currencies[3];
  const rate = toObj.inrPrice > 0 ? fromObj.inrPrice / toObj.inrPrice : 1;
  const converted = Math.max(0, Number(amount) || 0) * rate;

  return (
    <div className="p-4 rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
          FX Cross Converter
        </p>
        <span className="text-[10px] font-mono text-zinc-500">{data?.delay_note || "Reference FX"}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
        <input
          type="number"
          min="0"
          step="any"
          aria-label="Amount to convert"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="h-9 px-3 rounded-xl border border-input bg-background text-sm font-mono font-bold"
        />

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Source currency"
            value={fromCode}
            onChange={(e) => setFromCode(e.target.value)}
            className="flex-1 h-9 px-2 rounded-xl border border-input bg-background text-xs font-semibold"
          >
            {currencies.map((c) => (
              <option key={c.short} value={c.short}>
                {c.flag} {c.short}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              setFromCode(toCode);
              setToCode(fromCode);
            }}
            aria-label="Swap currencies"
            className="p-2 rounded-xl border border-input hover:bg-muted cursor-pointer"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" />
          </button>
          <select
            aria-label="Target currency"
            value={toCode}
            onChange={(e) => setToCode(e.target.value)}
            className="flex-1 h-9 px-2 rounded-xl border border-input bg-background text-xs font-semibold"
          >
            {currencies.map((c) => (
              <option key={c.short} value={c.short}>
                {c.flag} {c.short}
              </option>
            ))}
          </select>
        </div>

        <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-right font-mono">
          <p className="text-sm font-extrabold text-blue-700 dark:text-blue-300">
            {toObj.symbol} {converted.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-zinc-500">
            1 {fromObj.short} = {rate.toFixed(4)} {toObj.short}
          </p>
        </div>
      </div>
    </div>
  );
}
