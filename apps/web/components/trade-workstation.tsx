"use client";

import { useEffect, useMemo, useState } from "react";

import { Bot, ExternalLink, ShieldAlert, Workflow } from "lucide-react";
import type { BrokerConnection, ConnectionStatus, EnvironmentMode, MarketCandle, TradeDirection } from "@gold-hand/shared";

import { HeroChart } from "@/components/hero-chart";
import { usePlatform } from "@/components/platform-shell";
import { ActionButton, Panel, StatusChip } from "@/components/ui-kit";
import {
  homeDiscoveryHighlights,
  homeFaqEntries,
  homeHeroDescription,
  homeHeroTitle,
  homeProtectionPoints,
  homeWorkflowSteps
} from "@/lib/home-copy";
import { formatCurrency, formatPercent } from "@/lib/utils";

type DecisionTrailItem = {
  createdAt: string;
  action: TradeDirection;
  confidence: number;
  waitStreak: number;
  waitOverrideActive: boolean;
};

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
  tacticalPlan: string;
  caution: string;
  updatedAt: string;
  analysisMode: "on_demand" | "continuous";
  analysisHeartbeatAt: string;
  marketDataAgeSeconds: number;
  chartRealtimeVerified: boolean;
  chartStatusLabel: string;
  waitStreak: number;
  waitLimit: number;
  waitOverrideActive: boolean;
  waitOverrideReason: string | null;
  decisionTrail: DecisionTrailItem[];
};

type SpotHolding = {
  symbol: string;
  quantity: number;
  free?: number | null;
  locked?: number | null;
};

type OperatorLaneStatus = "active" | "standby" | "blocked";

type OrchestratorSnapshot = {
  id: string;
  environment: EnvironmentMode;
  status: OperatorLaneStatus;
  summary: string;
  operator?: {
    title: string;
    posture: string;
    promptMaster: string;
    skillAudit: string;
    gsdMode: string;
    designMode: string;
  };
  playbook?: Array<{
    id: string;
    title: string;
    description: string;
    status: OperatorLaneStatus;
  }>;
  demoDesk?: {
    referenceSymbol: string;
    executionSymbol: string;
    connectionStatus: ConnectionStatus;
    accountLabel: string;
    product?: "spot" | "futures";
    baseUrl?: string;
    lastServerTime?: string | null;
    ready: boolean;
    note: string;
  };
  lanes: Array<{
    id: string;
    label: string;
    status: OperatorLaneStatus;
    summary?: string;
  }>;
};

const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h"] as const;
const DEMO_BUY_NOTIONAL_USDT = 25;
const VISIBLE_OPERATOR_LANES = ["prompt_master", "skills", "gsd", "market_data", "risk_engine", "execution_engine", "real_gateway"] as const;

function actionLabel(action: TradeDirection) {
  if (action === "LONG") return "BUY";
  if (action === "SHORT") return "SELL";
  return "WAIT";
}

function actionTone(action: TradeDirection) {
  if (action === "LONG") return "positive" as const;
  if (action === "SHORT") return "danger" as const;
  return "gold" as const;
}

function actionSurface(action: TradeDirection) {
  if (action === "LONG") return "border-demo/20 bg-demo/10";
  if (action === "SHORT") return "border-real/20 bg-real/10";
  return "border-gold/20 bg-gold/10";
}

function quickRecommendation(signal: LiveSignal, selectedIntent: "LONG" | "SHORT" | null) {
  if (signal.action === "HOLD") {
    return "Agora o bot prefere WAIT. Sem vantagem clara para BUY nem SELL neste instante.";
  }

  if (!selectedIntent) {
    return `Se for seguir o bot agora, o lado recomendado e ${actionLabel(signal.action)}.`;
  }

  if (selectedIntent === signal.action) {
    return "Sua escolha acompanha a leitura atual do bot.";
  }

  return `Sua escolha vai contra o bot. Ele nao recomenda ${selectedIntent === "LONG" ? "BUY" : "SELL"} agora.`;
}

