"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { TrendingDown, TrendingUp } from "lucide-react";
import { MarketRegion, REGIONAL_MARKET_CONFIGS, TickerItem } from "@/lib/market-config";

const fetcher = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null));

function EmbedMarketInner() {
  const params = useSearchParams();
  const regionParam = (params?.get("region") || "india") as MarketRegion;
  const region = Object.keys(REGIONAL_MARKET_CONFIGS).includes(regionParam) ? regionParam : "india";
  const fallback = REGIONAL_MARKET_CONFIGS[region];

  const { data } = useSWR(`/api/v1/market/summary?region=${region}`, fetcher, {
    fallbackData: fallback,
    refreshInterval: 60000,
    revalidateOnFocus: false,
  });

  const curr = data?.currency || fallback.currency;
  const indices: TickerItem[] = (data?.indices || fallback.indices).slice(0, 3);
  const stocks: TickerItem[] = (data?.stocks || fallback.stocks).slice(0, 4);
  const delayNote = data?.delay_note || "Market Reference Snapshot";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
          {region.toUpperCase()} Market Pulse
        </p>
        <span className="text-[10px] font-mono text-zinc-500">{delayNote}</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {indices.map((idx) => {
          const pos = (idx.change ?? 0) >= 0;
          return (
            <div key={idx.short} className="p-2.5 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60">
              <p className="text-[10px] font-semibold text-zinc-500 truncate">{idx.short}</p>
              <p className="text-xs sm:text-sm font-bold font-mono mt-0.5 truncate">
                {curr}{Number(idx.price).toLocaleString("en-IN")}
              </p>
              <p className={`text-[10px] font-mono inline-flex items-center gap-0.5 ${pos ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                {pos ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                {pos ? "+" : ""}{Number(idx.change_pct ?? 0).toFixed(2)}%
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900/60 divide-y divide-zinc-100 dark:divide-white/[0.06]">
        {stocks.map((s) => {
          const pos = (s.change ?? 0) >= 0;
          return (
            <div key={s.symbol} className="px-3 py-2 flex items-center justify-between text-xs">
              <span className="font-semibold truncate">{s.short}</span>
              <div className="flex items-center gap-3 font-mono shrink-0">
                <span>{curr}{Number(s.price).toLocaleString("en-IN")}</span>
                <span className={pos ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                  {pos ? "+" : ""}{Number(s.change_pct ?? 0).toFixed(2)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EmbedMarketPage() {
  return (
    <Suspense fallback={null}>
      <EmbedMarketInner />
    </Suspense>
  );
}
