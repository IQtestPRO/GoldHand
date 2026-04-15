import { NextResponse } from "next/server";

import { getOrchestratorStatus } from "@/lib/server/orchestrator";
import { getCurrentEnvironment } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function GET() {
  const environment = getCurrentEnvironment();
  return NextResponse.json({
    orchestrator: getOrchestratorStatus(environment.current, Boolean(environment.paperRunning), environment.killSwitchArmed)
  });
}
