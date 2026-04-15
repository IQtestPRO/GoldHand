import { NextResponse } from "next/server";

import { listConnections, getCurrentEnvironment } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    environment: getCurrentEnvironment(),
    connections: listConnections()
  });
}
