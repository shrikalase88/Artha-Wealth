import fundMasterData from "./fund-master.json";

export type MarketRegion = "india" | "us" | "europe" | "china" | "japan" | "arab";

export const BASELINE_DATA_AS_OF = "2026-12-24T18:30:00.000Z";
export const BASELINE_MF_DATE = "24-12-2026";

export interface TickerItem {
  symbol: string;
  name: string;
  short: string;
  price: number;
  change: number | null;
  change_pct: number | null;
  day_low?: number;
  day_high?: number;
  quote_source?: "nse" | "yahoo" | "live" | "fallback";
  rate_source?: "ecb" | "open-er" | "live" | "reference" | "fallback";
  as_of?: string;
}

export interface RegionalMarketConfig {
  region: MarketRegion;
  currency: string;
  currency_code: string;
  indices: TickerItem[];
  sectors: TickerItem[];
  stocks: TickerItem[];
}

export interface MutualFundItem {
  code: string;
  isin?: string;
  amc?: string;
  name: string;
  category: string;
  fund_house?: string;
  nav: number;
  change: number;
  change_pct: number;
  return_1y: number;
  return_3y: number;
  aum: string;
  nav_date?: string;
  nav_source?: "live" | "fallback";
}

export function isNavStale(navDate?: string, maxAgeDays = 6): boolean {
  if (!navDate) return true;
  const parts = navDate.split("-");
  if (parts.length !== 3) return false;
  const [dd, mm, yyyy] = parts.map(Number);
  if (!dd || !mm || !yyyy) return false;
  const parsed = Date.UTC(yyyy, mm - 1, dd);
  if (!Number.isFinite(parsed)) return false;
  return (Date.now() - parsed) / 86_400_000 > maxAgeDays;
}

export interface CurrencyConfigItem {
  short: string;
  name: string;
  symbol: string;
  flag: string;
  inrPrice: number;
  change_pct: number | null;
  rate_source?: "live" | "reference" | "fallback";
}

