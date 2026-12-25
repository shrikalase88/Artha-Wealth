export interface WatchlistEntry {
  id: string; // e.g. "fund:122639" or "symbol:RELIANCE.NS"
  kind: "fund" | "symbol";
  code: string;
  name: string;
  category?: string;
  addedAt: string;
  targetValue?: number;
  targetCondition?: "above" | "below";
}

export interface SavedSipPlan {
  id: string;
  name: string;
  mode: "sip" | "lumpsum";
  amount: number;
  returnPct: number;
  years: number;
  stepUpPct: number;
  adjustInflation: boolean;
  maturityValue: number;
  totalInvested: number;
  createdAt: string;
}

export interface PortfolioHolding {
  id: string;
  code: string;
  name: string;
  units: number;
  investedAmount: number;
  purchaseDate: string; // YYYY-MM-DD
}

const KEYS = {
  watchlist: "artha_watchlist_v1",
  sipPlans: "artha_sip_plans_v1",
  holdings: "artha_portfolio_holdings_v1",
  compare: "artha_compare_funds_v1",
} as const;

export const STORAGE_CHANGE_EVENT = "artha:storage-updated";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(STORAGE_CHANGE_EVENT, { detail: key }));
  } catch {
    // Ignore quota/storage errors
  }
}

export function getWatchlist(): WatchlistEntry[] {
  return readJson<WatchlistEntry[]>(KEYS.watchlist, []);
}

export function toggleWatchlistItem(entry: Omit<WatchlistEntry, "addedAt">): {
  items: WatchlistEntry[];
  added: boolean;
} {
  const current = getWatchlist();
  const exists = current.some((i) => i.id === entry.id);
  const next = exists
    ? current.filter((i) => i.id !== entry.id)
    : [{ ...entry, addedAt: new Date().toISOString() }, ...current];
  writeJson(KEYS.watchlist, next);
  return { items: next, added: !exists };
}

export function updateWatchlistAlert(
  id: string,
  targetValue?: number,
  targetCondition?: "above" | "below"
): WatchlistEntry[] {
  const next = getWatchlist().map((item) =>
    item.id === id ? { ...item, targetValue, targetCondition } : item
  );
  writeJson(KEYS.watchlist, next);
  return next;
}

export function removeWatchlistItem(id: string): WatchlistEntry[] {
  const next = getWatchlist().filter((i) => i.id !== id);
  writeJson(KEYS.watchlist, next);
  return next;
}

export function getSavedSipPlans(): SavedSipPlan[] {
  return readJson<SavedSipPlan[]>(KEYS.sipPlans, []);
}

export function saveSipPlan(plan: Omit<SavedSipPlan, "id" | "createdAt">): SavedSipPlan[] {
  const current = getSavedSipPlans();
  const nextItem: SavedSipPlan = {
    ...plan,
    id: `plan_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const next = [nextItem, ...current].slice(0, 20);
  writeJson(KEYS.sipPlans, next);
  return next;
}

export function deleteSipPlan(id: string): SavedSipPlan[] {
  const next = getSavedSipPlans().filter((p) => p.id !== id);
  writeJson(KEYS.sipPlans, next);
  return next;
}

export function getPortfolioHoldings(): PortfolioHolding[] {
  return readJson<PortfolioHolding[]>(KEYS.holdings, []);
}

export function savePortfolioHoldings(holdings: PortfolioHolding[]): void {
  writeJson(KEYS.holdings, holdings);
}

export function getCompareFundCodes(): string[] {
  return readJson<string[]>(KEYS.compare, []);
}

export function toggleCompareFundCode(code: string): {
  codes: string[];
  added: boolean;
  limitReached: boolean;
} {
  const current = getCompareFundCodes();
  if (current.includes(code)) {
    const next = current.filter((c) => c !== code);
    writeJson(KEYS.compare, next);
    return { codes: next, added: false, limitReached: false };
  }
  if (current.length >= 3) {
    return { codes: current, added: false, limitReached: true };
  }
  const next = [...current, code];
  writeJson(KEYS.compare, next);
  return { codes: next, added: true, limitReached: false };
}

/** Computes annualized XIRR (%) using Newton-Raphson over cashflows. */
export function calculateXirr(
  cashflows: Array<{ amount: number; date: Date }>
): number | null {
  if (cashflows.length < 2) return null;
  const hasPos = cashflows.some((c) => c.amount > 0);
  const hasNeg = cashflows.some((c) => c.amount < 0);
  if (!hasPos || !hasNeg) return null;

  const t0 = cashflows[0].date.getTime();
  const days = cashflows.map((c) => (c.date.getTime() - t0) / 86400_000);
  if (days[days.length - 1] <= 0 && days.every((d) => d === 0)) return null;

  let rate = 0.12;
  for (let iter = 0; iter < 50; iter++) {
    let f = 0;
    let df = 0;
    for (let i = 0; i < cashflows.length; i++) {
      const yrs = days[i] / 365;
      const base = 1 + rate;
      if (base <= 0.0001) break;
      const denom = Math.pow(base, yrs);
      f += cashflows[i].amount / denom;
      df -= (yrs * cashflows[i].amount) / (denom * base);
    }
    if (Math.abs(f) < 1e-4) return Math.round(rate * 1000) / 10;
    if (Math.abs(df) < 1e-9) break;
    const next = rate - f / df;
    if (!Number.isFinite(next) || next <= -0.99 || next > 50) break;
    rate = next;
  }
  return null;
}
