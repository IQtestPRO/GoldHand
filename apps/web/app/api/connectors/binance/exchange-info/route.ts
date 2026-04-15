import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { BinanceAdapterError, getEnvironmentDiagnostics, getExchangeInfo } from "@/lib/server/binance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol") ?? undefined;

  try {
    const diagnostics = getEnvironmentDiagnostics(environment);
    const exchangeInfo = await getExchangeInfo(environment, symbol);
    return NextResponse.json({ diagnostics, exchangeInfo });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao consultar exchange info Binance." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
