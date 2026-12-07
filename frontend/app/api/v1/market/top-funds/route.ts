import { NextRequest, NextResponse } from "next/server";
import { getCacheHeaders, getLiveTopFunds } from "@/lib/market-server";

export async function GET(request: NextRequest) {
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const funds = await getLiveTopFunds(fresh);
  return NextResponse.json(funds, { headers: getCacheHeaders(fresh) });
}
