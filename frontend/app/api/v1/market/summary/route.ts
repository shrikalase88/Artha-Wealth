import { NextRequest, NextResponse } from "next/server";
import { getCacheHeaders, getLiveMarketSummary } from "@/lib/market-server";

export async function GET(request: NextRequest) {
  const region = (request.nextUrl.searchParams.get("region") || "india").toLowerCase().trim();
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const data = await getLiveMarketSummary(region, fresh);
  return NextResponse.json(data, { headers: getCacheHeaders(fresh) });
}
