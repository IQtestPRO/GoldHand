import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { getMarketCandlesSnapshot } from "@/lib/server/market";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol") ?? undefined;
  const interval = searchParams.get("interval") ?? "15m";
  const limit = Number(searchParams.get("limit") ?? 48);

  try {
    const snapshot = await getMarketCandlesSnapshot({ environment, symbol, interval, limit });
    return NextResponse.json(snapshot);
  } catch (error) {
    return NextResponse.json(
      {
        detail: error instanceof Error ? error.message : "Falha ao carregar os candles ao vivo."
      },
      { status: 502 }
    );
  }
}
