import type { EnvironmentMode } from "@gold-hand/shared";

import { getKlines, getTickerPrice } from "@/lib/server/binance";
import { appendDecisionJournal, consecutiveWaitCount, listDecisionJournal } from "@/lib/server/bot/decision-journal";
import { buildMarketFeatures } from "@/lib/server/bot/feature-engine";
import { buildCommittee, type LiveCommitteeVote } from "@/lib/server/bot/committee-engine";
import { applyRiskPolicy } from "@/lib/server/bot/risk-engine";
import { buildRawSignalPlan, directionalScores } from "@/lib/server/bot/signal-engine";
import { candlesNeededForSevenDays, marketFreshness, normalizeKlines, toNumber } from "@/lib/server/bot/market-primitives";
import { refreshStudyMemory, type StudyMemorySnapshot } from "@/lib/server/study-memory";
import { recordAuditEvent } from "@/lib/server/platform-state";
import type { DecisionTrailItem } from "@/lib/server/bot/types";

const DEFAULT_EXECUTION_SYMBOL = process.env.DEFAULT_TRADING_SYMBOL ?? "PAXGUSDT";
const DEFAULT_REFERENCE_LABEL = "XAU/USD";
const WAIT_LIMIT = 3;

export type { LiveCommitteeVote };

export type MarketSignalSnapshot = {
  referenceLabel: string;
  executionSymbol: string;
  marketSource: "DEMO" | "REAL";
  interval: string;
  currentPrice: number;
  changePercent: number;
  marketStatus: string;
  regime: string;
  action: "LONG" | "SHORT" | "HOLD";
  confidence: number;
  entryPrice: number;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLoss: number;
  takeProfit: number;
  riskReward: number;
  invalidation: string;
  thesis: string;
  tacticalPlan: string;
  caution: string;
  updatedAt: string;
  analysisMode: "on_demand" | "continuous";
  analysisHeartbeatAt: string;
  marketDataAgeSeconds: number;
  chartRealtimeVerified: boolean;
  chartStatusLabel: string;
  riskApproval: "approved" | "watch" | "blocked";
  executionReady: boolean;
  riskSummary: string;
  waitStreak: number;
  waitLimit: number;
  waitOverrideActive: boolean;
  waitOverrideReason: string | null;
  decisionTrail: DecisionTrailItem[];
  study: StudyMemorySnapshot;
  committee: LiveCommitteeVote[];
};

async function fetchKlinesWithFallback(symbol: string, interval: string, limit: number, environment: EnvironmentMode) {
  try {
    return {
      candles: normalizeKlines(await getKlines(symbol, interval, limit, environment)),
      marketSource: environment
    };
  } catch {
    const fallbackEnvironment: EnvironmentMode = environment === "DEMO" ? "REAL" : "DEMO";
    return {
      candles: normalizeKlines(await getKlines(symbol, interval, limit, fallbackEnvironment)),
      marketSource: fallbackEnvironment
    };
  }
}

async function fetchPriceWithFallback(symbol: string, environment: EnvironmentMode) {
  try {
    const ticker = (await getTickerPrice(symbol, environment)) as { price?: string | number };
    return {
      price: toNumber(ticker.price),
      marketSource: environment
    };
  } catch {
    const fallbackEnvironment: EnvironmentMode = environment === "DEMO" ? "REAL" : "DEMO";
    const ticker = (await getTickerPrice(symbol, fallbackEnvironment)) as { price?: string | number };
    return {
      price: toNumber(ticker.price),
      marketSource: fallbackEnvironment
    };
  }
}

export async function getMarketCandlesSnapshot({
  environment = "DEMO",
  symbol = DEFAULT_EXECUTION_SYMBOL,
  interval = "15m",
  limit = 48
}: {
  environment?: EnvironmentMode;
  symbol?: string;
  interval?: string;
  limit?: number;
}) {
  const result = await fetchKlinesWithFallback(symbol, interval, limit, environment);
  return {
    executionSymbol: symbol,
    marketSource: result.marketSource,
    interval,
    candles: result.candles
  };
}

