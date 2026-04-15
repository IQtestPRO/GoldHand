import { NextResponse } from "next/server";

import { getEnvironmentDiagnostics } from "@/lib/server/binance";
import { getCurrentEnvironment } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    environment: getCurrentEnvironment(),
    connectors: {
      demo: getEnvironmentDiagnostics("DEMO"),
      real: getEnvironmentDiagnostics("REAL")
    },
    timestamp: new Date().toISOString(),
    backend: "next-fallback"
  });
}
