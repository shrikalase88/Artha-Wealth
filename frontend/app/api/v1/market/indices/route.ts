import { NextResponse } from "next/server";
import { EDGE_CACHE_HEADERS, getLiveMarketSummary } from "@/lib/market-server";

export async function GET() {
  const summary = await getLiveMarketSummary("india");
  const indices = Array.isArray((summary as { indices?: Array<{ short?: string }> }).indices)
    ? (summary as { indices: Array<{ short?: string }> }).indices.filter(
        (idx) => idx.short === "NIFTY 50" || idx.short === "SENSEX"
      )
    : [];
  return NextResponse.json(indices, { headers: EDGE_CACHE_HEADERS });
}