export async function getLatestSignalSnapshot({
  environment = "DEMO",
  symbol = DEFAULT_EXECUTION_SYMBOL,
  interval = "15m"
}: {
  environment?: EnvironmentMode;
  symbol?: string;
  interval?: string;
} = {}): Promise<MarketSignalSnapshot> {
  const lookbackLimit = candlesNeededForSevenDays(interval);

  const [{ candles, marketSource }, priceResult] = await Promise.all([
    fetchKlinesWithFallback(symbol, interval, lookbackLimit, environment),
    fetchPriceWithFallback(symbol, environment)
  ]);

  if (!candles.length) {
    throw new Error("Nao foi possivel carregar candles do mercado agora.");
  }

  const currentPrice = priceResult.price || candles.at(-1)?.close || 0;
  const features = buildMarketFeatures({
    candles,
    currentPrice,
    interval
  });

  const rawSignal = buildRawSignalPlan(features);

  const studyResult = await refreshStudyMemory({
    context: {
      environment,
      interval,
      action: rawSignal.action,
      confidence: rawSignal.confidence,
      entryPrice: rawSignal.entryPrice,
      stopLoss: rawSignal.stopLoss,
      takeProfit: rawSignal.takeProfit,
      regime: features.regime,
      marketStatus: features.marketStatus,
      changePercent: features.changePercent,
      updatedAt: features.updatedAt,
      referenceLabel: DEFAULT_REFERENCE_LABEL,
      executionSymbol: symbol
    },
    candles
  });

  const freshness = marketFreshness(interval, features.updatedAt);
  const baseRiskDecision = applyRiskPolicy({
    environment,
    signal: rawSignal,
    features,
    study: studyResult.study,
    adaptedAction: studyResult.adaptedAction,
    adaptedConfidence: studyResult.adaptedConfidence,
    freshness
  });

  const previousWaitStreak = consecutiveWaitCount({ environment, symbol, interval });
  let riskDecision = baseRiskDecision;
  let finalPlan = rawSignal;
  let waitStreak = riskDecision.action === "HOLD" ? previousWaitStreak + 1 : 0;
  let waitOverrideActive = false;
  let waitOverrideReason: string | null = null;

  if (riskDecision.action === "HOLD" && previousWaitStreak >= WAIT_LIMIT - 1) {
    const scores = directionalScores(features);
    const forcedAction = scores.preferredAction;
    const forcedPlan = buildRawSignalPlan(features, forcedAction);
    waitOverrideActive = true;
    waitOverrideReason = `Regra anti-WAIT acionada apos ${WAIT_LIMIT} velas sem entrada. O bot escolheu ${forcedAction === "LONG" ? "BUY" : "SELL"} pelo maior score direcional.`;
    waitStreak = 0;
    finalPlan = forcedPlan;
    riskDecision = {
      action: forcedAction,
      confidence: Math.max(baseRiskDecision.confidence, scores.preferredScore, 58),
      approval: baseRiskDecision.approval === "approved" ? "approved" : "watch",
      executionReady: environment === "DEMO" && freshness.chartRealtimeVerified,
      summary: waitOverrideReason,
      guardrails: [...baseRiskDecision.guardrails, "Regra anti-WAIT acionada para evitar espera infinita no XAU/USD."]
    };
  }

  const memoryVetoed = riskDecision.action === "HOLD" && rawSignal.action !== "HOLD";

  const finalThesis = waitOverrideActive
    ? `${finalPlan.thesis} ${waitOverrideReason}`
    : memoryVetoed
      ? `${rawSignal.thesis} O motor de memoria e risco preferiu preservar capital em vez de forcar o trade.`
      : `${rawSignal.thesis} A resposta final passou por filtro de memoria, risco e monitoramento antes de chegar na mesa.`;

  const finalTacticalPlan = waitOverrideActive
    ? `${finalPlan.tacticalPlan} A quebra de WAIT escolheu o lado com maior score para nao deixar o bot travado em espera.`
    : memoryVetoed
      ? "Esperar novo gatilho ou recuo melhor. A mesa identificou contexto, mas nao liberou entrada agora."
      : `${rawSignal.tacticalPlan} O bot comparou o contexto atual com padroes anteriores e so liberou a leitura final depois do crivo de risco.`;

  const finalCaution = waitOverrideActive
    ? `${finalPlan.caution} O lado foi escolhido pela regra anti-WAIT, entao o ideal e confirmar o gatilho antes de executar.`
    : memoryVetoed
      ? "Quando a memoria e o risco seguram a entrada, a prioridade vira proteger a consistencia da mesa."
      : `${rawSignal.caution} O aprendizado ajusta a opiniao, mas nao executa nada sem passar pelos guardrails.`;

  const committee = buildCommittee({
    action: riskDecision.action,
    confidence: riskDecision.confidence,
    regime: features.regime,
    changePercent: features.changePercent,
    riskReward: finalPlan.riskReward,
    marketStatus: features.marketStatus,
    riskSummary: riskDecision.summary
  });

  const appended = appendDecisionJournal({
    createdAt: features.updatedAt,
    environment,
    symbol,
    interval,
    marketSource: priceResult.marketSource === marketSource ? marketSource : environment,
    action: riskDecision.action,
    confidence: riskDecision.confidence,
    approval: riskDecision.approval,
    executionReady: riskDecision.executionReady,
    chartRealtimeVerified: freshness.chartRealtimeVerified,
    chartStatusLabel: freshness.chartStatusLabel,
    marketDataAgeSeconds: freshness.marketDataAgeSeconds,
    marketStatus: features.marketStatus,
    regime: features.regime,
    riskReward: finalPlan.riskReward,
    memoryLevel: studyResult.study.memoryLevel,
    currentPatternWinRate: studyResult.study.currentPatternWinRate,
    overallWinRate: studyResult.study.overallWinRate,
    waitStreak,
    waitLimit: WAIT_LIMIT,
    waitOverrideActive,
    waitOverrideReason
  });

  if (appended && waitOverrideActive && waitOverrideReason) {
    recordAuditEvent({
      category: "bot",
      environment,
      detail: `${DEFAULT_REFERENCE_LABEL}: ${waitOverrideReason}`,
      actor: "bot"
    });
    console.info(JSON.stringify({
      event: "wait_override_triggered",
      environment,
      symbol: DEFAULT_REFERENCE_LABEL,
      executionSymbol: symbol,
      interval,
      waitLimit: WAIT_LIMIT,
      decidedAction: riskDecision.action,
      confidence: riskDecision.confidence,
      at: new Date().toISOString()
    }));
  }

  const decisionTrail = listDecisionJournal({ environment, symbol, interval, limit: 5 }).map((entry) => ({
    createdAt: entry.createdAt,
    action: entry.action,
    confidence: entry.confidence,
    waitStreak: entry.waitStreak,
    waitOverrideActive: entry.waitOverrideActive
  }));

  return {
    referenceLabel: DEFAULT_REFERENCE_LABEL,
    executionSymbol: symbol,
    marketSource: priceResult.marketSource === marketSource ? marketSource : environment,
    interval,
    currentPrice: features.currentPrice,
    changePercent: features.changePercent,
    marketStatus: features.marketStatus,
    regime: features.regime,
    action: riskDecision.action,
    confidence: riskDecision.confidence,
    entryPrice: finalPlan.entryPrice,
    entryZoneLow: finalPlan.entryZoneLow,
    entryZoneHigh: finalPlan.entryZoneHigh,
    stopLoss: finalPlan.stopLoss,
    takeProfit: finalPlan.takeProfit,
    riskReward: finalPlan.riskReward,
    invalidation: finalPlan.invalidation,
    thesis: finalThesis,
    tacticalPlan: finalTacticalPlan,
    caution: finalCaution,
    updatedAt: features.updatedAt,
    analysisMode: "on_demand",
    analysisHeartbeatAt: new Date().toISOString(),
    marketDataAgeSeconds: freshness.marketDataAgeSeconds,
    chartRealtimeVerified: freshness.chartRealtimeVerified,
    chartStatusLabel: freshness.chartStatusLabel,
    riskApproval: riskDecision.approval,
    executionReady: riskDecision.executionReady,
    riskSummary: riskDecision.summary,
    waitStreak,
    waitLimit: WAIT_LIMIT,
    waitOverrideActive,
    waitOverrideReason,
    decisionTrail,
    study: studyResult.study,
    committee
  };
}
