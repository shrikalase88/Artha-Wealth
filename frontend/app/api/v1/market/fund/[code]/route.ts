import { NextRequest, NextResponse } from "next/server";
import { getFundHistoryDetail } from "@/lib/market-server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  if (!/^\d{4,8}$/.test(code)) {
    return NextResponse.json({ error: "Invalid AMFI scheme code" }, { status: 400 });
  }
  const detail = await getFundHistoryDetail(code);
  return NextResponse.json(detail, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600" },
  });
}
