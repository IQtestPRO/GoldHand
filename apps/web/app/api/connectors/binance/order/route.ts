import { NextResponse } from "next/server";

import type { EnvironmentMode } from "@gold-hand/shared";

import { BinanceAdapterError, cancelOrder, getAccountSnapshot, getEnvironmentDiagnostics, placeOrder } from "@/lib/server/binance";
import { recordAuditEvent, syncConnection } from "@/lib/server/platform-state";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { environment?: EnvironmentMode; order?: Record<string, string | number | boolean | undefined> } | null = null;
  try {
    body = (await request.json()) as { environment?: EnvironmentMode; order?: Record<string, string | number | boolean | undefined> };
    const environment = body.environment ?? "DEMO";
    const diagnostics = getEnvironmentDiagnostics(environment);
    const order = await placeOrder(body.order ?? {}, environment);
    const account = await getAccountSnapshot(environment);
    const currentBalance = account.summary.availableBalance ?? account.summary.walletBalance;
    syncConnection(environment, {
      status: "connected",
      lastMessage: `Ordem ${String(body.order?.side ?? "desconhecida")} enviada em ${String(body.order?.symbol ?? "-")}.`,
      apiKeyHint: diagnostics.apiKeyHint,
      secretHint: diagnostics.secretHint,
      product: diagnostics.product,
      apiKeyDetected: diagnostics.apiKeyDetected,
      apiSecretDetected: diagnostics.apiSecretDetected,
      baseUrl: diagnostics.baseUrl,
      wsUrl: diagnostics.wsUrl,
      accountLabel: account.uid !== undefined ? `Binance Spot ${environment} / UID ${String(account.uid)}` : `Binance Spot ${environment}`,
      currentBalance
    });
    recordAuditEvent({
      category: "execution",
      environment,
      detail: `Ordem ${String(body.order?.side ?? "desconhecida")} enviada em ${String(body.order?.symbol ?? "-")} no ambiente ${environment}.`,
      actor: "operador"
    });
    return NextResponse.json({ diagnostics, order, account });
  } catch (error) {
    if (body?.environment) {
      recordAuditEvent({
        category: "execution",
        environment: body.environment,
        detail: `Falha ao enviar ordem ${String(body.order?.side ?? "desconhecida")} em ${String(body.order?.symbol ?? "-")}.`,
        actor: "sistema"
      });
    }
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao enviar ordem Binance." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}

export async function DELETE(request: Request) {
  let body: { environment?: EnvironmentMode; order?: Record<string, string | number | boolean | undefined> } | null = null;
  try {
    body = (await request.json()) as { environment?: EnvironmentMode; order?: Record<string, string | number | boolean | undefined> };
    const environment = body.environment ?? "DEMO";
    const diagnostics = getEnvironmentDiagnostics(environment);
    const order = await cancelOrder(body.order ?? {}, environment);
    recordAuditEvent({
      category: "execution",
      environment,
      detail: `Ordem cancelada em ${String(body.order?.symbol ?? "-")} no ambiente ${environment}.`,
      actor: "operador"
    });
    return NextResponse.json({ diagnostics, order });
  } catch (error) {
    return NextResponse.json(
      { detail: error instanceof BinanceAdapterError ? error.payload ?? error.message : error instanceof Error ? error.message : "Falha ao cancelar ordem Binance." },
      { status: error instanceof BinanceAdapterError && error.statusCode ? error.statusCode : 502 }
    );
  }
}