export const REGIONAL_MARKET_CONFIGS: Record<MarketRegion, RegionalMarketConfig> = {
  india: {
    region: "india",
    currency: "₹",
    currency_code: "INR",
    indices: [
      { symbol: "^NSEI", name: "Nifty 50", short: "NIFTY 50", price: 23767.45, change: 142.15, change_pct: 0.6 },
      { symbol: "^BSESN", name: "Sensex", short: "SENSEX", price: 76059.77, change: 412.4, change_pct: 0.55 },
      { symbol: "^NSEBANK", name: "Nifty Bank", short: "BANK NIFTY", price: 51240.1, change: 185.3, change_pct: 0.36 },
    ],
    sectors: [
      { symbol: "^CNXIT", name: "IT & Tech", short: "IT", price: 38450.2, change: 420.5, change_pct: 1.1 },
      { symbol: "^NSEBANK", name: "Banking", short: "BANKING", price: 51240.1, change: 185.3, change_pct: 0.36 },
      { symbol: "^CNXPHARMA", name: "Pharma", short: "PHARMA", price: 19200.4, change: 140.2, change_pct: 0.73 },
      { symbol: "^CNXAUTO", name: "Automobile", short: "AUTO", price: 22150.8, change: -110.4, change_pct: -0.5 },
      { symbol: "^CNXFMCG", name: "FMCG", short: "FMCG", price: 55400.1, change: 210.3, change_pct: 0.38 },
      { symbol: "^CNXENERGY", name: "Energy", short: "ENERGY", price: 39100.5, change: 380.1, change_pct: 0.98 },
      { symbol: "^CNXMETAL", name: "Metals", short: "METAL", price: 8950.6, change: 95.4, change_pct: 1.08 },
      { symbol: "^CNXFIN", name: "Financial Services", short: "FINANCIAL", price: 23400.2, change: 115.6, change_pct: 0.5 },
    ],
    stocks: [
      { symbol: "RELIANCE.NS", name: "Reliance Industries", short: "RELIANCE", price: 2980.5, change: 54.2, change_pct: 1.85 },
      { symbol: "TCS.NS", name: "Tata Consultancy Services", short: "TCS", price: 3850.2, change: -46.8, change_pct: -1.2 },
      { symbol: "HDFCBANK.NS", name: "HDFC Bank", short: "HDFC BANK", price: 1650.8, change: 34.0, change_pct: 2.1 },
      { symbol: "INFY.NS", name: "Infosys", short: "INFOSYS", price: 1520.4, change: -14.6, change_pct: -0.95 },
      { symbol: "ICICIBANK.NS", name: "ICICI Bank", short: "ICICI BANK", price: 1120.6, change: 16.0, change_pct: 1.45 },
      { symbol: "BHARTIARTL.NS", name: "Bharti Airtel", short: "BHARTIARTL", price: 1420.3, change: 22.1, change_pct: 1.58 },
      { symbol: "SBIN.NS", name: "State Bank of India", short: "SBIN", price: 845.5, change: 9.4, change_pct: 1.12 },
      { symbol: "LT.NS", name: "Larsen & Toubro", short: "L&T", price: 3650.0, change: 42.5, change_pct: 1.18 },
      { symbol: "ITC.NS", name: "ITC Limited", short: "ITC", price: 435.2, change: -2.1, change_pct: -0.48 },
      { symbol: "HINDUNILVR.NS", name: "Hindustan Unilever", short: "HINDUNILVR", price: 2450.6, change: 18.2, change_pct: 0.75 },
    ],
  },
  us: {
    region: "us",
    currency: "$",
    currency_code: "USD",
    indices: [
      { symbol: "^GSPC", name: "S&P 500", short: "S&P 500", price: 5464.6, change: 32.4, change_pct: 0.6 },
      { symbol: "^IXIC", name: "Nasdaq Composite", short: "NASDAQ", price: 17689.3, change: 142.1, change_pct: 0.81 },
      { symbol: "^DJI", name: "Dow Jones Industrial", short: "DOW JONES", price: 39150.3, change: 115.8, change_pct: 0.3 },
    ],
    sectors: [
      { symbol: "XLK", name: "Technology", short: "TECH", price: 224.5, change: 2.8, change_pct: 1.26 },
      { symbol: "XLV", name: "Healthcare", short: "HEALTHCARE", price: 145.2, change: 0.85, change_pct: 0.59 },
      { symbol: "XLF", name: "Financials", short: "FINANCIALS", price: 42.8, change: 0.35, change_pct: 0.82 },
      { symbol: "XLY", name: "Consumer Cyclical", short: "CONSUMER", price: 182.4, change: 1.9, change_pct: 1.05 },
      { symbol: "XLE", name: "Energy", short: "ENERGY", price: 89.6, change: -0.45, change_pct: -0.5 },
      { symbol: "XLI", name: "Industrials", short: "INDUSTRIALS", price: 124.1, change: 0.95, change_pct: 0.77 },
    ],
    stocks: [
      { symbol: "AAPL", name: "Apple Inc.", short: "APPLE", price: 224.5, change: 2.8, change_pct: 1.26 },
      { symbol: "MSFT", name: "Microsoft Corp", short: "MICROSOFT", price: 448.2, change: 4.1, change_pct: 0.92 },
      { symbol: "NVDA", name: "NVIDIA Corporation", short: "NVIDIA", price: 122.8, change: 3.4, change_pct: 2.85 },
      { symbol: "GOOGL", name: "Alphabet Inc.", short: "GOOGL", price: 182.4, change: 1.9, change_pct: 1.05 },
      { symbol: "AMZN", name: "Amazon.com Inc.", short: "AMAZON", price: 186.1, change: 2.2, change_pct: 1.2 },
      { symbol: "META", name: "Meta Platforms", short: "META", price: 492.5, change: 7.4, change_pct: 1.52 },
      { symbol: "TSLA", name: "Tesla Inc.", short: "TESLA", price: 218.6, change: 5.8, change_pct: 2.72 },
      { symbol: "BRK-B", name: "Berkshire Hathaway", short: "BERKSHIRE", price: 445.2, change: 2.1, change_pct: 0.47 },
      { symbol: "LLY", name: "Eli Lilly & Co", short: "ELI LILLY", price: 948.1, change: 12.4, change_pct: 1.33 },
      { symbol: "JPM", name: "JPMorgan Chase", short: "JPMORGAN", price: 214.8, change: 1.85, change_pct: 0.87 },
    ],
  },
  europe: {
    region: "europe",
    currency: "€",
    currency_code: "EUR",
    indices: [
      { symbol: "^FTSE", name: "FTSE 100 (UK)", short: "FTSE 100", price: 8245.3, change: 45.2, change_pct: 0.55 },
      { symbol: "^GDAXI", name: "DAX 40 (Germany)", short: "DAX 40", price: 18210.5, change: 112.4, change_pct: 0.62 },
      { symbol: "^FCHI", name: "CAC 40 (France)", short: "CAC 40", price: 7650.8, change: 38.6, change_pct: 0.51 },
    ],
    sectors: [
      { symbol: "EXXT.DE", name: "EU Tech", short: "EU TECH", price: 112.4, change: 1.45, change_pct: 1.31 },
      { symbol: "EXV1.DE", name: "EU Banks", short: "EU BANKS", price: 24.5, change: 0.22, change_pct: 0.91 },
      { symbol: "EXV4.DE", name: "EU Health", short: "EU HEALTH", price: 98.6, change: 0.75, change_pct: 0.77 },
      { symbol: "SHEL.L", name: "EU Energy", short: "EU ENERGY", price: 2845.0, change: 32.0, change_pct: 1.14 },
      { symbol: "MC.PA", name: "EU Luxury", short: "LUXURY", price: 720.4, change: 8.2, change_pct: 1.15 },
      { symbol: "SIE.DE", name: "EU Industrial", short: "INDUSTRIAL", price: 174.5, change: 1.9, change_pct: 1.1 },
    ],
    stocks: [
      { symbol: "ASML.AS", name: "ASML Holding NV", short: "ASML", price: 845.2, change: 14.5, change_pct: 1.74 },
      { symbol: "MC.PA", name: "LVMH Moët Hennessy", short: "LVMH", price: 720.4, change: 8.2, change_pct: 1.15 },
      { symbol: "SAP.DE", name: "SAP SE", short: "SAP", price: 195.8, change: 2.4, change_pct: 1.24 },
      { symbol: "SHEL.L", name: "Shell PLC", short: "SHELL", price: 2845.0, change: 32.0, change_pct: 1.14 },
      { symbol: "NVO", name: "Novo Nordisk A/S", short: "NOVO NORDISK", price: 134.2, change: 2.1, change_pct: 1.59 },
      { symbol: "NESN.SW", name: "Nestlé S.A.", short: "NESTLE", price: 92.4, change: 0.85, change_pct: 0.93 },
      { symbol: "AZN.L", name: "AstraZeneca PLC", short: "ASTRAZENECA", price: 12450.0, change: 140.0, change_pct: 1.14 },
      { symbol: "TTE.PA", name: "TotalEnergies SE", short: "TOTALENERGIES", price: 62.8, change: 0.75, change_pct: 1.21 },
      { symbol: "SIE.DE", name: "Siemens AG", short: "SIEMENS", price: 174.5, change: 1.9, change_pct: 1.1 },
      { symbol: "HSBA.L", name: "HSBC Holdings PLC", short: "HSBC", price: 684.2, change: 5.4, change_pct: 0.8 },
    ],
  },
  china: {
    region: "china",
    currency: "HK$",
    currency_code: "HKD",
    indices: [
      { symbol: "^HSI", name: "Hang Seng Index", short: "HANG SENG", price: 17850.4, change: 185.2, change_pct: 1.05 },
      { symbol: "000001.SS", name: "Shanghai Composite", short: "SHANGHAI", price: 2980.6, change: 18.4, change_pct: 0.62 },
      { symbol: "399300.SZ", name: "CSI 300 Index", short: "CSI 300", price: 3480.2, change: 26.5, change_pct: 0.77 },
    ],
    sectors: [
      { symbol: "3690.HK", name: "China Consumer", short: "CONSUMER", price: 124.6, change: 2.9, change_pct: 2.38 },
      { symbol: "0700.HK", name: "China Tech", short: "TECH", price: 382.4, change: 6.8, change_pct: 1.81 },
      { symbol: "1211.HK", name: "China EV & Auto", short: "EV AUTO", price: 242.8, change: 4.5, change_pct: 1.89 },
      { symbol: "1398.HK", name: "China Banking", short: "BANKING", price: 4.55, change: 0.05, change_pct: 1.11 },
      { symbol: "2318.HK", name: "China Insurance", short: "INSURANCE", price: 36.8, change: 0.6, change_pct: 1.66 },
      { symbol: "9988.HK", name: "E-Commerce", short: "E-COMMERCE", price: 78.5, change: 1.4, change_pct: 1.82 },
    ],
    stocks: [
      { symbol: "0700.HK", name: "Tencent Holdings", short: "TENCENT", price: 382.4, change: 6.8, change_pct: 1.81 },
      { symbol: "9988.HK", name: "Alibaba Group", short: "ALIBABA", price: 78.5, change: 1.4, change_pct: 1.82 },
      { symbol: "3690.HK", name: "Meituan", short: "MEITUAN", price: 124.6, change: 2.9, change_pct: 2.38 },
      { symbol: "1211.HK", name: "BYD Company", short: "BYD", price: 242.8, change: 4.5, change_pct: 1.89 },
      { symbol: "9888.HK", name: "Baidu Inc", short: "BAIDU", price: 89.2, change: 1.8, change_pct: 2.06 },
      { symbol: "9618.HK", name: "JD.com Inc", short: "JD.COM", price: 108.4, change: 2.1, change_pct: 1.98 },
      { symbol: "9999.HK", name: "NetEase Inc", short: "NETEASE", price: 142.5, change: 2.8, change_pct: 2.0 },
      { symbol: "1810.HK", name: "Xiaomi Corp", short: "XIAOMI", price: 17.4, change: 0.35, change_pct: 2.05 },
      { symbol: "1398.HK", name: "ICBC Bank", short: "ICBC", price: 4.55, change: 0.05, change_pct: 1.11 },
      { symbol: "2318.HK", name: "Ping An Insurance", short: "PING AN", price: 36.8, change: 0.6, change_pct: 1.66 },
    ],
  },
  japan: {
    region: "japan",
    currency: "¥",
    currency_code: "JPY",
    indices: [
      { symbol: "^N225", name: "Nikkei 225", short: "NIKKEI 225", price: 38650.2, change: 420.5, change_pct: 1.1 },
      { symbol: "1306.T", name: "TOPIX Core 30", short: "TOPIX 30", price: 2720.4, change: 24.8, change_pct: 0.92 },
      { symbol: "1591.T", name: "JPX-Nikkei 400", short: "JPX 400", price: 24500.1, change: 210.3, change_pct: 0.87 },
    ],
    sectors: [
      { symbol: "7203.T", name: "Automotive", short: "AUTOMOTIVE", price: 3150.0, change: 45.0, change_pct: 1.45 },
      { symbol: "6758.T", name: "Electronics", short: "ELECTRONICS", price: 13850.0, change: 180.0, change_pct: 1.32 },
      { symbol: "8035.T", name: "Semiconductors", short: "SEMICON", price: 28900.0, change: 420.0, change_pct: 1.47 },
      { symbol: "8306.T", name: "Financial Services", short: "FINANCIALS", price: 1620.0, change: 22.0, change_pct: 1.38 },
      { symbol: "9984.T", name: "Telecommunications", short: "TELECOM", price: 9450.0, change: 140.0, change_pct: 1.5 },
      { symbol: "6861.T", name: "Industrial Automation", short: "AUTOMATION", price: 68400.0, change: 850.0, change_pct: 1.26 },
    ],
    stocks: [
      { symbol: "7203.T", name: "Toyota Motor Corp", short: "TOYOTA", price: 3150.0, change: 45.0, change_pct: 1.45 },
      { symbol: "6758.T", name: "Sony Group Corp", short: "SONY", price: 13850.0, change: 180.0, change_pct: 1.32 },
      { symbol: "8306.T", name: "Mitsubishi UFJ Financial", short: "MUFG", price: 1620.0, change: 22.0, change_pct: 1.38 },
      { symbol: "9984.T", name: "SoftBank Group Corp", short: "SOFTBANK", price: 9450.0, change: 140.0, change_pct: 1.5 },
      { symbol: "6861.T", name: "Keyence Corp", short: "KEYENCE", price: 68400.0, change: 850.0, change_pct: 1.26 },
      { symbol: "8035.T", name: "Tokyo Electron Ltd", short: "TOKYO ELECTRON", price: 28900.0, change: 420.0, change_pct: 1.47 },
      { symbol: "9983.T", name: "Fast Retailing (Uniqlo)", short: "FAST RETAILING", price: 43500.0, change: 580.0, change_pct: 1.35 },
      { symbol: "7267.T", name: "Honda Motor Co", short: "HONDA", price: 1680.0, change: 21.0, change_pct: 1.27 },
      { symbol: "4063.T", name: "Shin-Etsu Chemical", short: "SHIN-ETSU", price: 6250.0, change: 85.0, change_pct: 1.38 },
      { symbol: "7974.T", name: "Nintendo Co Ltd", short: "NINTENDO", price: 8150.0, change: 95.0, change_pct: 1.18 },
    ],
  },
  arab: {
    region: "arab",
    currency: "SAR",
    currency_code: "SAR",
    indices: [
      { symbol: "^TASI.SR", name: "Tadawul All Share (Saudi)", short: "TASI SAUDI", price: 11650.4, change: 85.2, change_pct: 0.74 },
      { symbol: "1120.SR", name: "Al Rajhi Banking Index", short: "RAJHI INDEX", price: 84.5, change: 1.1, change_pct: 1.32 },
      { symbol: "2222.SR", name: "Saudi Aramco Index", short: "ARAMCO INDEX", price: 28.15, change: 0.35, change_pct: 1.26 },
    ],
    sectors: [
      { symbol: "2222.SR", name: "Energy & Oil", short: "ENERGY OIL", price: 28.15, change: 0.35, change_pct: 1.26 },
      { symbol: "1120.SR", name: "Banking & Finance", short: "GULF BANKS", price: 84.5, change: 1.1, change_pct: 1.32 },
      { symbol: "2010.SR", name: "Petrochemicals", short: "PETROCHEM", price: 76.4, change: 0.9, change_pct: 1.19 },
      { symbol: "1211.SR", name: "Mining & Metals", short: "MINING", price: 45.2, change: 0.6, change_pct: 1.35 },
      { symbol: "7010.SR", name: "Telecom & Infra", short: "TELECOM", price: 41.2, change: 0.5, change_pct: 1.23 },
      { symbol: "2280.SR", name: "Food & FMCG", short: "FOOD FMCG", price: 58.4, change: 0.7, change_pct: 1.21 },
    ],
    stocks: [
      { symbol: "2222.SR", name: "Saudi Aramco", short: "ARAMCO", price: 28.15, change: 0.35, change_pct: 1.26 },
      { symbol: "1120.SR", name: "Al Rajhi Bank", short: "AL RAJHI", price: 84.5, change: 1.1, change_pct: 1.32 },
      { symbol: "1180.SR", name: "Saudi National Bank (SNB)", short: "SNB BANK", price: 38.2, change: 0.45, change_pct: 1.19 },
      { symbol: "2010.SR", name: "SABIC Petrochemicals", short: "SABIC", price: 76.4, change: 0.9, change_pct: 1.19 },
      { symbol: "7010.SR", name: "STC Saudi Telecom", short: "STC TELECOM", price: 41.2, change: 0.5, change_pct: 1.23 },
      { symbol: "1150.SR", name: "Alinma Bank", short: "ALINMA", price: 34.5, change: 0.4, change_pct: 1.17 },
      { symbol: "1211.SR", name: "Ma'aden Mining Co", short: "MA'ADEN", price: 45.2, change: 0.6, change_pct: 1.35 },
      { symbol: "2280.SR", name: "Almarai Co", short: "ALMARAI", price: 58.4, change: 0.7, change_pct: 1.21 },
      { symbol: "4190.SR", name: "Jarir Marketing Co", short: "JARIR", price: 14.8, change: 0.15, change_pct: 1.02 },
      { symbol: "2380.SR", name: "Petro Rabigh", short: "RABIGH", price: 8.9, change: 0.1, change_pct: 1.14 },
    ],
  },
};

