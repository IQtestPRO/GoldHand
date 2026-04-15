import type { TradeDirection } from "@gold-hand/shared";

import type { MarketFeatures, RawSignalPlan } from "@/lib/server/bot/types";
import { clamp, round } from "@/lib/server/bot/market-primitives";

export function directionalScores(features: MarketFeatures): {
  buyScore: number;
  sellScore: number;
  preferredAction: "LONG" | "SHORT";
  preferredScore: number;
  scoreGap: number;
} {
  const trendBias = clamp(((features.fastAverage - features.slowAverage) / Math.max(features.slowAverage, 0.0001)) * 4000, -18, 18);
  const momentumBias = clamp(features.momentumPercent * 42, -14, 14);
  const locationBias = clamp((0.5 - features.sessionPosition) * 26, -10, 10);
  const volumeBias = clamp((features.volumePressure - 1) * 8, -6, 6);

  const buyScore = clamp(50 + trendBias + momentumBias + locationBias + volumeBias, 18, 92);
  const sellScore = clamp(50 - trendBias - momentumBias - locationBias - volumeBias, 18, 92);
  const preferredAction = buyScore >= sellScore ? "LONG" : "SHORT";

  return {
    buyScore: Math.round(buyScore),
    sellScore: Math.round(sellScore),
    preferredAction,
    preferredScore: Math.round(Math.max(buyScore, sellScore)),
    scoreGap: Math.abs(Math.round(buyScore - sellScore))
  };
}

function inferAction(features: MarketFeatures): TradeDirection {
  const scores = directionalScores(features);
  const bullishAlignment =
    features.currentPrice > features.fastAverage &&
    features.fastAverage > features.slowAverage &&
    features.momentumPercent > -0.05;

  const bearishAlignment =
    features.currentPrice < features.fastAverage &&
    features.fastAverage < features.slowAverage &&
    features.momentumPercent < 0.05;

  if (bullishAlignment && features.sessionPosition < 0.88 && scores.buyScore >= 58 && scores.scoreGap >= 5) return "LONG";
  if (bearishAlignment && features.sessionPosition > 0.12 && scores.sellScore >= 58 && scores.scoreGap >= 5) return "SHORT";
  return "HOLD";
}

export function buildRawSignalPlan(features: MarketFeatures, forcedAction?: Exclude<TradeDirection, "HOLD">): RawSignalPlan {
  const scores = directionalScores(features);
  const action = forcedAction ?? inferAction(features);
  const directionalBase =
    action === "LONG" ? scores.buyScore : action === "SHORT" ? scores.sellScore : Math.max(scores.buyScore, scores.sellScore) - 6;
  const confidenceBase = action === "HOLD" ? Math.max(52, directionalBase) : Math.max(60, directionalBase);
  const locationBoost = action === "LONG"
    ? Math.max(0, 0.55 - Math.abs(features.sessionPosition - 0.42))
    : action === "SHORT"
      ? Math.max(0, 0.55 - Math.abs(features.sessionPosition - 0.58))
      : 0;
  const confidence = Math.max(
    52,
    Math.min(91, Math.round(confidenceBase + features.trendStrength * 18 + features.momentumStrength * 9 + locationBoost * 8))
  );

  const entryPrice = round(features.currentPrice);
  const zoneOffset = features.atr * 0.22;
  const stopOffset = features.atr * 0.9;
  const targetOffset = features.atr * 1.8;

  const entryZoneLow = action === "SHORT" ? round(entryPrice + features.atr * 0.08) : round(entryPrice - zoneOffset);
  const entryZoneHigh = action === "SHORT" ? round(entryPrice + zoneOffset) : round(entryPrice - features.atr * 0.08);
  const stopLoss = action === "SHORT" ? round(entryPrice + stopOffset) : round(entryPrice - stopOffset);
  const takeProfit = action === "SHORT" ? round(entryPrice - targetOffset) : round(entryPrice + targetOffset);
  const riskReward = round(Math.abs(takeProfit - entryPrice) / Math.max(Math.abs(entryPrice - stopLoss), 0.0001), 2);

  const invalidation =
    action === "LONG"
      ? `Perda da zona ${round(features.sessionLow + features.atr * 0.25)} com fechamento abaixo da media curta.`
      : action === "SHORT"
        ? `Recuperacao acima de ${round(features.sessionHigh - features.atr * 0.25)} com fechamento acima da media curta.`
        : `Aguardar rompimento entre ${round(features.sessionLow)} e ${round(features.sessionHigh)} antes de entrar.`;

  const thesis =
    action === "LONG"
      ? "Compra favorecida em recuo curto enquanto o ouro mantiver estrutura positiva no intraday."
      : action === "SHORT"
        ? "Venda favorecida em repique curto enquanto o preco seguir abaixo da media rapida."
        : "Sem edge forte agora. O melhor movimento e esperar confirmacao antes de entrar.";

  const tacticalPlan =
    action === "LONG"
      ? "Esperar o preco respirar ate a zona ideal e entrar somente se a reaceleracao compradora voltar."
      : action === "SHORT"
        ? "Esperar repique tecnico curto, vender se a defesa compradora falhar e manter risco apertado."
        : "Manter paciencia, observar rompimento ou pullback mais limpo antes de agir.";

  const caution =
    action === "HOLD"
      ? "Nao force entrada em consolidacao curta."
      : features.stretch
        ? "Mercado mais esticado; reduza tamanho e evite entrar atrasado."
        : "Estrutura limpa, mas continue respeitando stop e cooldown.";

  return {
    action,
    confidence,
    entryPrice,
    entryZoneLow: Math.min(entryZoneLow, entryZoneHigh),
    entryZoneHigh: Math.max(entryZoneLow, entryZoneHigh),
    stopLoss,
    takeProfit,
    riskReward,
    invalidation,
    thesis,
    tacticalPlan,
    caution
  };
}
