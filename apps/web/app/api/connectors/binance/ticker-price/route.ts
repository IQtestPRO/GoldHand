import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { BinanceAdapterError, getEnvironmentDiagnostics, getTickerPrice } from "@/lib/server/binance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol") ?? process.env.DEFAULT_TRADING_SYMBOL ?? "PAXGUSDT";

  try {
    const diagnostics = getEnvironmentDiagnostics(environment);
    const ticker = await getTickerPrice(symbol, environment);
    return NextResponse.json({ diagnostics, ticker });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao consultar ticker Binance." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