export const FX_SNAPSHOT_AS_OF = BASELINE_DATA_AS_OF;

export const CURRENCY_PAIR_CONFIG: TickerItem[] = [
  { symbol: "USDINR=X", name: "US Dollar", short: "USD", price: 92.8936, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "EURINR=X", name: "Euro", short: "EUR", price: 99.3542, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "GBPINR=X", name: "British Pound", short: "GBP", price: 118.6718, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "JPYINR=X", name: "Japanese Yen", short: "JPY", price: 0.5736, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "AEDINR=X", name: "UAE Dirham", short: "AED", price: 25.3088, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "CADINR=X", name: "Canadian Dollar", short: "CAD", price: 64.6705, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "AUDINR=X", name: "Australian Dollar", short: "AUD", price: 60.5364, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "SGDINR=X", name: "Singapore Dollar", short: "SGD", price: 71.5052, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "CHFINR=X", name: "Swiss Franc", short: "CHF", price: 107.4172, change: null, change_pct: null, rate_source: "fallback" },
  { symbol: "SARINR=X", name: "Saudi Riyal", short: "SAR", price: 24.7716, change: null, change_pct: null, rate_source: "fallback" },
];

export const BASE_CURRENCIES: CurrencyConfigItem[] = [
  { short: "USD", name: "US Dollar", symbol: "$", flag: "🇺🇸", inrPrice: 92.8936, change_pct: null, rate_source: "fallback" },
  { short: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺", inrPrice: 99.3542, change_pct: null, rate_source: "fallback" },
  { short: "GBP", name: "British Pound", symbol: "£", flag: "🇬🇧", inrPrice: 118.6718, change_pct: null, rate_source: "fallback" },
  { short: "INR", name: "Indian Rupee", symbol: "₹", flag: "🇮🇳", inrPrice: 1.0, change_pct: null, rate_source: "reference" },
  { short: "AED", name: "UAE Dirham", symbol: "د.إ", flag: "🇦🇪", inrPrice: 25.3088, change_pct: null, rate_source: "fallback" },
  { short: "JPY", name: "Japanese Yen", symbol: "¥", flag: "🇯🇵", inrPrice: 0.5736, change_pct: null, rate_source: "fallback" },
  { short: "CAD", name: "Canadian Dollar", symbol: "C$", flag: "🇨🇦", inrPrice: 64.6705, change_pct: null, rate_source: "fallback" },
  { short: "AUD", name: "Australian Dollar", symbol: "A$", flag: "🇦🇺", inrPrice: 60.5364, change_pct: null, rate_source: "fallback" },
  { short: "SGD", name: "Singapore Dollar", symbol: "S$", flag: "🇸🇬", inrPrice: 71.5052, change_pct: null, rate_source: "fallback" },
  { short: "CHF", name: "Swiss Franc", symbol: "CHF", flag: "🇨🇭", inrPrice: 107.4172, change_pct: null, rate_source: "fallback" },
  { short: "SAR", name: "Saudi Riyal", symbol: "﷼", flag: "🇸🇦", inrPrice: 24.7716, change_pct: null, rate_source: "fallback" },
];

/** Single authoritative AMFI-verified Mutual Fund master (scheme_code -> ISIN, AMC, official name). */
export const DEFAULT_TOP_FUNDS: MutualFundItem[] = (fundMasterData as MutualFundItem[]).map((f) => ({
  ...f,
  fund_house: f.fund_house || f.amc,
  nav_source: "fallback" as const,
}));

export function calculateSipOutcome(
  principal: number,
  annualReturnPct: number,
  years: number,
  mode: "sip" | "lumpsum" = "sip",
  stepUpPct = 0,
  inflationPct = 0
) {
  const safePrincipal = Math.max(0, principal);
  const safeYears = Math.max(1, years);
  const r = Math.max(0, annualReturnPct) / 100;
  const monthlyRate = r / 12;
  const annualStepUp = Math.max(0, stepUpPct) / 100;

  let totalInvested = 0;
  let maturityValue = 0;

  if (mode === "sip") {
    if (annualStepUp === 0) {
      const months = safeYears * 12;
      totalInvested = safePrincipal * months;
      maturityValue =
        monthlyRate > 0
          ? safePrincipal * (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate))
          : totalInvested;
    } else {
      let currentMonthly = safePrincipal;
      for (let yr = 0; yr < safeYears; yr++) {
        for (let m = 0; m < 12; m++) {
          totalInvested += currentMonthly;
          maturityValue = (maturityValue + currentMonthly) * (1 + monthlyRate);
        }
        currentMonthly *= 1 + annualStepUp;
      }
    }
  } else {
    totalInvested = safePrincipal;
    maturityValue = safePrincipal * Math.pow(1 + r, safeYears);
  }

  const roundedInvested = Math.round(totalInvested);
  const roundedMaturity = Math.round(maturityValue);
  const inflationFactor = inflationPct > 0 ? Math.pow(1 + inflationPct / 100, safeYears) : 1;
  const realMaturityValue = Math.round(maturityValue / inflationFactor);

  return {
    totalInvested: roundedInvested,
    wealthGained: roundedMaturity - roundedInvested,
    maturityValue: roundedMaturity,
    realMaturityValue,
  };
}

export function buildSipProjections(
  principal: number,
  annualReturnPct: number,
  years: number,
  mode: "sip" | "lumpsum" = "sip",
  stepUpPct = 0,
  inflationPct = 0
) {
  const list: Array<{
    year: number;
    invested: number;
    wealthGained: number;
    maturity: number;
    realMaturity: number;
  }> = [];
  const step = years <= 5 ? 1 : years <= 15 ? 2 : 5;
  for (let y = 1; y <= years; y++) {
    if (y === 1 || y === years || y % step === 0) {
      const outcome = calculateSipOutcome(principal, annualReturnPct, y, mode, stepUpPct, inflationPct);
      list.push({
        year: y,
        invested: outcome.totalInvested,
        wealthGained: outcome.wealthGained,
        maturity: outcome.maturityValue,
        realMaturity: outcome.realMaturityValue,
      });
    }
  }
  return list;
}