function roundStep(value: number, step = 0.0001) {
  const factor = 1 / step;
  return Math.floor(value * factor) / factor;
}

function toneForLaneStatus(status: OperatorLaneStatus) {
  if (status === "active") return "positive" as const;
  if (status === "blocked") return "danger" as const;
  return "gold" as const;
}

function labelForLaneStatus(status: OperatorLaneStatus) {
  if (status === "active") return "ativo";
  if (status === "blocked") return "travado";
  return "standby";
}

export function TradeWorkstation({
  environment,
  balance,
  connectionStatus,
  accountLabel,
  killSwitchArmed,
  activeConnection,
  initialSignal = null,
  initialCandles = []
}: {
  environment: EnvironmentMode;
  balance: number;
  connectionStatus: ConnectionStatus;
  accountLabel: string;
  killSwitchArmed: boolean;
  activeConnection?: BrokerConnection;
  initialSignal?: LiveSignal | null;
  initialCandles?: MarketCandle[];
}) {
  const { runConnectorTest, testingEnvironment } = usePlatform();
  const [interval, setInterval] = useState<(typeof TIMEFRAMES)[number]>("15m");
  const [signal, setSignal] = useState<LiveSignal | null>(initialSignal);
  const [orchestrator, setOrchestrator] = useState<OrchestratorSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedIntent, setSelectedIntent] = useState<"LONG" | "SHORT" | null>(null);
  const [executionStatus, setExecutionStatus] = useState<string | null>(null);
  const [proxyHolding, setProxyHolding] = useState<SpotHolding | null>(null);
  const [isLoadingHoldings, setIsLoadingHoldings] = useState(false);
  const [submittingSide, setSubmittingSide] = useState<"BUY" | "SELL" | null>(null);

  async function loadSignal(selectedInterval: string) {
    setIsRefreshing(true);
    try {
      const response = await fetch(`/api/signals/latest?environment=${environment}&interval=${selectedInterval}`, { cache: "no-store" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { detail?: string } | null;
        throw new Error(payload?.detail ?? "Falha ao carregar o sinal.");
      }

      const payload = (await response.json()) as { signal: LiveSignal };
      setSignal(payload.signal);
      setError(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Falha ao carregar o bot.");
    } finally {
      setIsRefreshing(false);
    }
  }

  async function loadProxyHolding() {
    const executionSymbol = signal?.executionSymbol ?? "PAXGUSDT";
    setIsLoadingHoldings(true);
    try {
      const response = await fetch(`/api/connectors/binance/positions?environment=${environment}&symbol=${executionSymbol}`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Nao consegui consultar o saldo do proxy de ouro.");
      }

      const payload = (await response.json()) as { positions?: Array<{ symbol: string; quantity: number; free?: number | null; locked?: number | null }> };
      const position = Array.isArray(payload.positions) ? payload.positions[0] : null;
      setProxyHolding(position ? { symbol: position.symbol, quantity: position.quantity, free: position.free, locked: position.locked } : null);
    } catch (requestError) {
      setExecutionStatus(requestError instanceof Error ? requestError.message : "Falha ao consultar o proxy operacional.");
    } finally {
      setIsLoadingHoldings(false);
    }
  }

  async function loadOrchestrator() {
    try {
      const response = await fetch("/api/orchestrator/status", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Falha ao carregar o operador da mesa.");
      }

      const payload = (await response.json()) as { orchestrator: OrchestratorSnapshot };
      setOrchestrator(payload.orchestrator);
    } catch {
      setOrchestrator(null);
    }
  }

  useEffect(() => {
    void loadSignal(interval);
    const timer = window.setInterval(() => {
      void loadSignal(interval);
    }, 12000);

    return () => {
      window.clearInterval(timer);
    };
  }, [environment, interval]);

  useEffect(() => {
    void loadProxyHolding();
  }, [environment, signal?.executionSymbol]);

  useEffect(() => {
    void loadOrchestrator();
    const timer = window.setInterval(() => {
      void loadOrchestrator();
    }, 15000);

    return () => {
      window.clearInterval(timer);
    };
  }, [environment, connectionStatus, killSwitchArmed]);

  const connectorReady = Boolean(activeConnection?.status === "connected" && activeConnection.apiKeyDetected && activeConnection.apiSecretDetected);
  const demoExecutionReady = environment === "DEMO" && connectorReady && !killSwitchArmed;

  async function submitDemoOrder(side: "BUY" | "SELL") {
    if (!signal) return;

    if (environment !== "DEMO") {
      setExecutionStatus("A mesa de execucao continua permitida apenas em DEMO por padrao.");
      return;
    }

    if (!connectorReady) {
      setExecutionStatus("Valide primeiro a conta DEMO da Binance antes de enviar ordem.");
      return;
    }

    if (killSwitchArmed) {
      setExecutionStatus("Kill switch armado. Nenhuma ordem pode ser enviada.");
      return;
    }

    const order =
      side === "BUY"
        ? {
            symbol: signal.executionSymbol,
            side,
            type: "MARKET",
            quoteOrderQty: DEMO_BUY_NOTIONAL_USDT
          }
        : {
            symbol: signal.executionSymbol,
            side,
            type: "MARKET",
            quantity: roundStep(Math.min(proxyHolding?.quantity ?? 0, 0.01))
          };

    if (side === "SELL" && (!order.quantity || order.quantity < 0.0001)) {
      setExecutionStatus("Nao ha saldo suficiente do proxy de ouro para enviar SELL demo agora.");
      return;
    }

    setSubmittingSide(side);
    try {
      const response = await fetch("/api/connectors/binance/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          environment,
          order
        })
      });

      const payload = (await response.json()) as { detail?: string; order?: { executedQty?: string } };
      if (!response.ok) {
        throw new Error(typeof payload.detail === "string" ? payload.detail : "Falha ao enviar ordem demo.");
      }

      const executedQty = payload.order?.executedQty ? `${payload.order.executedQty} ${signal.executionSymbol.replace("USDT", "")}` : `${DEMO_BUY_NOTIONAL_USDT} USDT`;
      setExecutionStatus(`${side} demo enviado com sucesso em ${signal.executionSymbol}. Execucao: ${executedQty}.`);
      await Promise.all([loadProxyHolding(), loadSignal(interval), loadOrchestrator()]);
    } catch (requestError) {
      setExecutionStatus(requestError instanceof Error ? requestError.message : `Falha ao enviar ${side} demo.`);
    } finally {
      setSubmittingSide(null);
    }
  }
  const visibleOperatorLanes = useMemo(
    () => orchestrator?.lanes.filter((lane) => VISIBLE_OPERATOR_LANES.includes(lane.id as (typeof VISIBLE_OPERATOR_LANES)[number])) ?? [],
    [orchestrator]
  );
  const latestTrail = signal?.decisionTrail.slice(-4).reverse() ?? [];
  const topDiscovery = homeDiscoveryHighlights.slice(0, 2);

  return (
    <div className="space-y-5">
      <section className="section-shell overflow-hidden px-5 py-5 sm:px-6">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(540px,0.7fr)]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip label={signal?.referenceLabel ?? "XAU/USD"} tone="gold" compact />
              <StatusChip label={signal?.chartStatusLabel ?? "feed preparando"} tone={signal?.chartRealtimeVerified ? "positive" : "gold"} compact />
              <StatusChip label={environment} tone={environment === "REAL" ? "danger" : "positive"} compact />
            </div>
            <div className="space-y-2">
              <h1 className="max-w-4xl text-3xl font-semibold tracking-tight text-white sm:text-[2.35rem]">{homeHeroTitle}</h1>
              <p className="max-w-3xl text-sm leading-6 text-muted">{homeHeroDescription}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <TopMetric
              label="Ultimo preco"
              value={signal ? formatCurrency(signal.currentPrice) : "--"}
              helper={signal ? `${signal.marketDataAgeSeconds}s de latencia` : "aguardando mercado"}
              tone="neutral"
            />
            <TopMetric
              label="Bias atual"
              value={signal ? actionLabel(signal.action) : "WAIT"}
              helper={signal ? `${signal.confidence}% de confianca` : "modelo iniciando"}
              tone={signal ? actionTone(signal.action) : "gold"}
            />
            <TopMetric
              label="Execucao demo"
              value={signal?.executionSymbol ?? "PAXGUSDT"}
              helper={connectorReady ? "Binance demo pronta" : "conta demo pendente"}
              tone={connectorReady ? "positive" : "gold"}
            />
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[248px_minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel title="Market rail" subtitle="Leitura rapida da mesa antes de qualquer clique.">
            <div className="space-y-3">
              <RailRow label="Referencia" value={signal?.referenceLabel ?? "XAU/USD"} />
              <RailRow label="Proxy demo" value={signal?.executionSymbol ?? "PAXGUSDT"} />
              <RailRow label="Conta" value={accountLabel} />
              <RailRow label="Conector" value={connectorReady ? "Binance demo validada" : "Aguardando validacao"} />
              <RailRow label="Heartbeat" value={signal ? new Date(signal.analysisHeartbeatAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "--"} />
              <RailRow label="Mercado" value={signal?.marketStatus ?? "Preparando leitura"} />
            </div>
          </Panel>

          <Panel
            title="Operator stack"
            subtitle="Prompt Master, skills e execucao em uma trilha so."
            action={orchestrator ? <StatusChip label={labelForLaneStatus(orchestrator.status)} tone={toneForLaneStatus(orchestrator.status)} compact /> : null}
          >
            {orchestrator ? (
              <div className="space-y-3">
                <div className="rounded-[22px] border border-gold/15 bg-gold/[0.06] p-4">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-gold">
                    <Bot className="h-3.5 w-3.5" />
                    {orchestrator.operator?.title ?? "Codex Operator"}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-white/85">{orchestrator.operator?.posture ?? orchestrator.summary}</p>
                </div>
                <div className="space-y-2">
                  {visibleOperatorLanes.slice(0, 4).map((lane) => (
                    <OperatorLaneRow key={lane.id} label={lane.label} summary={lane.summary} status={lane.status} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">Carregando a orquestracao local...</div>
            )}
          </Panel>

          <Panel title="Workflow DEMO" subtitle="Fluxo principal da mesa em tres passos.">
            <div className="space-y-3">
              {homeWorkflowSteps.map((step, index) => (
                <div key={step.title} className="rounded-[22px] border border-white/10 bg-black/20 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 text-xs font-semibold text-gold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{step.title}</p>
                      <p className="mt-2 text-sm leading-6 text-muted">{step.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel className="overflow-hidden p-0">
            <div className="border-b border-white/8 px-5 py-4">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {TIMEFRAMES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setInterval(item)}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] transition ${
                        interval === item
                          ? "border-gold/25 bg-gold/10 text-gold"
                          : "border-white/10 bg-white/[0.03] text-muted hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-white">
                    {signal ? formatCurrency(signal.currentPrice) : "--"}
                    <span className={`ml-2 ${signal && signal.changePercent >= 0 ? "text-demo" : "text-real"}`}>
                      {signal ? formatPercent(signal.changePercent) : "--"}
                    </span>
                  </div>
                  <a
                    href="https://www.tradingview.com/chart/?symbol=OANDA%3AXAUUSD"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-white transition hover:border-white/20 hover:bg-white/[0.05]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    TradingView
                  </a>
                  <ActionButton variant="secondary" onClick={() => void loadSignal(interval)} disabled={isRefreshing} className="rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em]">
                    {isRefreshing ? "Atualizando" : "Refresh"}
                  </ActionButton>
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 pt-4">
              <HeroChart symbol={signal?.executionSymbol ?? "PAXGUSDT"} environment={environment} interval={interval} initialCandles={initialCandles} />
            </div>
          </Panel>

          <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.02fr)_0.98fr]">
            <Panel title="Trade thesis" subtitle="Resumo operacional curto, no estilo de mesa institucional.">
              {signal ? (
                <div className="space-y-4">
                  <div className="rounded-[22px] border border-white/10 bg-black/20 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">Tese</p>
                    <p className="mt-3 text-sm leading-6 text-white/88">{signal.thesis}</p>
                  </div>
                  <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">Plano tatico</p>
                    <p className="mt-3 text-sm leading-6 text-muted">{signal.tacticalPlan}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <MiniStat label="Entrada" value={`${formatCurrency(signal.entryZoneLow)} - ${formatCurrency(signal.entryZoneHigh)}`} helper="faixa ideal" tone="gold" />
                    <MiniStat label="Stop" value={formatCurrency(signal.stopLoss)} helper="invalida o setup" tone="danger" />
                    <MiniStat label="Alvo" value={formatCurrency(signal.takeProfit)} helper={`${signal.riskReward}R`} tone="positive" />
                    <MiniStat label="Cenario" value={signal.regime} helper={signal.marketStatus} tone="neutral" />
                  </div>
                </div>
              ) : (
                <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">{error ?? "Lendo o mercado do ouro e montando a leitura do bot..."}</div>
              )}
            </Panel>

            <Panel title="Decision tape" subtitle="Trilha recente e friccao explicita quando o bot manda WAIT.">
              {signal ? (
                <div className="space-y-4">
                  <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusChip label={signal.action === "HOLD" ? "bot em WAIT" : `bot recomenda ${actionLabel(signal.action)}`} tone={actionTone(signal.action)} compact />
                      <StatusChip label={`WAIT ${signal.waitStreak}/${signal.waitLimit}`} tone={signal.waitStreak >= signal.waitLimit - 1 ? "gold" : "neutral"} compact />
                      <StatusChip label={signal.chartRealtimeVerified ? "feed validado" : "fallback local"} tone={signal.chartRealtimeVerified ? "positive" : "gold"} compact />
                    </div>
                    <p className="mt-3 text-sm leading-6 text-muted">{quickRecommendation(signal, selectedIntent)}</p>
                    {signal.waitOverrideReason ? <p className="mt-3 text-xs leading-5 text-gold">{signal.waitOverrideReason}</p> : null}
                  </div>

                  <div className="space-y-2">
                    {latestTrail.map((item) => (
                      <div key={`${item.createdAt}-${item.action}`} className="rounded-[20px] border border-white/10 bg-black/20 p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <StatusChip label={actionLabel(item.action)} tone={actionTone(item.action)} compact />
                            <span className="text-xs uppercase tracking-[0.2em] text-muted">{item.confidence}%</span>
                          </div>
                          <span className="text-xs uppercase tracking-[0.2em] text-muted">
                            {new Date(item.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">Sem trilha suficiente ainda.</div>
              )}
            </Panel>
          </div>
        </div>
        <div className="space-y-4">
          <Panel className="overflow-hidden p-0">
            <div className="border-b border-white/8 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-muted">Decision engine</p>
                  <h2 className="mt-2 text-2xl font-semibold text-white">{signal ? actionLabel(signal.action) : "WAIT"}</h2>
                </div>
                <StatusChip label={signal ? `${signal.confidence}%` : "--"} tone={signal ? actionTone(signal.action) : "gold"} compact />
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className={`rounded-[28px] border p-5 ${signal ? actionSurface(signal.action) : "border-white/10 bg-black/20"}`}>
                <p className="text-xs uppercase tracking-[0.24em] text-muted">Leitura final</p>
                <p className="mt-4 text-5xl font-semibold tracking-tight text-white">{signal ? actionLabel(signal.action) : "WAIT"}</p>
                <p className="mt-4 text-sm leading-6 text-white/85">{signal?.thesis ?? error ?? "O motor da mesa ainda esta montando a leitura do ouro."}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <TradeActionCard
                  label="BUY"
                  side="LONG"
                  selected={selectedIntent === "LONG"}
                  recommended={signal?.action === "LONG"}
                  blocked={signal?.action === "HOLD"}
                  onClick={() => setSelectedIntent("LONG")}
                />
                <TradeActionCard
                  label="SELL"
                  side="SHORT"
                  selected={selectedIntent === "SHORT"}
                  recommended={signal?.action === "SHORT"}
                  blocked={signal?.action === "HOLD"}
                  onClick={() => setSelectedIntent("SHORT")}
                />
              </div>

              <div className="rounded-[24px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">
                {signal ? quickRecommendation(signal, selectedIntent) : "Aguardando decisao do bot para liberar contexto de entrada."}
              </div>
            </div>
          </Panel>

          <Panel title="Execution ticket" subtitle="Backend demo da Binance como unica rota operacional natural.">
            <div className="space-y-4">
              <div className="rounded-[22px] border border-white/10 bg-black/20 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip label={connectorReady ? "conta demo validada" : "conta demo pendente"} tone={connectorReady ? "positive" : "gold"} compact />
                  <StatusChip label={killSwitchArmed ? "kill switch armado" : "kill switch pronto"} tone={killSwitchArmed ? "danger" : "neutral"} compact />
                  <StatusChip label={demoExecutionReady ? "pronta para execucao" : "somente monitoramento"} tone={demoExecutionReady ? "positive" : "gold"} compact />
                </div>
                <p className="mt-3 text-sm font-medium text-white">{orchestrator?.demoDesk?.note ?? "Valide a conta demo para liberar a execucao protegida."}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <MiniStat label="Saldo" value={formatCurrency(balance)} helper="conta ligada a esta sessao" tone={connectorReady ? "positive" : "gold"} />
                <MiniStat
                  label="Holding"
                  value={isLoadingHoldings ? "..." : `${proxyHolding?.quantity?.toFixed(4) ?? "0.0000"}`}
                  helper={signal ? `${signal.executionSymbol} em carteira` : "proxy operacional"}
                  tone="neutral"
                />
              </div>

              {!connectorReady ? (
                <button
                  type="button"
                  onClick={() => runConnectorTest(environment)}
                  disabled={testingEnvironment !== null}
                  className="w-full rounded-[20px] border border-gold/20 bg-gold/[0.06] px-4 py-3 text-sm font-medium text-gold transition hover:border-gold/30 hover:bg-gold/[0.09] hover:text-white disabled:opacity-50"
                >
                  {testingEnvironment === environment ? "Validando conta DEMO..." : "Validar conta DEMO agora"}
                </button>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                <ActionButton variant="secondary" onClick={() => void submitDemoOrder("BUY")} disabled={submittingSide !== null || !connectorReady || killSwitchArmed} className="w-full justify-center">
                  {submittingSide === "BUY" ? "Enviando BUY..." : "BUY demo"}
                </ActionButton>
                <ActionButton variant="danger" onClick={() => void submitDemoOrder("SELL")} disabled={submittingSide !== null || !connectorReady || killSwitchArmed} className="w-full justify-center">
                  {submittingSide === "SELL" ? "Enviando SELL..." : "SELL demo"}
                </ActionButton>
              </div>

              {executionStatus ? <p className="rounded-[20px] border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-muted">{executionStatus}</p> : null}
            </div>
          </Panel>

          <Panel title="Risk and guardrails" subtitle="A mesa deixa risco, ambiente e auditoria na mesma faixa visual.">
            <div className="space-y-3">
              <div className="rounded-[22px] border border-white/10 bg-black/20 p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-gold">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Postura operacional
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">
                  {killSwitchArmed
                    ? "O kill switch bloqueia qualquer atraves de ordem e mantem a mesa em modo defensivo."
                    : "DEMO segue como trilha principal, com REAL fora do fluxo natural e sempre cercado por guardrails."}
                </p>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-muted">
                  <Workflow className="h-3.5 w-3.5 text-gold" />
                  Guardrails centrais
                </div>
                <div className="mt-3 space-y-2">
                  {homeProtectionPoints.map((point) => (
                    <p key={point} className="text-sm leading-6 text-muted">
                      {point}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_0.9fr]">
        <Panel title="Discovery notes" subtitle="A superficie publica continua enxuta e abaixo da mesa principal.">
          <div className="grid gap-3 md:grid-cols-2">
            {topDiscovery.map((item) => (
              <article key={item.title} className="rounded-[22px] border border-white/10 bg-black/20 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs uppercase tracking-[0.22em] text-muted">{item.eyebrow}</p>
                  <StatusChip label={item.eyebrow} tone={item.tone} compact />
                </div>
                <h3 className="mt-3 text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{item.description}</p>
              </article>
            ))}
          </div>
        </Panel>

        <Panel title="FAQ XAU/USD" subtitle="Perguntas frequentes mantidas abaixo do palco principal.">
          <div className="space-y-3">
            {homeFaqEntries.slice(0, 3).map((entry) => (
              <article key={entry.question} className="rounded-[22px] border border-white/10 bg-black/20 p-4">
                <h3 className="text-sm font-semibold text-white">{entry.question}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{entry.answer}</p>
              </article>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function TradeActionCard({
  label,
  side,
  selected,
  recommended,
  blocked,
  onClick
}: {
  label: string;
  side: "LONG" | "SHORT";
  selected: boolean;
  recommended?: boolean;
  blocked?: boolean;
  onClick: () => void;
}) {
  const danger = side === "SHORT";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[24px] border p-4 text-left transition ${
        selected
          ? danger
            ? "border-real/40 bg-real/12"
            : "border-demo/40 bg-demo/12"
          : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-semibold text-white">{label}</p>
        <StatusChip label={recommended ? "recomendado" : blocked ? "aguarde" : "secundario"} tone={recommended ? (danger ? "danger" : "positive") : blocked ? "gold" : "neutral"} compact />
      </div>
      <p className="mt-3 text-sm leading-6 text-muted">
        {recommended
          ? `O bot aponta ${label} como melhor lado agora.`
          : blocked
            ? "O bot manda WAIT antes de entrar."
            : `Esse lado nao e o preferido do bot neste momento.`}
      </p>
    </button>
  );
}

function TopMetric({
  label,
  value,
  helper,
  tone = "neutral"
}: {
  label: string;
  value: string;
  helper: string;
  tone?: "neutral" | "positive" | "danger" | "gold";
}) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">{label}</p>
        <StatusChip label={tone === "positive" ? "ok" : tone === "danger" ? "risk" : tone === "gold" ? "desk" : "live"} tone={tone} compact />
      </div>
      <p className="mt-3 text-lg font-semibold text-white">{value}</p>
      <p className="mt-1 text-sm leading-5 text-muted">{helper}</p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  helper,
  tone = "neutral"
}: {
  label: string;
  value: string;
  helper: string;
  tone?: "neutral" | "positive" | "danger" | "gold";
}) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-[0.22em] text-muted">{label}</p>
        <StatusChip label={tone === "positive" ? "ok" : tone === "danger" ? "risk" : tone === "gold" ? "setup" : "desk"} tone={tone} compact />
      </div>
      <p className="mt-3 text-lg font-semibold text-white">{value}</p>
      <p className="mt-1 text-sm leading-5 text-muted">{helper}</p>
    </div>
  );
}

function RailRow({
  label,
  value
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[18px] border border-white/10 bg-black/20 px-3.5 py-3">
      <p className="text-[11px] uppercase tracking-[0.22em] text-muted">{label}</p>
      <p className="mt-2 text-sm font-medium text-white">{value}</p>
    </div>
  );
}

function OperatorLaneRow({
  label,
  summary,
  status
}: {
  label: string;
  summary?: string;
  status: OperatorLaneStatus;
}) {
  return (
    <div className="rounded-[18px] border border-white/10 bg-black/20 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-white">{label}</p>
        <StatusChip label={labelForLaneStatus(status)} tone={toneForLaneStatus(status)} compact />
      </div>
      {summary ? <p className="mt-2 text-sm leading-6 text-muted">{summary}</p> : null}
    </div>
  );
}