import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { getLatestSignalSnapshot } from "@/lib/server/market";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol") ?? undefined;
  const interval = searchParams.get("interval") ?? "15m";

  try {
    const market = await getLatestSignalSnapshot({ environment, symbol, interval });
    return NextResponse.json({ market });
  } catch (error) {
    return NextResponse.json(
      {
        detail: error instanceof Error ? error.message : "Falha ao carregar o mercado ao vivo."
      },
      { status: 502 }
    );
  }
}
