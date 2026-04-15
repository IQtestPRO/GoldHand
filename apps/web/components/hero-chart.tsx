"use client";

import { useEffect, useMemo, useState } from "react";

import { ExternalLink, Radio, WifiOff } from "lucide-react";
import type { EnvironmentMode, MarketCandle } from "@gold-hand/shared";

import { StatusChip } from "@/components/ui-kit";
import { formatCurrency } from "@/lib/utils";

type HeroChartProps = {
  symbol: string;
  environment: EnvironmentMode;
  interval: string;
  initialCandles?: MarketCandle[];
};

function intervalForTradingView(interval: string) {
  const map: Record<string, string> = {
    "1m": "1",
    "5m": "5",
    "15m": "15",
    "1h": "60",
    "4h": "240",
    "1d": "D"
  };

  return map[interval] ?? "15";
}

function buildTradingViewEmbedUrl(interval: string) {
  const params = new URLSearchParams({
    symbol: "OANDA:XAUUSD",
    interval: intervalForTradingView(interval),
    theme: "dark",
    style: "1",
    timezone: "America/Sao_Paulo",
    locale: "br",
    hide_side_toolbar: "1",
    allow_symbol_change: "0",
    withdateranges: "0",
    saveimage: "0",
    calendar: "0",
    details: "0",
    hotlist: "0",
    hide_legend: "0",
    backgroundColor: "#05070b",
    gridColor: "rgba(255,255,255,0.06)",
    watchlist: "[]",
    studies: '["Volume@tv-basicstudies"]'
  });

  return `https://s.tradingview.com/widgetembed/?${params.toString()}`;
}

