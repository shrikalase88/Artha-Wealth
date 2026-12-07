import {
  CURRENCY_PAIR_CONFIG,
  DEFAULT_TOP_FUNDS,
  MarketRegion,
  REGIONAL_MARKET_CONFIGS,
  TickerItem,
} from "@/lib/market-config";

const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

export function getCacheHeaders(fresh = false): HeadersInit {
  return fresh
    ? { "Cache-Control": "no-store, max-age=0" }
    : { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=120" };
}

async function fetchYahooQuote(
  symbol: string,
  decimals = 2,
  fresh = false
): Promise<{ price: number; change: number; change_pct: number } | null> {
  const hosts = ["query2.finance.yahoo.com", "query1.finance.yahoo.com"];
  for (const host of hosts) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
      const res = await fetch(
        url,
        fresh
          ? { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(3500), cache: "no-store" }
          : { headers: YAHOO_HEADERS, signal: AbortSignal.timeout(3500), next: { revalidate: 60 } }
      );
      if (!res.ok) continue;

      const data = await res.json();
      const result = data?.chart?.result?.[0];
      if (!result) continue;

      const meta = result.meta ?? {};
      const closesRaw: unknown[] = result.indicators?.quote?.[0]?.close ?? [];
      const closes = closesRaw.filter((v): v is number => typeof v === "number" && Number.isFinite(v));

      const rawPrice =
        typeof meta.regularMarketPrice === "number" && Number.isFinite(meta.regularMarketPrice)
          ? meta.regularMarketPrice
          : closes[closes.length - 1];
      if (typeof rawPrice !== "number" || !Number.isFinite(rawPrice)) continue;

      const prevRaw =
        typeof meta.chartPreviousClose === "number" && Number.isFinite(meta.chartPreviousClose)
          ? meta.chartPreviousClose
          : typeof meta.previousClose === "number" && Number.isFinite(meta.previousClose)
          ? meta.previousClose
          : closes.length >= 2
          ? closes[closes.length - 2]
          : rawPrice;

      const factor = Math.pow(10, decimals);
      const price = Math.round(rawPrice * factor) / factor;
      const prev = Math.round(prevRaw * factor) / factor;
      const change = Math.round((price - prev) * factor) / factor;
      const change_pct = prev > 0 ? Math.round((change / prev) * 10000) / 100 : 0;

      return { price, change, change_pct };
    } catch {
      // Try alternate Yahoo host
    }
  }
  return null;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;
  const runWorker = async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runWorker));
  return results;
}

export async function getLiveMarketSummary(regionParam: string, fresh = false) {
  const region = (
    Object.keys(REGIONAL_MARKET_CONFIGS).includes(regionParam) ? regionParam : "india"
  ) as MarketRegion;

  const cfg = REGIONAL_MARKET_CONFIGS[region];
  const uniqueSymbols = Array.from(
    new Set([...cfg.indices, ...cfg.sectors, ...cfg.stocks].map((i) => i.symbol).filter(Boolean))
  );

  const quoteEntries = await mapWithConcurrency(
    uniqueSymbols,
    8,
    async (sym) => [sym, await fetchYahooQuote(sym, 2, fresh)] as const
  );
  const quoteMap = new Map(quoteEntries);
  const liveCount = quoteEntries.filter(([, q]) => q !== null).length;

  const mergeList = (items: TickerItem[]): TickerItem[] =>
    items.map((item) => {
      const q = quoteMap.get(item.symbol);
      return q ? { ...item, price: q.price, change: q.change, change_pct: q.change_pct } : item;
    });

  return {
    region: cfg.region,
    currency: cfg.currency,
    currency_code: cfg.currency_code,
    indices: mergeList(cfg.indices),
    sectors: mergeList(cfg.sectors),
    stocks: mergeList(cfg.stocks),
    source: liveCount > 0 ? "live" : "fallback",
    updated_at: new Date().toISOString(),
  };
}

export async function getLiveCurrencyRates(fresh = false) {
  // Primary: open.er-api.com gives all global INR cross rates in 1 HTTP call cleanly from Vercel
  let erRates: Record<string, number> | null = null;
  try {
    const res = await fetch(
      "https://open.er-api.com/v6/latest/INR",
      fresh
        ? { signal: AbortSignal.timeout(3500), cache: "no-store" }
        : { signal: AbortSignal.timeout(3500), next: { revalidate: 300 } }
    );
    if (res.ok) {
      const json = await res.json();
      if (json?.result === "success" && json?.rates) {
        erRates = json.rates as Record<string, number>;
      }
    }
  } catch {
    // Fall back to Yahoo per-pair lookup
  }

  let liveCount = erRates ? 1 : 0;
  const rates = await mapWithConcurrency(CURRENCY_PAIR_CONFIG, 4, async (pair) => {
    const yahooQuote = await fetchYahooQuote(pair.symbol, 4, fresh);
    if (yahooQuote) {
      liveCount++;
      return {
        symbol: pair.symbol,
        name: pair.name,
        short: pair.short,
        price: yahooQuote.price,
        change: yahooQuote.change,
        change_pct: yahooQuote.change_pct,
      };
    }

    const perInr = erRates?.[pair.short];
    if (typeof perInr === "number" && perInr > 0) {
      const inrPrice = Math.round((1 / perInr) * 10000) / 10000;
      const change = Math.round((inrPrice - pair.price) * 10000) / 10000;
      return {
        symbol: pair.symbol,
        name: pair.name,
        short: pair.short,
        price: inrPrice,
        change,
        change_pct: pair.change_pct,
      };
    }

    return pair;
  });

  return {
    rates,
    source: liveCount > 0 ? "live" : "fallback",
    updated_at: new Date().toISOString(),
  };
}

export async function getLiveTopFunds(fresh = false) {
  const startDate = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);
  return mapWithConcurrency(DEFAULT_TOP_FUNDS, 10, async (fund) => {
    try {
      const res = await fetch(
        `https://api.mfapi.in/mf/${fund.code}?startDate=${startDate}`,
        fresh
          ? { signal: AbortSignal.timeout(3500), cache: "no-store" }
          : { signal: AbortSignal.timeout(3500), next: { revalidate: 1800 } }
      );
      if (!res.ok) return fund;
      const json = await res.json();
      const rows = json?.data;
      if (Array.isArray(rows) && rows.length > 0) {
        const currentNav = parseFloat(rows[0].nav);
        const prevNav = rows.length > 1 ? parseFloat(rows[1].nav) : currentNav;
        if (Number.isFinite(currentNav) && currentNav > 0) {
          const change = Math.round((currentNav - prevNav) * 100) / 100;
          const change_pct = prevNav > 0 ? Math.round((change / prevNav) * 10000) / 100 : 0;
          return { ...fund, nav: currentNav, change, change_pct };
        }
      }
    } catch {
      // Fallback to curated default fund metrics
    }
    return fund;
  });
}
