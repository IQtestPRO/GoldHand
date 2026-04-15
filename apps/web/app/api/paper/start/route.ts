import { NextResponse } from "next/server";

import { startPaperEngine } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function POST() {
  const environment = startPaperEngine();
  return NextResponse.json({
    status: "ok",
    message: "Motor paper iniciado.",
    environment
  });
}
