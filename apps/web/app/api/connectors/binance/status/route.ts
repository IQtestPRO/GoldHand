import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { getEnvironmentDiagnostics } from "@/lib/server/binance";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const environment = (searchParams.get("environment")?.toUpperCase() as EnvironmentMode | null) ?? "DEMO";
  const expectedKeySuffix = searchParams.get("expected_key_suffix")?.trim();
  const expectedSecretSuffix = searchParams.get("expected_secret_suffix")?.trim();

  const diagnostics = getEnvironmentDiagnostics(environment);

  return NextResponse.json({
    diagnostics,
    secure_checks: {
      api_key_suffix_matches: expectedKeySuffix ? diagnostics.apiKeyHint.endsWith(expectedKeySuffix) : undefined,
      api_secret_suffix_matches: expectedSecretSuffix ? diagnostics.secretHint.endsWith(expectedSecretSuffix) : undefined
    }
  });
}
