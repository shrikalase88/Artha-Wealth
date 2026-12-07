import { NextRequest, NextResponse } from "next/server";
import { getCacheHeaders, getLiveCurrencyRates } from "@/lib/market-server";

export async function GET(request: NextRequest) {
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const rates = await getLiveCurrencyRates(fresh);
  return NextResponse.json(rates, { headers: getCacheHeaders(fresh) });
}
