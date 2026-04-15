import { NextResponse } from "next/server";

import { switchEnvironment } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { target_environment: "DEMO" | "REAL"; acknowledged_real_risk?: boolean };
    const environment = switchEnvironment(body.target_environment, Boolean(body.acknowledged_real_risk));
    return NextResponse.json({
      status: "ok",
      message: `Ambiente alterado para ${body.target_environment}.`,
      environment
    });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof Error ? error.message : "Falha ao trocar ambiente." },
      { status: 400 }
    );
  }
}
