"use client";

import { useEffect, useMemo, useState } from "react";

import { AreaChart } from "@tremor/react";
import type { EnvironmentMode, TradeDirection } from "@gold-hand/shared";

import { Panel, StatusChip } from "@/components/ui-kit";
import { formatCurrency, formatPercent } from "@/lib/utils";

type LiveSignal = {
  referenceLabel: string;
  executionSymbol: string;
  marketSource: EnvironmentMode;
  interval: string;
  currentPrice: number;
  changePercent: number;
  marketStatus: string;
  regime: string;
  action: TradeDirection;
  confidence: number;
  entryPrice: number;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLoss: number;
  takeProfit: number;
  riskReward: number;
  invalidation: string;
  thesis: string;
  updatedAt: string;
};

type CandleSnapshot = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

function toneForAction(action: TradeDirection) {
  if (action === "LONG") return "positive" as const;
  if (action === "SHORT") return "danger" as const;
  return "gold" as const;
}

function textForAction(action: TradeDirection) {
  if (action === "LONG") return "Compra";
  if (action === "SHORT") return "Venda";
  return "Aguardar";
}

export function LiveEntryDesk({ environment }: { environment: EnvironmentMode }) {
  const [signal, setSignal] = useState<LiveSignal | null>(null);
  const [candles, setCandles] = useState<CandleSnapshot[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [signalResponse, candlesResponse] = await Promise.all([
          fetch(`/api/signals/latest?environment=${environment}&interval=15m`, { cache: "no-store" }),
          fetch(`/api/market/candles?environment=${environment}&interval=15m&limit=32`, { cache: "no-store" })
        ]);

        if (!signalResponse.ok) {
          const payload = (await signalResponse.json().catch(() => null)) as { detail?: string } | null;
          throw new Error(payload?.detail ?? "Falha ao carregar o sinal ao vivo.");
        }

        if (!candlesResponse.ok) {
          const payload = (await candlesResponse.json().catch(() => null)) as { detail?: string } | null;
          throw new Error(payload?.detail ?? "Falha ao carregar os candles ao vivo.");
        }

        const signalPayload = (await signalResponse.json()) as { signal: LiveSignal };
        const candlesPayload = (await candlesResponse.json()) as { candles: CandleSnapshot[] };

        if (cancelled) return;
        setSignal(signalPayload.signal);
        setCandles(candlesPayload.candles);
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setError(loadError instanceof Error ? loadError.message : "Falha ao sincronizar entrada ao vivo.");
      }
    }

    void load();
    const intervalId = window.setInterval(() => {
      void load();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [environment]);

  const chartData = useMemo(
    () =>
      candles.map((candle) => ({
        horario: new Date(candle.time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        preco: candle.close,
        volume: candle.volume
      })),
    [candles]
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <Panel
        title="Entrada agora"
        subtitle="Leitura objetiva: direcao, zona de entrada, stop, alvo e o que invalida a ideia."
        action={signal ? <StatusChip label={textForAction(signal.action)} tone={toneForAction(signal.action)} /> : null}
      >
        {signal ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Preco ao vivo" value={formatCurrency(signal.currentPrice)} hint={`${signal.executionSymbol} | ${signal.interval}`} />
              <MetricCard label="Vies atual" value={textForAction(signal.action)} hint={`${signal.confidence}% de confianca`} tone={toneForAction(signal.action)} />
              <MetricCard label="Mudanca" value={formatPercent(signal.changePercent)} hint={signal.marketStatus} tone={signal.changePercent >= 0 ? "positive" : "danger"} />
              <MetricCard label="Risco x retorno" value={`${signal.riskReward}R`} hint={signal.regime} tone="gold" />
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <KeyLevel label="Entrada" value={formatCurrency(signal.entryPrice)} caption="Preco gatilho" />
              <KeyLevel label="Zona ideal" value={`${formatCurrency(signal.entryZoneLow)} a ${formatCurrency(signal.entryZoneHigh)}`} caption="Faixa de execucao" />
              <KeyLevel label="Stop" value={formatCurrency(signal.stopLoss)} caption="Saida de protecao" tone="danger" />
              <KeyLevel label="Alvo" value={formatCurrency(signal.takeProfit)} caption="Primeiro alvo" tone="positive" />
            </div>

            <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted">Leitura simples</p>
              <p className="mt-3 text-sm leading-6 text-white">{signal.thesis}</p>
              <p className="mt-3 text-sm leading-6 text-muted">Invalida se: {signal.invalidation}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <StatusChip label={`${signal.referenceLabel} referencia`} tone="gold" compact />
              <StatusChip label={`Mercado ${signal.marketSource}`} tone={signal.marketSource === "REAL" ? "danger" : "positive"} compact />
              <span>Atualizado em {new Date(signal.updatedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
            </div>
          </div>
        ) : (
          <LoadingBox message={error ?? "Lendo o mercado ao vivo..."} />
        )}
      </Panel>

      <Panel title="Pulso do preco" subtitle="Curva simples para entender se o mercado segue andando na direcao da entrada.">
        {chartData.length ? (
          <div className="space-y-4">
            <AreaChart
              className="h-72"
              data={chartData}
              index="horario"
              categories={["preco"]}
              colors={["amber"]}
              showAnimation
              showGradient
              showLegend={false}
              valueFormatter={(value: number) => formatCurrency(value)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <MetricCard label="Ultimo candle" value={chartData.at(-1)?.horario ?? "--:--"} hint="Fechamento mais recente" />
              <MetricCard label="Feed" value={signal?.referenceLabel ?? "XAU/USD"} hint="Referencia visual do ouro" tone="gold" />
              <MetricCard label="Execucao" value={signal?.executionSymbol ?? "PAXGUSDT"} hint="Ativo usado para simular" />
            </div>
          </div>
        ) : (
          <LoadingBox message={error ?? "Carregando curva de preco..."} />
        )}
      </Panel>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  tone = "neutral"
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "positive" | "danger" | "gold";
}) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">{label}</p>
        <StatusChip label={tone === "positive" ? "ok" : tone === "danger" ? "risco" : tone === "gold" ? "live" : "desk"} tone={tone} compact />
      </div>
      <p className="mt-3 text-lg font-semibold text-white">{value}</p>
      <p className="mt-1 text-sm text-muted">{hint}</p>
    </div>
  );
}

function KeyLevel({
  label,
  value,
  caption,
  tone = "neutral"
}: {
  label: string;
  value: string;
  caption: string;
  tone?: "neutral" | "positive" | "danger" | "gold";
}) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">{label}</p>
        <StatusChip label={label} tone={tone} compact />
      </div>
      <p className="mt-3 text-base font-semibold text-white">{value}</p>
      <p className="mt-1 text-sm text-muted">{caption}</p>
    </div>
  );
}

function LoadingBox({ message }: { message: string }) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-black/20 p-5">
      <p className="text-sm leading-6 text-muted">{message}</p>
    </div>
  );
}
