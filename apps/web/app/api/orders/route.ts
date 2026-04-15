import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { BinanceAdapterError, getOpenOrders } from "@/lib/server/binance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol") ?? undefined;

  try {
    const orders = await getOpenOrders(environment, symbol);
    return NextResponse.json({ orders, environment, symbol: symbol ?? null });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao carregar ordens." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
