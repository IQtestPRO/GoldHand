import { NextResponse } from "next/server";

import { BinanceAdapterError, testConnection } from "@/lib/server/binance";
import { getCurrentEnvironment, syncConnection } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json()) as { environment?: "DEMO" | "REAL" };
  const environment = body.environment ?? getCurrentEnvironment().current;

  try {
    const result = await testConnection(environment);
    const uid = result.accountSummary?.uid;
    const accountLabel = uid !== undefined && uid !== null
      ? `Binance ${result.product === "futures" ? "Futures" : "Spot"} ${environment} / UID ${String(uid)}`
      : result.product === "futures"
        ? `Binance Futures ${environment}`
        : environment === "DEMO"
          ? "Binance Spot Demo / 10K USD"
          : "Binance Spot Real";

    const balanceSummary = result.accountSummary?.balanceSummary as { availableBalance?: number; walletBalance?: number } | undefined;
    const currentBalance = balanceSummary?.availableBalance ?? balanceSummary?.walletBalance;

    const connection = syncConnection(environment, {
      status: result.status,
      lastMessage: result.message,
      apiKeyHint: result.apiKeyHint,
      secretHint: result.secretHint,
      product: result.product,
      apiKeyDetected: result.apiKeyConfigured,
      apiSecretDetected: result.apiSecretConfigured,
      baseUrl: result.baseUrl,
      wsUrl: result.wsUrl,
      lastServerTime: result.serverTime.serverTimeIso,
      accountLabel,
      currentBalance
    });

    return NextResponse.json({
      result: {
        status: result.status,
        message: result.message,
        auth_ok: result.authOk,
        product: result.product,
        api_key_detected: result.apiKeyConfigured,
        api_secret_detected: result.apiSecretConfigured,
        secret_hint: result.secretHint,
        base_url: result.baseUrl,
        ws_url: result.wsUrl,
        api_key_hint: result.apiKeyHint,
        server_time: {
          serverTime: result.serverTime.serverTime,
          serverTimeIso: result.serverTime.serverTimeIso
        }
      },
      connection,
      environment: getCurrentEnvironment()
    });
  } catch (error) {
    const detail = error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao testar conector Binance.";
    const connection = syncConnection(environment, {
      status: "offline",
      lastMessage: typeof detail === "string" ? detail : JSON.stringify(detail)
    });

    return NextResponse.json(
      {
        detail,
        connection,
        environment: getCurrentEnvironment()
      },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
