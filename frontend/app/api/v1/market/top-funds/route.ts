import { NextRequest, NextResponse } from "next/server";
import { getCacheHeaders, getLiveTopFundsEnvelope } from "@/lib/market-server";

export async function GET(request: NextRequest) {
  const fresh = request.nextUrl.searchParams.get("fresh") === "1";
  const payload = await getLiveTopFundsEnvelope(fresh);
  return NextResponse.json(payload, { headers: getCacheHeaders(fresh) });
}
