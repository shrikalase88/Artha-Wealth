import { NextResponse } from "next/server";
import { EDGE_CACHE_HEADERS, getLiveCurrencyRates } from "@/lib/market-server";

export async function GET() {
  const rates = await getLiveCurrencyRates();
  return NextResponse.json(rates, { headers: EDGE_CACHE_HEADERS });
}
