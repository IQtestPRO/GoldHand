import { NextResponse } from "next/server";

import { setKillSwitch } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as { enabled?: boolean };
  const environment = setKillSwitch(Boolean(body.enabled));
  return NextResponse.json({
    status: "ok",
    message: body.enabled ? "Kill switch armado." : "Kill switch liberado.",
    environment
  });
}
