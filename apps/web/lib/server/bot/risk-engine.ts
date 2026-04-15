import type { EnvironmentMode, TradeDirection } from "@gold-hand/shared";

import type { MarketFreshness } from "@/lib/server/bot/market-primitives";
import type { MarketFeatures, RawSignalPlan, RiskDecision } from "@/lib/server/bot/types";
import type { StudyMemorySnapshot } from "@/lib/server/study-memory";

function holdDecision(summary: string, guardrails: string[], confidence: number): RiskDecision {
  return {
    action: "HOLD",
    confidence,
    approval: "blocked",
    executionReady: false,
    summary,
    guardrails
  };
}

export function applyRiskPolicy({
  environment,
  signal,
  features,
  study,
  adaptedAction,
  adaptedConfidence,
  freshness
}: {
  environment: EnvironmentMode;
  signal: RawSignalPlan;
  features: MarketFeatures;
  study: StudyMemorySnapshot;
  adaptedAction: TradeDirection;
  adaptedConfidence: number;
  freshness: MarketFreshness;
}): RiskDecision {
  const minConfidence = environment === "REAL" ? 68 : 60;
  const minRiskReward = environment === "REAL" ? 1.9 : 1.7;
  const guardrails: string[] = [];

  if (!freshness.chartRealtimeVerified && freshness.marketDataAgeSeconds > 180) {
    guardrails.push("Feed nao validado como tempo real suficiente para entrada.");
  }

  if (signal.riskReward < minRiskReward) {
    guardrails.push(`Relacao risco x retorno abaixo do minimo (${signal.riskReward}R).`);
  }

  if (adaptedConfidence < minConfidence) {
    guardrails.push(`Confianca abaixo do piso operacional (${adaptedConfidence}%).`);
  }

  if (study.currentPatternSamples >= 6 && study.currentPatternWinRate < 40) {
    guardrails.push("Padrao atual segue fraco na memoria recente.");
  }

  if (features.stretch && adaptedAction !== "HOLD" && adaptedConfidence < minConfidence + 6) {
    guardrails.push("Preco muito esticado para entrar sem recuo melhor.");
  }

  if (adaptedAction === "HOLD") {
    return {
      action: "HOLD",
      confidence: adaptedConfidence,
      approval: guardrails.length ? "blocked" : "watch",
      executionReady: false,
      summary: guardrails.length
        ? "A memoria e os guardrails pediram paciencia nesta leitura."
        : "Sem vantagem estatistica clara agora.",
      guardrails
    };
  }

  if (guardrails.length) {
    return holdDecision("A leitura encontrou contexto, mas os guardrails barraram a entrada por enquanto.", guardrails, adaptedConfidence);
  }

  const summary =
    environment === "REAL"
      ? "Entrada aprovada na analise, mas execucao real continua manual e confirmada separadamente."
      : "Entrada aprovada para mesa demo com a mesma logica de decisao da mesa real.";

  return {
    action: adaptedAction,
    confidence: adaptedConfidence,
    approval: "approved",
    executionReady: environment === "DEMO",
    summary,
    guardrails: ["Risco validado separadamente da memoria e do gerador de sinais."]
  };
}
