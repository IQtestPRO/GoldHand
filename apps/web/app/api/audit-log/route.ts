import { NextResponse } from "next/server";

import { listAuditLog } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    logs: listAuditLog()
  });
}
