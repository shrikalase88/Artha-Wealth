import { NextRequest, NextResponse } from "next/server";
import { getCacheHeaders, getLiveMarketSummary } from "@/lib/market-server";

export async function GET(request: NextRequest) {
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const summary = await getLiveMarketSummary("india", fresh);
  const indices = Array.isArray(summary.indices)
    ? summary.indices.filter((idx) => idx.short === "NIFTY 50" || idx.short === "SENSEX")
    : [];
  return NextResponse.json(indices, { headers: getCacheHeaders(fresh) });
}
