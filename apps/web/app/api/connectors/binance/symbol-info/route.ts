import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { BinanceAdapterError, getEnvironmentDiagnostics, getSymbolInfo } from "@/lib/server/binance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol");

  if (!symbol) {
    return NextResponse.json({ detail: "Informe o parametro symbol." }, { status: 400 });
  }

  try {
    const diagnostics = getEnvironmentDiagnostics(environment);
    const symbolInfo = await getSymbolInfo(symbol, environment);
    return NextResponse.json({ diagnostics, symbolInfo });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao consultar symbol info Binance." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
