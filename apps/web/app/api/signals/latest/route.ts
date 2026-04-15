import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { getContinuousSignalSnapshot } from "@/lib/server/continuous-analysis";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const symbol = searchParams.get("symbol") ?? undefined;
  const interval = searchParams.get("interval") ?? "15m";

  try {
    const { signal, engine } = await getContinuousSignalSnapshot({ environment, symbol, interval });
    return NextResponse.json({ signal, engine });
  } catch (error) {
    return NextResponse.json(
      {
        detail: error instanceof Error ? error.message : "Falha ao carregar o sinal mais recente."
      },
      { status: 502 }
    );
  }
}