export function HeroChart({ symbol, environment, interval, initialCandles = [] }: HeroChartProps) {
  const [candles, setCandles] = useState<MarketCandle[]>(initialCandles);
  const [error, setError] = useState<string | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(initialCandles.length === 0);

  useEffect(() => {
    let mounted = true;

    async function loadCandles() {
      try {
        const response = await fetch(`/api/market/candles?environment=${environment}&interval=${interval}&limit=72`, {
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error("Nao consegui puxar os candles do fallback local.");
        }

        const payload = (await response.json()) as { candles?: MarketCandle[] };
        if (!mounted) return;

        setCandles(Array.isArray(payload.candles) ? payload.candles : []);
        setError(null);
      } catch (requestError) {
        if (!mounted) return;
        setError(requestError instanceof Error ? requestError.message : "Falha ao carregar o fallback local.");
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    setIsLoading(candles.length === 0);
    setIframeLoaded(false);
    void loadCandles();

    const timer = window.setInterval(() => {
      void loadCandles();
    }, 12000);

    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, [environment, interval]);

  const chartUrl = useMemo(() => buildTradingViewEmbedUrl(interval), [interval]);
  const lastCandle = candles.at(-1);
  const firstCandle = candles.at(0);
  const fallbackChange = firstCandle && lastCandle && firstCandle.close
    ? (((lastCandle.close - firstCandle.close) / firstCandle.close) * 100)
    : 0;

  return (
    <div className="overflow-hidden rounded-[28px] border border-white/8 bg-[#05070b]">
      <div className="flex flex-col gap-3 border-b border-white/8 px-4 py-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip label="XAU/USD" tone="gold" compact />
          <StatusChip label={iframeLoaded ? "tempo real" : "fallback local"} tone={iframeLoaded ? "positive" : "gold"} compact />
          <StatusChip label={environment} tone={environment === "REAL" ? "danger" : "positive"} compact />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
          {lastCandle ? (
            <>
              <span className="font-medium text-white">{formatCurrency(lastCandle.close)}</span>
              <span className={fallbackChange >= 0 ? "text-demo" : "text-real"}>{fallbackChange >= 0 ? "+" : ""}{fallbackChange.toFixed(2)}%</span>
            </>
          ) : null}
          <a
            href="https://www.tradingview.com/chart/?symbol=OANDA%3AXAUUSD"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-white transition hover:border-white/20 hover:bg-white/[0.06]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            abrir no TradingView
          </a>
        </div>
      </div>

      <div className="relative h-[640px]">
        <FallbackCandles
          candles={candles}
          interval={interval}
          symbol={symbol}
          error={error}
          isLoading={isLoading}
          hidden={iframeLoaded}
        />

        <iframe
          key={chartUrl}
          src={chartUrl}
          title="Grafico ao vivo de ouro XAU/USD"
          className={`absolute inset-0 h-full w-full border-0 transition duration-500 ${iframeLoaded ? "opacity-100" : "opacity-0"}`}
          allow="fullscreen"
          loading="lazy"
          onLoad={() => setIframeLoaded(true)}
        />
      </div>
    </div>
  );
}

function FallbackCandles({
  candles,
  interval,
  symbol,
  error,
  isLoading,
  hidden
}: {
  candles: MarketCandle[];
  interval: string;
  symbol: string;
  error: string | null;
  isLoading: boolean;
  hidden: boolean;
}) {
  const viewBoxWidth = 1000;
  const viewBoxHeight = 640;
  const topPadding = 36;
  const rightPadding = 72;
  const bottomPadding = 54;
  const leftPadding = 16;

  const visibleCandles = candles.slice(-64);
  const highs = visibleCandles.map((candle) => candle.high);
  const lows = visibleCandles.map((candle) => candle.low);
  const maxPrice = Math.max(...highs, 0);
  const minPrice = Math.min(...lows, Number.MAX_SAFE_INTEGER);
  const range = Math.max(maxPrice - minPrice, 0.0001);
  const innerHeight = viewBoxHeight - topPadding - bottomPadding;
  const innerWidth = viewBoxWidth - leftPadding - rightPadding;
  const candleWidth = innerWidth / Math.max(visibleCandles.length, 1);

  function priceToY(price: number) {
    return topPadding + ((maxPrice - price) / range) * innerHeight;
  }

  const currentPrice = visibleCandles.at(-1)?.close ?? 0;
  const priceLineY = priceToY(currentPrice);
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className={`absolute inset-0 transition duration-500 ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <div className="absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1.5 text-xs uppercase tracking-[0.22em] text-white/90 backdrop-blur">
          {error ? <WifiOff className="h-3.5 w-3.5 text-real" /> : <Radio className="h-3.5 w-3.5 text-demo" />}
          {error ? "modo local" : "fallback ao vivo"}
        </span>
      </div>

      {isLoading ? (
        <div className="flex h-full items-center justify-center text-sm text-muted">Carregando candles da mesa...</div>
      ) : visibleCandles.length ? (
        <svg viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} className="h-full w-full">
          <defs>
            <linearGradient id="chart-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(255,255,255,0.01)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
          </defs>

          <rect x="0" y="0" width={viewBoxWidth} height={viewBoxHeight} fill="url(#chart-bg)" />

          {gridLines.map((line, index) => {
            const y = topPadding + innerHeight * line;
            const level = maxPrice - range * line;
            return (
              <g key={`grid-${index}`}>
                <line x1={leftPadding} y1={y} x2={viewBoxWidth - rightPadding + 24} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="6 8" />
                <text x={viewBoxWidth - rightPadding + 30} y={y + 4} fontSize="12" fill="rgba(255,255,255,0.5)">
                  {level.toFixed(2)}
                </text>
              </g>
            );
          })}

          {visibleCandles.map((candle, index) => {
            const x = leftPadding + index * candleWidth + candleWidth / 2;
            const openY = priceToY(candle.open);
            const closeY = priceToY(candle.close);
            const highY = priceToY(candle.high);
            const lowY = priceToY(candle.low);
            const bullish = candle.close >= candle.open;
            const bodyY = Math.min(openY, closeY);
            const bodyHeight = Math.max(Math.abs(closeY - openY), 2);
            const bodyWidth = Math.max(candleWidth * 0.62, 3);

            return (
              <g key={candle.time}>
                <line x1={x} y1={highY} x2={x} y2={lowY} stroke={bullish ? "#5ed0b1" : "#ff7b72"} strokeWidth="1.5" />
                <rect
                  x={x - bodyWidth / 2}
                  y={bodyY}
                  width={bodyWidth}
                  height={bodyHeight}
                  rx="2"
                  fill={bullish ? "#5ed0b1" : "#ff7b72"}
                  opacity="0.95"
                />
              </g>
            );
          })}

          <line
            x1={leftPadding}
            y1={priceLineY}
            x2={viewBoxWidth - rightPadding + 20}
            y2={priceLineY}
            stroke="rgba(245,201,106,0.85)"
            strokeWidth="1.4"
            strokeDasharray="8 6"
          />

          <rect x={viewBoxWidth - rightPadding + 24} y={priceLineY - 14} width="52" height="28" rx="12" fill="rgba(245,201,106,0.18)" stroke="rgba(245,201,106,0.45)" />
          <text x={viewBoxWidth - rightPadding + 50} y={priceLineY + 4} textAnchor="middle" fontSize="12" fontWeight="600" fill="#f5c96a">
            {currentPrice.toFixed(2)}
          </text>

          {visibleCandles
            .filter((_, index) => index % 12 === 0)
            .map((candle, index) => {
              const candleIndex = index * 12;
              const x = leftPadding + candleIndex * candleWidth + candleWidth / 2;
              const label = new Date(candle.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

              return (
                <text key={`label-${candle.time}`} x={x} y={viewBoxHeight - 16} textAnchor="middle" fontSize="12" fill="rgba(255,255,255,0.45)">
                  {label}
                </text>
              );
            })}

          <text x={leftPadding} y={22} fontSize="14" fill="rgba(255,255,255,0.82)">
            XAU/USD com fallback local {interval}
          </text>
        </svg>
      ) : (
        <div className="flex h-full items-center justify-center px-6 text-center text-sm leading-6 text-muted">
          {error ?? "Ainda nao chegaram candles suficientes para desenhar o fallback local do grafico."}
        </div>
      )}
    </div>
  );
}
