import {
  BASELINE_DATA_AS_OF,
  CURRENCY_PAIR_CONFIG,
  DEFAULT_TOP_FUNDS,
  MarketRegion,
  MutualFundItem,
  REGIONAL_MARKET_CONFIGS,
  TickerItem,
} from "@/lib/market-config";

const BROWSER_UA =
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
  quoteSourceName?: string;
  sourceEngine: "nse" | "yahoo";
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

function extractCookieHeader(headers: Headers): string {
  const getSetCookie = (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const setCookies = typeof getSetCookie === "function" ? getSetCookie.call(headers) : [];
  const fallbackSetCookie = headers.get("set-cookie");
  const rawCookies = setCookies.length > 0 ? setCookies : fallbackSetCookie ? [fallbackSetCookie] : [];
  return rawCookies
    .map((entry) => entry.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ");
}

async function fetchNseIndiaQuotes(fresh = false): Promise<Map<string, ParsedQuote>> {
  const quoteMap = new Map<string, ParsedQuote>();
  try {
    const homeRes = await fetch("https://www.nseindia.com/", {
      headers: { "User-Agent": BROWSER_UA, Accept: "text/html" },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    const cookieHeader = extractCookieHeader(homeRes.headers);
    if (!cookieHeader) return quoteMap;

    const reqOpts: RequestInit = fresh
      ? {
          headers: { "User-Agent": BROWSER_UA, Accept: "application/json", Referer: "https://www.nseindia.com/", Cookie: cookieHeader },
          signal: AbortSignal.timeout(3000),
          cache: "no-store",
        }
      : {
          headers: { "User-Agent": BROWSER_UA, Accept: "application/json", Referer: "https://www.nseindia.com/", Cookie: cookieHeader },
          signal: AbortSignal.timeout(3000),
          next: { revalidate: 60 },
        };

    const [indicesRes, stocksRes] = await Promise.allSettled([
      fetch("https://www.nseindia.com/api/allIndices", reqOpts),
      fetch("https://www.nseindia.com/api/equity-stockIndices?index=NIFTY%2050", reqOpts),
    ]);

    const nseIndexMap: Record<string, string> = {
      "NIFTY 50": "^NSEI",
      "NIFTY BANK": "^NSEBANK",
      "NIFTY IT": "^CNXIT",
      "NIFTY PHARMA": "^CNXPHARMA",
      "NIFTY AUTO": "^CNXAUTO",
      "NIFTY FMCG": "^CNXFMCG",
      "NIFTY ENERGY": "^CNXENERGY",
      "NIFTY METAL": "^CNXMETAL",
      "NIFTY FINANCIAL SERVICES": "^CNXFIN",
    };

    if (indicesRes.status === "fulfilled" && indicesRes.value.ok) {
      const idxJson = await indicesRes.value.json();
      const marketTimeIso =
        typeof idxJson?.timestamp === "string" && !Number.isNaN(Date.parse(idxJson.timestamp))
          ? new Date(Date.parse(idxJson.timestamp)).toISOString()
          : undefined;
      for (const row of idxJson?.data || []) {
        const mappedSym = nseIndexMap[String(row?.index || "").toUpperCase()];
        const last = Number(row?.last);
        if (mappedSym && Number.isFinite(last) && last > 0) {
          quoteMap.set(mappedSym, {
            price: roundTo(last, 2),
            change: roundTo(Number(row?.variation) || 0, 2),
            change_pct: roundTo(Number(row?.percentChange) || 0, 2),
            marketTimeIso,
            quoteSourceName: "NSE India Official Feed",
            sourceEngine: "nse",
          });
        }
      }
    }

    if (stocksRes.status === "fulfilled" && stocksRes.value.ok) {
      const stJson = await stocksRes.value.json();
      const marketTimeIso =
        typeof stJson?.timestamp === "string" && !Number.isNaN(Date.parse(stJson.timestamp))
          ? new Date(Date.parse(stJson.timestamp)).toISOString()
          : undefined;
      for (const row of stJson?.data || []) {
        const rawSym = String(row?.symbol || "").trim();
        if (!rawSym || rawSym.includes(" ")) continue;
        const last = Number(row?.lastPrice);
        if (Number.isFinite(last) && last > 0) {
          quoteMap.set(`${rawSym}.NS`, {
            price: roundTo(last, 2),
            change: roundTo(Number(row?.change) || 0, 2),
            change_pct: roundTo(Number(row?.pChange) || 0, 2),
            marketTimeIso,
            quoteSourceName: "NSE India Official Feed",
            sourceEngine: "nse",
          });
        }
      }
    }
  } catch {
    // NSE WAF blocks some cloud datacenter IPs; fall through to Yahoo batch cleanly
  }
  return quoteMap;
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
        headers: { "User-Agent": BROWSER_UA },
        signal: AbortSignal.timeout(2500),
        cache: "no-store",
      });
      const cookieHeader = extractCookieHeader(seedRes.headers);
      if (!cookieHeader) return null;

      const crumbRes = await fetch("https://query1.finance.yahoo.com/v1/test/getcrumb", {
        headers: { "User-Agent": BROWSER_UA, Cookie: cookieHeader },
        signal: AbortSignal.timeout(2500),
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
              headers: { "User-Agent": BROWSER_UA, Cookie: session.cookie },
              signal: AbortSignal.timeout(3500),
              cache: "no-store",
            }
          : {
              headers: { "User-Agent": BROWSER_UA, Cookie: session.cookie },
              signal: AbortSignal.timeout(3500),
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
          quoteSourceName: typeof row.quoteSourceName === "string" ? row.quoteSourceName : "Yahoo Finance",
          sourceEngine: "yahoo",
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
          ? { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(2500), cache: "no-store" }
          : { headers: { "User-Agent": BROWSER_UA }, signal: AbortSignal.timeout(2500), next: { revalidate: 60 } }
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
        quoteSourceName: "Yahoo Finance Chart",
        sourceEngine: "yahoo",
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

  // India fetches Official NSE India public feed in parallel with Yahoo batch fallback
  const [nseMap, yahooMap] = await Promise.all([
    region === "india" ? fetchNseIndiaQuotes(fresh) : Promise.resolve(new Map<string, ParsedQuote>()),
    fetchYahooBatchQuotes(uniqueSymbols, 2, fresh),
  ]);

  const quoteMap = new Map<string, ParsedQuote>();
  for (const sym of uniqueSymbols) {
    const q = nseMap.get(sym) ?? yahooMap.get(sym);
    if (q) quoteMap.set(sym, q);
  }

  // Fallback to chart endpoint ONLY for missing headline indices
  const missingIndices = cfg.indices.filter((i) => !quoteMap.has(i.symbol)).slice(0, 3);
  if (missingIndices.length > 0) {
    const fills = await mapWithConcurrency(missingIndices, 3, async (idx) => {
      return [idx.symbol, await fetchYahooChartQuote(idx.symbol, 2, fresh)] as const;
    });
    for (const [sym, q] of fills) {
      if (q) quoteMap.set(sym, q);
    }
  }

  const liveCount = quoteMap.size;
  const source: "live" | "partial" | "fallback" =
    liveCount === 0 ? "fallback" : liveCount >= uniqueSymbols.length ? "live" : "partial";
  const is_fallback = source === "fallback";

  const liveValues = Array.from(quoteMap.values());
  const usedNse = liveValues.some((q) => q.sourceEngine === "nse");
  const usedYahoo = liveValues.some((q) => q.sourceEngine === "yahoo");
  const firstMarketTime = liveValues.find((q) => q.marketTimeIso)?.marketTimeIso;

  const mergeList = (items: TickerItem[]): TickerItem[] =>
    items.map((item) => {
      const q = quoteMap.get(item.symbol);
      return q
        ? {
            ...item,
            price: q.price,
            change: q.change,
            change_pct: q.change_pct,
            ...item,
            price: q.price,
            change: q.change,
            change_pct: q.change_pct,
            quote_source: q.sourceEngine,
            as_of: q.marketTimeIso,
          }
        : {
            ...item,
            quote_source: "fallback" as const,
            as_of: BASELINE_DATA_AS_OF,
          };
          };
    });

  const provider =
    usedNse && usedYahoo
      ? "NSE India + Yahoo Finance"
      : usedNse
      ? "NSE India Official"
      : usedYahoo
      ? "Yahoo Finance"
      : "Baseline Snapshot (24 Dec 2026)";

  return {
    region: cfg.region,
    currency: cfg.currency,
    currency_code: cfg.currency_code,
    indices: mergeList(cfg.indices),
    sectors: mergeList(cfg.sectors),
    stocks: mergeList(cfg.stocks),
    source,
    is_fallback,
    provider,
    delay_note:
      source === "live"
        ? usedNse
          ? "NSE Public Feed • Global ~15m Delay"
          : "~15m Delayed Market Quotes"
        : source === "partial"
        ? `Partial Live (${liveCount}/${uniqueSymbols.length}) + Baseline Fallback`
        : "Static Baseline Snapshot — Live Feed Unavailable",
    // Never stamp fallback payloads with fresh time
    as_of: is_fallback ? BASELINE_DATA_AS_OF : firstMarketTime || BASELINE_DATA_AS_OF,
    updated_at: is_fallback ? BASELINE_DATA_AS_OF : new Date().toISOString(),
    live_count: liveCount,
    total_count: uniqueSymbols.length,
  };
}

export async function getLiveCurrencyRates(fresh = false) {
  // Run two open-source/official FX feeds in parallel (~250ms total, zero Yahoo dependency)
  const fetchOpts: RequestInit = fresh
    ? { signal: AbortSignal.timeout(3500), cache: "no-store" }
    : { signal: AbortSignal.timeout(3500), next: { revalidate: 300 } };

  const [ecbRes, erRes] = await Promise.allSettled([
    fetch("https://api.frankfurter.dev/v1/latest?base=INR", fetchOpts),
    fetch("https://open.er-api.com/v6/latest/INR", fetchOpts),
  ]);

  let ecbRates: Record<string, number> | null = null;
  let ecbAsOf: string | undefined;
  if (ecbRes.status === "fulfilled" && ecbRes.value.ok) {
    try {
      const json = await ecbRes.value.json();
      if (json?.rates && typeof json.rates === "object") {
        ecbRates = json.rates as Record<string, number>;
        if (typeof json.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(json.date)) {
          ecbAsOf = `${json.date}T15:00:00.000Z`;
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  let erRates: Record<string, number> | null = null;
  let erAsOf: string | undefined;
  if (erRes.status === "fulfilled" && erRes.value.ok) {
    try {
      const json = await erRes.value.json();
      if (json?.result === "success" && json?.rates) {
        erRates = json.rates as Record<string, number>;
        if (typeof json.time_last_update_unix === "number" && json.time_last_update_unix > 0) {
          erAsOf = new Date(json.time_last_update_unix * 1000).toISOString();
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  let livePairs = 0;
  const rates = CURRENCY_PAIR_CONFIG.map((pair) => {
    const ecbVal = ecbRates?.[pair.short];
    const erVal = erRates?.[pair.short];
    const perInr =
      typeof ecbVal === "number" && ecbVal > 0
        ? ecbVal
        : typeof erVal === "number" && erVal > 0
        ? erVal
        : null;

    if (perInr !== null) {
      livePairs++;
      const inrPrice = roundTo(1 / perInr, 4);
      const change = roundTo(inrPrice - pair.price, 4);
      const change_pct = pair.price > 0 ? roundTo((change / pair.price) * 100, 2) : 0;
      return {
        ...pair,
        price: inrPrice,
        change,
        change_pct,
        quote_source: (typeof ecbVal === "number" && ecbVal > 0 ? "ecb" : "open-er") as string,
      };
    }
    return { ...pair, quote_source: "fallback" };
  });

  const is_fallback = livePairs === 0;
  const source: "live" | "partial" | "fallback" =
    is_fallback ? "fallback" : livePairs >= CURRENCY_PAIR_CONFIG.length ? "live" : "partial";

  const provider =
    ecbRates && erRates
      ? "ECB (Frankfurter) + Open ER"
      : ecbRates
      ? "European Central Bank (Frankfurter)"
      : erRates
      ? "Open Exchange Rates"
      : "Baseline Snapshot (24 Dec 2026)";

  return {
    rates,
    source,
    is_fallback,
    provider,
    delay_note: is_fallback
      ? "Fallback FX — Live Feed Unavailable"
      : "Official ECB & Reference Daily Cross-Rates",
    // CRITICAL: never assign Date.now() to fallback rates
    as_of: is_fallback ? BASELINE_DATA_AS_OF : erAsOf || ecbAsOf || BASELINE_DATA_AS_OF,
    updated_at: is_fallback ? BASELINE_DATA_AS_OF : new Date().toISOString(),
  };
}

function parseMfDateToMs(dateStr: string): number {
  const parts = dateStr.trim().split("-");
  if (parts.length !== 3) return NaN;
  const dd = Number(parts[0]);
  // Support both DD-MM-YYYY (mfapi) and DD-Mon-YYYY (AMFI NAVAll.txt)
  const monMap: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  const mm = /^\d+$/.test(parts[1]) ? Number(parts[1]) - 1 : monMap[parts[1].toLowerCase()];
  const yyyy = Number(parts[2]);
  if (!Number.isFinite(dd) || mm === undefined || !Number.isFinite(yyyy)) return NaN;
  return Date.UTC(yyyy, mm, dd);
}

function computeCagrFromHistory(
  rows: Array<{ date: string; nav: string }>,
  latestNav: number,
  latestDateMs: number,
  yearsBack: number
): number | null {
  const targetMs = latestDateMs - yearsBack * 365 * 86400_000;
  let bestNav: number | null = null;
  let bestDiff = Infinity;
  for (const r of rows) {
    const t = parseMfDateToMs(r.date);
    if (Number.isNaN(t)) continue;
    const diff = Math.abs(t - targetMs);
    if (diff < bestDiff && diff < 25 * 86400_000) {
      const parsed = parseFloat(r.nav);
      if (Number.isFinite(parsed) && parsed > 0) {
        bestDiff = diff;
        bestNav = parsed;
      }
    }
  }
  if (!bestNav || bestNav <= 0) return null;
  return roundTo((Math.pow(latestNav / bestNav, 1 / yearsBack) - 1) * 100, 1);
}

function formatAmfiDateToDdmmyyyy(rawDate: string): string {
  const t = parseMfDateToMs(rawDate);
  if (Number.isNaN(t)) return rawDate;
  const d = new Date(t);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${dd}-${mm}-${d.getUTCFullYear()}`;
}

export async function getLiveTopFundsEnvelope(fresh = false) {
  const targetCodes = new Set(DEFAULT_TOP_FUNDS.map((f) => f.code));
  const amfiMap = new Map<
    string,
    { nav: number; nav_date: string; name: string; isin: string; amc: string }
  >();

  // Primary: Official AMFI India NAVAll feed (1 single authoritative HTTP call)
  try {
    const amfiRes = await fetch(
      "https://portal.amfiindia.com/spages/NAVAll.txt",
      fresh
        ? { signal: AbortSignal.timeout(4500), cache: "no-store" }
        : { signal: AbortSignal.timeout(4500), next: { revalidate: 1800 } }
    );
    if (amfiRes.ok) {
      const text = await amfiRes.text();
      let currentAmc = "";
      for (const line of text.split(/\r?\n/)) {
        const parts = line.split(";");
        if (parts.length >= 8) {
          const code = parts[0].trim();
          if (!targetCodes.has(code)) continue;
          const nav = parseFloat(parts[6].trim());
          if (!Number.isFinite(nav) || nav <= 0) continue;
          amfiMap.set(code, {
            nav,
            nav_date: formatAmfiDateToDdmmyyyy(parts[7].trim()),
            name: parts[3].trim(),
            isin: parts[1].trim(),
            amc: currentAmc,
          });
        } else if (line.trim() && !line.startsWith("Scheme Code") && !line.includes("Schemes(")) {
          currentAmc = line.trim();
        }
      }
    }
  } catch {
    // Fallback to mfapi.in below if AMFI portal is unreachable
  }

  let mfapiFallbackCount = 0;
  const startDate = new Date(Date.now() - 14 * 86400_000).toISOString().slice(0, 10);

  const funds: MutualFundItem[] = await mapWithConcurrency(DEFAULT_TOP_FUNDS, 10, async (master) => {
    const official = amfiMap.get(master.code);
    // Reject any identity mismatch via ISIN check if both exist
    if (official && (!master.isin || !official.isin || official.isin === master.isin)) {
      const prevBaseline = master.nav;
      const change = official.nav_date !== master.nav_date ? roundTo(official.nav - prevBaseline, 2) : master.change;
      const change_pct =
        official.nav_date !== master.nav_date && prevBaseline > 0
          ? roundTo((change / prevBaseline) * 100, 2)
          : master.change_pct;
      return {
        ...master,
        name: official.name || master.name,
        amc: official.amc || master.amc,
        nav: official.nav,
        change,
        change_pct,
        nav_date: official.nav_date,
        nav_source: "live" as const,
      };
    }

    // Secondary: mfapi.in (only if AMFI NAVAll missed this code)
    try {
      const res = await fetch(
        `https://api.mfapi.in/mf/${master.code}?startDate=${startDate}`,
        fresh
          ? { signal: AbortSignal.timeout(3000), cache: "no-store" }
          : { signal: AbortSignal.timeout(3000), next: { revalidate: 1800 } }
      );
      if (res.ok) {
        const json = await res.json();
        const isinGrowth = json?.meta?.isin_growth;
        if (!master.isin || !isinGrowth || master.isin === isinGrowth) {
          const rows = json?.data;
          if (Array.isArray(rows) && rows.length > 0) {
            const currentNav = parseFloat(rows[0].nav);
            const prevNav = rows.length > 1 ? parseFloat(rows[1].nav) : currentNav;
            if (Number.isFinite(currentNav) && currentNav > 0) {
              mfapiFallbackCount++;
              const change = roundTo(currentNav - prevNav, 2);
              const change_pct = prevNav > 0 ? roundTo((change / prevNav) * 100, 2) : 0;
              return {
                ...master,
                nav: currentNav,
                change,
                change_pct,
                nav_date: typeof rows[0].date === "string" ? rows[0].date : master.nav_date,
                nav_source: "live" as const,
              };
            }
          }
        }
      }
    } catch {
      // Fall back cleanly to master baseline
    }

    return { ...master, nav_source: "fallback" as const };
  });

  const liveCount = funds.filter((f) => f.nav_source === "live").length;
  const is_fallback = liveCount === 0;
  const source: "live" | "partial" | "fallback" =
    is_fallback ? "fallback" : liveCount >= funds.length ? "live" : "partial";
  const latestNavDate = funds.find((f) => f.nav_source === "live")?.nav_date || funds[0]?.nav_date;
  const latestMs = latestNavDate ? parseMfDateToMs(latestNavDate) : NaN;
  const as_of =
    !is_fallback && !Number.isNaN(latestMs) ? new Date(latestMs).toISOString() : BASELINE_DATA_AS_OF;

  return {
    funds,
    source,
    is_fallback,
    provider:
      amfiMap.size > 0
        ? "AMFI India (portal.amfiindia.com)"
        : mfapiFallbackCount > 0
        ? "AMFI Mirror (api.mfapi.in)"
        : "Baseline Snapshot (24 Dec 2026)",
    delay_note: is_fallback
      ? "Fallback NAV Baseline — AMFI Feed Unavailable"
      : `AMFI Official EOD NAV (${latestNavDate || "Latest"})`,
    as_of,
    updated_at: is_fallback ? BASELINE_DATA_AS_OF : new Date().toISOString(),
  };
}

export async function getLiveTopFunds(fresh = false): Promise<MutualFundItem[]> {
  const envelope = await getLiveTopFundsEnvelope(fresh);
  return envelope.funds;
}
}

export async function getFundHistoryDetail(code: string) {
  const master = DEFAULT_TOP_FUNDS.find((f) => f.code === code) ?? null;

  try {
    const res = await fetch(`https://api.mfapi.in/mf/${encodeURIComponent(code)}`, {
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const meta = json?.meta ?? {};
      const rows = Array.isArray(json?.data) ? json.data : [];

      // Guard against code -> scheme mismatch
      const isinMatches =
        !master?.isin || !meta.isin_growth || master.isin === String(meta.isin_growth).trim();
      if (!isinMatches) {
        throw new Error("AMFI ISIN mismatch for scheme " + code);
      }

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
      const nav = latest ? parseFloat(latest.nav) : master?.nav ?? 0;
      const prevNav = prev ? parseFloat(prev.nav) : nav;
      const navDate = typeof latest?.date === "string" ? latest.date : master?.nav_date;
      const latestMs = navDate ? parseMfDateToMs(navDate) : NaN;

      const return1y = !Number.isNaN(latestMs)
        ? computeCagrFromHistory(rows, nav, latestMs, 1)
        : master?.return_1y ?? null;
      const return3y = !Number.isNaN(latestMs)
        ? computeCagrFromHistory(rows, nav, latestMs, 3)
        : master?.return_3y ?? null;

      const change = roundTo(nav - prevNav, 2);
      const change_pct = prevNav > 0 ? roundTo((change / prevNav) * 100, 2) : 0;
      const hasLiveRow = Boolean(latest && Number.isFinite(parseFloat(latest.nav)));

      return {
        fund: {
          code,
          isin: master?.isin || meta.isin_growth || undefined,
          amc: master?.amc || meta.fund_house || undefined,
          fund_house: master?.amc || meta.fund_house || "AMFI Registered AMC",
          name: master?.name || meta.scheme_name || `Scheme ${code}`,
          category: master?.category || meta.scheme_category || "Mutual Fund",
          aum: master?.aum || "N/A",
          return_1y: return1y ?? master?.return_1y ?? null,
          return_3y: return3y ?? master?.return_3y ?? null,
          nav,
          change,
          change_pct,
          nav_date: navDate,
          nav_source: hasLiveRow ? ("live" as const) : ("fallback" as const),
        },
        scheme_meta: {
          fund_house: master?.amc || meta.fund_house || "AMFI Registered AMC",
          scheme_type: meta.scheme_type || "Open Ended",
          scheme_category: master?.category || meta.scheme_category || "Mutual Fund",
          isin_growth: master?.isin || meta.isin_growth || null,
        },
        history,
        source: hasLiveRow ? "AMFI / mfapi.in (EOD)" : "Baseline Snapshot (AMFI feed unavailable)",
        is_fallback: !hasLiveRow,
        as_of: !Number.isNaN(latestMs) ? new Date(latestMs).toISOString() : BASELINE_DATA_AS_OF,
      };
    }
  } catch {
    // Fall back gracefully to verified master record
  }

  return {
    fund: master
      ? { ...master, nav_source: "fallback" as const }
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
      fund_house: master?.amc || master?.fund_house || "AMFI Registered AMC",
      scheme_type: "Open Ended",
      scheme_category: master?.category || "Mutual Fund",
      isin_growth: master?.isin || null,
    },
    history: [],
    source: "Baseline Snapshot (AMFI feed unavailable)",
    is_fallback: true,
    as_of: BASELINE_DATA_AS_OF,
  };
}
