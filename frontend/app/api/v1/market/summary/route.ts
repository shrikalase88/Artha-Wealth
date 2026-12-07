import { NextRequest, NextResponse } from "next/server";
import { EDGE_CACHE_HEADERS, getLiveMarketSummary } from "@/lib/market-server";

export async function GET(request: NextRequest) {
  const region = (request.nextUrl.searchParams.get("region") || "india").toLowerCase().trim();
  const data = await getLiveMarketSummary(region);
  return NextResponse.json(data, { headers: EDGE_CACHE_HEADERS });
}
