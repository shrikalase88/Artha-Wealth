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

export const EDGE_CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
};

function getExternalBackendOrigin(): string | null {
  const raw = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed.includes("localhost") || trimmed.includes("127.0.0.1")) {
    return null;
  }
  return trimmed;
}

async function tryProxyBackend<T>(path: string): Promise<T | null> {
  const origin = getExternalBackendOrigin();
  if (!origin) return null;
  try {
    const res = await fetch(`${origin}${path}`, {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 60 },
    });
    if (res.ok) return (await res.json()) as T;
  } catch {
    // Fall back to direct live source fetch
  }
  return null;
}

async function fetchYahooQuote(
  symbol: string,
  decimals = 2
): Promise<{ price: number; change: number; change_pct: number } | null> {
  try {
    const url = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
    const res = await fetch(url, {
      headers: YAHOO_HEADERS,
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 120 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const result = data?.chart?.result?.[0];
    if (!result) return null;

    const meta = result.meta ?? {};
    const closesRaw: unknown[] = result.indicators?.quote?.[0]?.close ?? [];
    const closes = closesRaw.filter((v): v is number => typeof v === "number" && Number.isFinite(v));

    let rawPrice = typeof meta.regularMarketPrice === "number" && Number.isFinite(meta.regularMarketPrice)
      ? meta.regularMarketPrice
      : closes[closes.length - 1];
    if (typeof rawPrice !== "number" || !Number.isFinite(rawPrice)) return null;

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
    return null;
  }
}

export async function getLiveMarketSummary(regionParam: string) {
  const region = (Object.keys(REGIONAL_MARKET_CONFIGS).includes(regionParam)
    ? regionParam
    : "india") as MarketRegion;

  const proxied = await tryProxyBackend(`/api/v1/market/summary?region=${region}`);
  if (proxied) return proxied;

  const cfg = REGIONAL_MARKET_CONFIGS[region];
  const uniqueSymbols = Array.from(
    new Set([...cfg.indices, ...cfg.sectors, ...cfg.stocks].map((i) => i.symbol).filter(Boolean))
  );

  const quoteEntries = await Promise.all(
    uniqueSymbols.map(async (sym) => [sym, await fetchYahooQuote(sym, 2)] as const)
  );
  const quoteMap = new Map(quoteEntries);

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
    updated_at: new Date().toISOString(),
  };
}

export async function getLiveCurrencyRates() {
  const proxied = await tryProxyBackend(`/api/v1/market/currency`);
  if (proxied) return proxied;

  const rates = await Promise.all(
    CURRENCY_PAIR_CONFIG.map(async (pair) => {
      const q = await fetchYahooQuote(pair.symbol, 4);
      return q
        ? { symbol: pair.symbol, name: pair.name, short: pair.short, price: q.price, change: q.change, change_pct: q.change_pct }
        : pair;
    })
  );

  return {
    rates,
    updated_at: new Date().toISOString(),
  };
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

export async function getLiveTopFunds() {
  const proxied = await tryProxyBackend(`/api/v1/market/top-funds`);
  if (proxied) return proxied;

  const startDate = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);
  return mapWithConcurrency(DEFAULT_TOP_FUNDS, 10, async (fund) => {
    try {
      const res = await fetch(`https://api.mfapi.in/mf/${fund.code}?startDate=${startDate}`, {
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 1800 },
      });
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
