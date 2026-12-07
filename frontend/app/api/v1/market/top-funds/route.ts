import { NextResponse } from "next/server";
import { EDGE_CACHE_HEADERS, getLiveTopFunds } from "@/lib/market-server";

export async function GET() {
  const funds = await getLiveTopFunds();
  return NextResponse.json(funds, { headers: EDGE_CACHE_HEADERS });
}
