import type { MarketCandle } from "@gold-hand/shared";

export type MarketFreshness = {
  marketDataAgeSeconds: number;
  chartRealtimeVerified: boolean;
  chartStatusLabel: string;
};

export function toNumber(value: string | number | undefined) {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function round(value: number, digits = 2) {
  return Number(value.toFixed(digits));
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function movingAverage(values: number[], length: number) {
  const slice = values.slice(-length);
  if (!slice.length) return 0;
  return slice.reduce((sum, item) => sum + item, 0) / slice.length;
}

export function averageRange(candles: MarketCandle[], length: number) {
  const slice = candles.slice(-length);
  if (!slice.length) return 0;
  return slice.reduce((sum, candle) => sum + (candle.high - candle.low), 0) / slice.length;
}

export function intervalToMinutes(interval: string) {
  const parsed = interval.match(/^(\d+)(m|h|d)$/i);
  if (!parsed) return 15;

  const amount = Number(parsed[1]);
  const unit = parsed[2].toLowerCase();

  if (unit === "m") return amount;
  if (unit === "h") return amount * 60;
  return amount * 1440;
}

export function candlesNeededForSevenDays(interval: string) {
  const minutes = intervalToMinutes(interval);
  const candles = Math.ceil((7 * 24 * 60) / Math.max(minutes, 1));
  return Math.min(1000, Math.max(120, candles));
}

export function marketFreshness(interval: string, updatedAt: string): MarketFreshness {
  const ageSeconds = Math.max(0, Math.round((Date.now() - new Date(updatedAt).getTime()) / 1000));
  const intervalSeconds = intervalToMinutes(interval) * 60;
  const liveThreshold = Math.max(90, Math.round(intervalSeconds * 1.5));
  const delayedThreshold = Math.max(240, intervalSeconds * 3);

  const chartRealtimeVerified = ageSeconds <= liveThreshold;
  const chartStatusLabel =
    ageSeconds <= liveThreshold
      ? "tempo real verificado"
      : ageSeconds <= delayedThreshold
        ? "feed com pequeno atraso"
        : "feed atrasado";

  return {
    marketDataAgeSeconds: ageSeconds,
    chartRealtimeVerified,
    chartStatusLabel
  };
}

export function normalizeKlines(raw: unknown): MarketCandle[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((entry) => {
      if (!Array.isArray(entry) || entry.length < 6) return null;

      return {
        time: new Date(Number(entry[0])).toISOString(),
        open: toNumber(entry[1] as string),
        high: toNumber(entry[2] as string),
        low: toNumber(entry[3] as string),
        close: toNumber(entry[4] as string),
        volume: toNumber(entry[5] as string)
      } satisfies MarketCandle;
    })
    .filter((item): item is MarketCandle => Boolean(item));
}
