import type { MarketCandle } from "@gold-hand/shared";

import type { MarketFeatures } from "@/lib/server/bot/types";
import { averageRange, clamp, movingAverage, round } from "@/lib/server/bot/market-primitives";

function averageVolume(candles: MarketCandle[], length: number) {
  const slice = candles.slice(-length);
  if (!slice.length) return 0;
  return slice.reduce((sum, candle) => sum + candle.volume, 0) / slice.length;
}

export function buildMarketFeatures({
  candles,
  currentPrice,
  interval
}: {
  candles: MarketCandle[];
  currentPrice: number;
  interval: string;
}): MarketFeatures {
  const closes = candles.map((candle) => candle.close);
  const highs = candles.map((candle) => candle.high);
  const lows = candles.map((candle) => candle.low);
  const lastVolume = candles.at(-1)?.volume ?? 0;
  const lastClose = closes.at(-1) ?? 0;
  const previousClose = closes.at(-2) ?? lastClose;
  const fastAverage = movingAverage(closes, 8);
  const slowAverage = movingAverage(closes, 21);
  const atr = averageRange(candles, 14) || Math.max(...highs) - Math.min(...lows);
  const sessionWindow = candles.slice(-24);
  const sessionLow = Math.min(...sessionWindow.map((candle) => candle.low));
  const sessionHigh = Math.max(...sessionWindow.map((candle) => candle.high));
  const baseline = closes.at(-24) ?? closes[0] ?? currentPrice;
  const changePercent = baseline ? ((currentPrice - baseline) / baseline) * 100 : 0;
  const momentumPercent = previousClose ? ((currentPrice - previousClose) / previousClose) * 100 : 0;
  const trendStrength = slowAverage ? Math.min(1, (Math.abs(fastAverage - slowAverage) / slowAverage) * 90) : 0;
  const momentumStrength = Math.min(1, Math.abs(momentumPercent) / 0.35);
  const sessionRange = Math.max(sessionHigh - sessionLow, 0.0001);
  const sessionPosition = clamp((currentPrice - sessionLow) / sessionRange, 0, 1);
  const volumePressure = averageVolume(candles, 20)
    ? round(lastVolume / Math.max(averageVolume(candles, 20), 0.0001), 2)
    : 1;
  const stretch = Math.abs(changePercent) > 0.9;

  const regime =
    currentPrice > fastAverage && fastAverage > slowAverage
      ? "Tendencia de alta controlada"
      : currentPrice < fastAverage && fastAverage < slowAverage
        ? "Pressao vendedora com continuidade"
        : "Faixa curta, sem vantagem clara";

  const marketStatus =
    Math.abs(changePercent) > 1.4
      ? "Volatilidade expandida"
      : Math.abs(changePercent) > 0.5
        ? "Mercado direcional"
        : "Mercado equilibrado";

  return {
    interval,
    currentPrice: round(currentPrice),
    lastClose,
    previousClose,
    changePercent: round(changePercent, 2),
    momentumPercent: round(momentumPercent, 3),
    fastAverage,
    slowAverage,
    atr,
    sessionLow,
    sessionHigh,
    sessionPosition: round(sessionPosition, 3),
    volumePressure,
    stretch,
    regime,
    marketStatus,
    trendStrength,
    momentumStrength,
    updatedAt: candles.at(-1)?.time ?? new Date().toISOString()
  };
}
