import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { BinanceAdapterError, getAccountSnapshot, getEnvironmentDiagnostics } from "@/lib/server/binance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";

  try {
    const diagnostics = getEnvironmentDiagnostics(environment);
    const account = await getAccountSnapshot(environment);
    return NextResponse.json({ diagnostics, account });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao consultar conta Binance." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
