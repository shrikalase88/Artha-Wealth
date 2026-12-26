import {
  CURRENCY_PAIR_CONFIG,
  DEFAULT_TOP_FUNDS,
  MarketRegion,
  MutualFundItem,
  REGIONAL_MARKET_CONFIGS,
  TickerItem,
} from "@/lib/market-config";

const YAHOO_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

interface YahooSession {
  cookie: string;
  crumb: string;
  expiresAt: number;
}

interface ParsedQuote {
  price: number;
  change: number;
  change_pct: number;
  dayLow?: number;
  dayHigh?: number;
  marketTimeIso?: string;
  marketState?: string;
  quoteSourceName?: string;
}

let cachedYahooSession: YahooSession | null = null;
let pendingYahooSession: Promise<YahooSession | null> | null = null;

export function getCacheHeaders(fresh = false): HeadersInit {
  return fresh
    ? { "Cache-Control": "no-store, max-age=0" }
    : { "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=120" };
}

function roundTo(val: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

async function getYahooSession(forceRefresh = false): Promise<YahooSession | null> {
  if (!forceRefresh && cachedYahooSession && Date.now() < cachedYahooSession.expiresAt) {
    return cachedYahooSession;
  }
  if (!forceRefresh && pendingYahooSession) {
    return pendingYahooSession;
  }

  pendingYahooSession = (async () => {
    try {
      const seedRes = await fetch("https://fc.yahoo.com", {
        headers: { "User-Agent": YAHOO_UA },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });

      const getSetCookie = (seedRes.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
      const setCookies = typeof getSetCookie === "function" ? getSetCookie.call(seedRes.headers) : [];
      const fallbackSetCookie = seedRes.headers.get("set-cookie");
      const rawCookies = setCookies.length > 0 ? setCookies : fallbackSetCookie ? [fallbackSetCookie] : [];
      const cookieHeader = rawCookies
        .map((entry) => entry.split(";")[0]?.trim())
        .filter(Boolean)
        .join("; ");

      if (!cookieHeader) return null;

      const crumbRes = await fetch("https://query1.finance.yahoo.com/v1/test/getcrumb", {
        headers: { "User-Agent": YAHOO_UA, Cookie: cookieHeader },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      if (!crumbRes.ok) return null;

      const crumb = (await crumbRes.text()).trim();
      if (!crumb || crumb.includes("<")) return null;

      cachedYahooSession = {
        cookie: cookieHeader,
        crumb,
        expiresAt: Date.now() + 20 * 60_000,
      };
      return cachedYahooSession;
    } catch {
      return null;
    } finally {
      pendingYahooSession = null;
    }
  })();

  return pendingYahooSession;
}

async function fetchYahooBatchQuotes(
  symbols: string[],
  decimals = 2,
  fresh = false
): Promise<Map<string, ParsedQuote>> {
  const quoteMap = new Map<string, ParsedQuote>();
  if (symbols.length === 0) return quoteMap;

  for (let attempt = 0; attempt < 2; attempt++) {
    const session = await getYahooSession(attempt > 0);
    if (!session) break;

    try {
      const encoded = symbols.map((s) => encodeURIComponent(s)).join(",");
      const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encoded}&crumb=${encodeURIComponent(
        session.crumb
      )}`;
      const res = await fetch(
        url,
        fresh
          ? {
              headers: { "User-Agent": YAHOO_UA, Cookie: session.cookie },
              signal: AbortSignal.timeout(4000),
              cache: "no-store",
            }
          : {
              headers: { "User-Agent": YAHOO_UA, Cookie: session.cookie },
              signal: AbortSignal.timeout(4000),
              next: { revalidate: 60 },
            }
      );

      if (res.status === 401 || res.status === 403) {
        cachedYahooSession = null;
        continue;
      }
      if (!res.ok) break;

      const data = await res.json();
      const rows = data?.quoteResponse?.result;
      if (!Array.isArray(rows)) break;

      for (const row of rows) {
        const sym = row?.symbol;
        const rawPrice = row?.regularMarketPrice;
        if (typeof sym !== "string" || typeof rawPrice !== "number" || !Number.isFinite(rawPrice)) continue;

        const price = roundTo(rawPrice, decimals);
        const prevRaw =
          typeof row.regularMarketPreviousClose === "number" && Number.isFinite(row.regularMarketPreviousClose)
            ? row.regularMarketPreviousClose
            : price;
        const prev = roundTo(prevRaw, decimals);
        const rawChange =
          typeof row.regularMarketChange === "number" && Number.isFinite(row.regularMarketChange)
            ? row.regularMarketChange
            : price - prev;
        const change = roundTo(rawChange, decimals);
        const change_pct =
          typeof row.regularMarketChangePercent === "number" && Number.isFinite(row.regularMarketChangePercent)
            ? roundTo(row.regularMarketChangePercent, 2)
            : prev > 0
            ? roundTo((change / prev) * 100, 2)
            : 0;

        quoteMap.set(sym, {
          price,
          change,
          change_pct,
          dayLow:
            typeof row.regularMarketDayLow === "number" && Number.isFinite(row.regularMarketDayLow)
              ? roundTo(row.regularMarketDayLow, decimals)
              : undefined,
          dayHigh:
            typeof row.regularMarketDayHigh === "number" && Number.isFinite(row.regularMarketDayHigh)
              ? roundTo(row.regularMarketDayHigh, decimals)
              : undefined,
          marketTimeIso:
            typeof row.regularMarketTime === "number" && row.regularMarketTime > 0
              ? new Date(row.regularMarketTime * 1000).toISOString()
              : undefined,
          marketState: typeof row.marketState === "string" ? row.marketState : undefined,
          quoteSourceName: typeof row.quoteSourceName === "string" ? row.quoteSourceName : undefined,
        });
      }
      return quoteMap;
    } catch {
      break;
    }
  }

  return quoteMap;
}

async function fetchYahooChartQuote(
  symbol: string,
  decimals = 2,
  fresh = false
): Promise<ParsedQuote | null> {
  const hosts = ["query2.finance.yahoo.com", "query1.finance.yahoo.com"];
  for (const host of hosts) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`;
      const res = await fetch(
        url,
        fresh
          ? { headers: { "User-Agent": YAHOO_UA }, signal: AbortSignal.timeout(3000), cache: "no-store" }
          : { headers: { "User-Agent": YAHOO_UA }, signal: AbortSignal.timeout(3000), next: { revalidate: 60 } }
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

      const price = roundTo(rawPrice, decimals);
      const prev = roundTo(prevRaw, decimals);
      const change = roundTo(price - prev, decimals);
      const change_pct = prev > 0 ? roundTo((change / prev) * 100, 2) : 0;

      return {
        price,
        change,
        change_pct,
        dayLow:
          typeof meta.regularMarketDayLow === "number" && Number.isFinite(meta.regularMarketDayLow)
            ? roundTo(meta.regularMarketDayLow, decimals)
            : undefined,
        dayHigh:
          typeof meta.regularMarketDayHigh === "number" && Number.isFinite(meta.regularMarketDayHigh)
            ? roundTo(meta.regularMarketDayHigh, decimals)
            : undefined,
        marketTimeIso:
          typeof meta.regularMarketTime === "number" && meta.regularMarketTime > 0
            ? new Date(meta.regularMarketTime * 1000).toISOString()
            : undefined,
      };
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

  // Single authenticated batch call prevents per-symbol 429 bursts
  const quoteMap = await fetchYahooBatchQuotes(uniqueSymbols, 2, fresh);

  // Lightweight fallback to chart endpoint only for index quotes if batch returned empty
  if (quoteMap.size === 0) {
    const indexFallback = await mapWithConcurrency(
      cfg.indices.slice(0, 3),
      3,
      async (idx) => [idx.symbol, await fetchYahooChartQuote(idx.symbol, 2, fresh)] as const
    );
    for (const [sym, q] of indexFallback) {
      if (q) quoteMap.set(sym, q);
    }
  }

  const liveCount = quoteMap.size;
  const source: "live" | "partial" | "fallback" =
    liveCount === 0 ? "fallback" : liveCount >= uniqueSymbols.length ? "live" : "partial";

  const firstLive = Array.from(quoteMap.values())[0];
  const mergeList = (items: TickerItem[]): TickerItem[] =>
    items.map((item) => {
      const q = quoteMap.get(item.symbol);
      return q
        ? {
            ...item,
            price: q.price,
            change: q.change,
            change_pct: q.change_pct,
            day_low: q.dayLow,
            day_high: q.dayHigh,
            quote_source: "live" as const,
          }
        : {
            ...item,
            quote_source: "fallback" as const,
          };
    });

  const nowIso = new Date().toISOString();

  return {
    region: cfg.region,
    currency: cfg.currency,
    currency_code: cfg.currency_code,
    indices: mergeList(cfg.indices),
    sectors: mergeList(cfg.sectors),
    stocks: mergeList(cfg.stocks),
    source,
    provider: liveCount > 0 ? "Yahoo Finance Quotes" : "Artha Snapshot Baseline",
    delay_note:
      source === "live"
        ? firstLive?.quoteSourceName || "Exchange-Delayed Quotes (~15m)"
        : source === "partial"
        ? `Partial Delayed (${liveCount}/${uniqueSymbols.length}) + Snapshot`
        : "Cached Snapshot (Upstream Unavailable)",
    as_of: firstLive?.marketTimeIso || nowIso,
    updated_at: nowIso,
    live_count: liveCount,
    total_count: uniqueSymbols.length,
  };
}

export async function getLiveCurrencyRates(fresh = false) {
  let erRates: Record<string, number> | null = null;
  let erTimestampIso: string | undefined;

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
        if (typeof json.time_last_update_unix === "number") {
          erTimestampIso = new Date(json.time_last_update_unix * 1000).toISOString();
        }
      }
    }
  } catch {
    // Fall back cleanly
  }

  // Only query Yahoo FX in 1 batch to enrich intraday spot delta when available
  const yahooFxMap = await fetchYahooBatchQuotes(
    CURRENCY_PAIR_CONFIG.map((p) => p.symbol),
    4,
    fresh
  );

  let yahooCount = 0;
  let erCount = 0;
  const rates = CURRENCY_PAIR_CONFIG.map((pair) => {
    const yahooQuote = yahooFxMap.get(pair.symbol);
    if (yahooQuote) {
      yahooCount++;
      return {
        symbol: pair.symbol,
        name: pair.name,
        short: pair.short,
        price: yahooQuote.price,
        change: yahooQuote.change,
        change_pct: yahooQuote.change_pct,
        rate_source: "live" as const,
      };
    }

    const perInr = erRates?.[pair.short];
    if (typeof perInr === "number" && perInr > 0) {
      erCount++;
      const inrPrice = roundTo(1 / perInr, 4);
      // Daily reference API has no intraday previous close; omit fabricated delta
      return {
        symbol: pair.symbol,
        name: pair.name,
        short: pair.short,
        price: inrPrice,
        change: null,
        change_pct: null,
        rate_source: "reference" as const,
      };
    }

    return {
      ...pair,
      change: null,
      change_pct: null,
      rate_source: "fallback" as const,
    };
  });

  const nowIso = new Date().toISOString();
  const source: "live" | "reference" | "fallback" =
    yahooCount > 0 ? "live" : erCount > 0 ? "reference" : "fallback";

  return {
    rates,
    source,
    provider:
      yahooCount > 0
        ? "Yahoo Finance FX + Open ER"
        : erCount > 0
        ? "Open Exchange Rates (open.er-api.com)"
        : "Artha Reference Snapshot",
    delay_note:
      yahooCount > 0
        ? "Indicative Spot FX (Delayed)"
        : erCount > 0
        ? "Daily Reference FX Rate"
        : "Cached Snapshot (FX Feed Unavailable)",
    as_of: erTimestampIso || (source === "fallback" ? "2026-12-26T00:02:31.000Z" : nowIso),
    updated_at: nowIso,
  };
}

export async function getLiveTopFunds(fresh = false): Promise<MutualFundItem[]> {
  const startDate = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);
  return mapWithConcurrency(DEFAULT_TOP_FUNDS, 10, async (fund) => {
    try {
      const res = await fetch(
        `https://api.mfapi.in/mf/${fund.code}?startDate=${startDate}`,
        fresh
          ? { signal: AbortSignal.timeout(3500), cache: "no-store" }
          : { signal: AbortSignal.timeout(3500), next: { revalidate: 1800 } }
      );
      if (!res.ok) return { ...fund, nav_source: "fallback" as const };
      const json = await res.json();
      const meta = json?.meta ?? {};
      const rows = json?.data;
      if (Array.isArray(rows) && rows.length > 0) {
        const currentNav = parseFloat(rows[0].nav);
        const prevNav = rows.length > 1 ? parseFloat(rows[1].nav) : currentNav;
        if (Number.isFinite(currentNav) && currentNav > 0) {
          const change = Math.round((currentNav - prevNav) * 100) / 100;
          const change_pct = prevNav > 0 ? Math.round((change / prevNav) * 10000) / 100 : 0;
          return {
            ...fund,
            fund_house:
              typeof meta.fund_house === "string" && meta.fund_house.trim()
                ? meta.fund_house
                : fund.fund_house,
            nav: currentNav,
            change,
            change_pct,
            nav_date: typeof rows[0].date === "string" ? rows[0].date : fund.nav_date,
            nav_source: "live" as const,
          };
        }
      }
    } catch {
      // Fallback to verified baseline fund metrics
    }
    return { ...fund, nav_source: "fallback" as const };
  });
}

export async function getFundHistoryDetail(code: string) {
  const baseline = DEFAULT_TOP_FUNDS.find((f) => f.code === code) ?? null;
  const startDate = new Date(Date.now() - 120 * 86400_000).toISOString().slice(0, 10);

  try {
    const res = await fetch(`https://api.mfapi.in/mf/${encodeURIComponent(code)}?startDate=${startDate}`, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const meta = json?.meta ?? {};
      const rows = Array.isArray(json?.data) ? json.data : [];
      const history = rows
        .slice(0, 30)
        .reverse()
        .map((r: { date?: string; nav?: string }) => ({
          date: r.date || "",
          nav: parseFloat(r.nav || "0"),
        }))
        .filter((r: { date: string; nav: number }) => r.date && Number.isFinite(r.nav) && r.nav > 0);

      const latest = rows[0];
      const prev = rows[1] || latest;
      const nav = latest ? parseFloat(latest.nav) : baseline?.nav ?? 0;
      const prevNav = prev ? parseFloat(prev.nav) : nav;
      const change = roundTo(nav - prevNav, 2);
      const change_pct = prevNav > 0 ? roundTo((change / prevNav) * 100, 2) : 0;
      const hasLiveRow = Boolean(latest && Number.isFinite(parseFloat(latest.nav)));

      return {
        fund: {
          code,
          name: baseline?.name || meta.scheme_name || `Scheme ${code}`,
          category: baseline?.category || meta.scheme_category || "Mutual Fund",
          fund_house: meta.fund_house || baseline?.fund_house || "AMFI Registered AMC",
          aum: baseline?.aum || "N/A",
          return_1y: baseline?.return_1y ?? null,
          return_3y: baseline?.return_3y ?? null,
          nav,
          change,
          change_pct,
          nav_date: typeof latest?.date === "string" ? latest.date : baseline?.nav_date,
          nav_source: hasLiveRow ? ("live" as const) : ("fallback" as const),
        },
        scheme_meta: {
          fund_house: meta.fund_house || baseline?.fund_house || "AMFI Registered AMC",
          scheme_type: meta.scheme_type || "Open Ended",
          scheme_category: meta.scheme_category || baseline?.category || "Equity / Hybrid",
          isin_growth: meta.isin_growth || null,
        },
        history,
        source: hasLiveRow ? "AMFI / mfapi.in (EOD)" : "Cached Baseline (AMFI feed unavailable)",
        as_of: typeof latest?.date === "string" ? latest.date : baseline?.nav_date || null,
      };
    }
  } catch {
    // Fall back gracefully
  }

  return {
    fund: baseline
      ? { ...baseline, nav_source: "fallback" as const }
      : {
          code,
          name: `Scheme ${code}`,
          category: "Mutual Fund",
          fund_house: "Unknown AMC",
          aum: "N/A",
          return_1y: null,
          return_3y: null,
          nav: 0,
          change: 0,
          change_pct: 0,
          nav_source: "fallback" as const,
        },
    scheme_meta: {
      fund_house: baseline?.fund_house || "Unknown AMC",
      scheme_type: "Open Ended",
      scheme_category: baseline?.category || "Mutual Fund",
      isin_growth: null,
    },
    history: [],
    source: "Cached Baseline (AMFI feed unavailable)",
    as_of: baseline?.nav_date || null,
  };
}
