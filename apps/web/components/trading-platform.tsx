"use client";

import type { AppSection } from "@/lib/mock-data";
import type { MarketCandle, TradeDirection } from "@gold-hand/shared";

import { TradeWorkstation } from "@/components/trade-workstation";
import { usePlatform } from "@/components/platform-shell";
import {
  ActionButton,
  EmptyState,
  Field,
  Panel,
  SectionIntro,
  StatusChip,
  StyledInput,
  StyledSelect,
  Toggle
} from "@/components/ui-kit";
import { committeeVotes, orders, positions, riskConfig, settingsGroups, strategyDeck } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";

function traducaoCategoria(category: string) {
  const map: Record<string, string> = {
    environment: "ambiente",
    connector: "conector",
    risk: "risco",
    session: "sessao",
    guardrail: "guardrail",
    system: "sistema",
    operator: "operador",
    bot: "bot",
    execution: "execucao"
  };

  return map[category] ?? category;
}

function traducaoAtor(actor: string) {
  const map: Record<string, string> = {
    system: "sistema",
    operator: "operador",
    "risk-engine": "risk-engine",
    bot: "bot"
  };

  return map[actor] ?? actor;
}

function traducaoStatusConector(status: "connected" | "warning" | "offline") {
  if (status === "connected") return "conectado";
  if (status === "offline") return "offline";
  return "atencao";
}

function tomStatusConector(status: "connected" | "warning" | "offline"): "positive" | "danger" | "gold" {
  if (status === "connected") return "positive";
  if (status === "offline") return "danger";
  return "gold";
}

function traducaoVoto(vote: TradeDirection) {
  if (vote === "LONG") return "BUY";
  if (vote === "SHORT") return "SELL";
  return "WAIT";
}

function tomVoto(vote: TradeDirection): "positive" | "danger" | "gold" {
  if (vote === "LONG") return "positive";
  if (vote === "SHORT") return "danger";
  return "gold";
}

function resumirComite() {
  const score = committeeVotes.reduce(
    (accumulator, vote) => {
      if (vote.vote === "LONG") accumulator.long += 1;
      if (vote.vote === "SHORT") accumulator.short += 1;
      if (vote.vote === "HOLD") accumulator.hold += 1;
      if (vote.veto) accumulator.vetoes += 1;
      accumulator.confidence += vote.confidence;
      return accumulator;
    },
    { long: 0, short: 0, hold: 0, vetoes: 0, confidence: 0 }
  );

  const lead: TradeDirection =
    score.long >= score.short && score.long >= score.hold
      ? "LONG"
      : score.short >= score.hold
        ? "SHORT"
        : "HOLD";

  return {
    lead,
    averageConfidence: Math.round(score.confidence / committeeVotes.length),
    vetoes: score.vetoes
  };
}

function traducaoOrderStatus(status: "OPEN" | "FILLED" | "CANCELLED" | "REJECTED") {
  const map = {
    OPEN: "aberta",
    FILLED: "executada",
    CANCELLED: "cancelada",
    REJECTED: "rejeitada"
  } as const;

  return map[status];
}

function tomOrderStatus(status: "OPEN" | "FILLED" | "CANCELLED" | "REJECTED"): "neutral" | "positive" | "danger" | "gold" {
  if (status === "FILLED") return "positive";
  if (status === "REJECTED") return "danger";
  if (status === "OPEN") return "gold";
  return "neutral";
}

type DashboardInitialSignal = Parameters<typeof TradeWorkstation>[0]["initialSignal"];

export function TradingPlatform({
  section,
  initialSignal,
  initialCandles = []
}: {
  section: AppSection | "dashboard";
  initialSignal?: DashboardInitialSignal;
  initialCandles?: MarketCandle[];
}) {
  const {
    environment,
    balance,
    killSwitchArmed,
    realEnabled,
    accountLabel,
    auditLog,
    requestEnvironmentSwitch,
    connections,
    connectionStatus,
    testingEnvironment,
    runConnectorTest,
    platformMessage
  } = usePlatform();

  const environmentTone = environment === "REAL" ? "danger" : "positive";
  const activeConnection = connections.find((item) => item.environment === environment);
  const committeeSummary = resumirComite();

  if (section === "dashboard") {
    return (
      <TradeWorkstation
        environment={environment}
        balance={balance}
        connectionStatus={connectionStatus}
        accountLabel={accountLabel}
        killSwitchArmed={killSwitchArmed}
        activeConnection={activeConnection}
        initialSignal={initialSignal}
        initialCandles={initialCandles}
      />
    );
  }

  if (section === "connectors") {
    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Conectores"
          title="Binance DEMO pronta e REAL protegida"
          description="Aqui fica so o que voce precisa para validar a infraestrutura da mesa: status, heartbeat, endpoint e teste de conexao."
          action={<StatusChip label={`${environment} ativo`} tone={environmentTone} />}
        />

        <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          {connections.map((connection) => (
            <Panel
              key={connection.id}
              title={`${connection.broker} / ${connection.environment}`}
              subtitle={connection.accountLabel}
              action={<StatusChip label={traducaoStatusConector(connection.status)} tone={tomStatusConector(connection.status)} compact />}
            >
              <div className="space-y-4">
                <InfoRow label="Produto" value={connection.product === "futures" ? "USDⓈ-M Futures" : "Spot"} />
                <InfoRow label="Trecho da API key" value={connection.apiKeyHint} />
                <InfoRow label="Secret detectada" value={connection.apiSecretDetected ? "sim" : "nao"} />
                <InfoRow label="REST" value={connection.baseUrl ?? "-"} breakAll />
                <InfoRow label="WebSocket" value={connection.wsUrl ?? "-"} breakAll />
                <InfoRow label="Ultimo status" value={connection.lastMessage ?? "Aguardando teste"} />
                <InfoRow label="Heartbeat" value={connection.lastHeartbeat} />
                <ActionButton variant="secondary" onClick={() => runConnectorTest(connection.environment)} disabled={testingEnvironment !== null} className="w-full">
                  {testingEnvironment === connection.environment ? "Testando conexao..." : "Testar conexao"}
                </ActionButton>
              </div>
            </Panel>
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <Panel title="Defaults da plataforma" subtitle="Mantidos simples para nao abrir espaco para erro operacional.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Broker">
                <StyledSelect defaultValue="binance" disabled>
                  <option value="binance">Binance Spot</option>
                </StyledSelect>
              </Field>
              <Field label="Ambiente inicial">
                <StyledSelect defaultValue="demo" disabled>
                  <option value="demo">DEMO</option>
                  <option value="real">REAL</option>
                </StyledSelect>
              </Field>
              <Field label="BINANCE_ENV">
                <StyledInput value="demo" readOnly />
              </Field>
              <Field label="Modo REAL">
                <StyledInput value={realEnabled ? "armado com confirmacao" : "desabilitado por padrao"} readOnly />
              </Field>
            </div>
          </Panel>

          <Panel title="Mensagem da mesa" subtitle="O backend local e o environment manager falam por aqui.">
            <div className="rounded-[24px] border border-gold/15 bg-gold/[0.08] p-4 text-sm leading-6 text-white">
              {platformMessage ?? "Use o teste de conexao para validar a Binance e o horario do servidor."}
            </div>
          </Panel>
        </div>
      </div>
    );
  }

  if (section === "ai-committee") {
    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Comite"
          title="Leitura coletiva antes da execucao"
          description="O comite deixa claro quem esta puxando BUY, quem pede WAIT e quando o risco deve travar qualquer impulso de operar cedo demais."
          action={<StatusChip label={`${traducaoVoto(committeeSummary.lead)} dominante`} tone={tomVoto(committeeSummary.lead)} />}
        />

        <div className="grid gap-4 xl:grid-cols-3">
          <Panel title="Direcao lider" subtitle="Le o peso atual da rodada.">
            <p className="text-4xl font-semibold text-white">{traducaoVoto(committeeSummary.lead)}</p>
            <p className="mt-3 text-sm leading-6 text-muted">A mesa continua usando essa leitura como contexto, nunca como aprovacao cega de execucao.</p>
          </Panel>
          <Panel title="Confianca media" subtitle="Media simples dos votos atuais.">
            <p className="text-4xl font-semibold text-white">{committeeSummary.averageConfidence}%</p>
            <p className="mt-3 text-sm leading-6 text-muted">Confianca alta ajuda a priorizar atencao, mas o ambiente DEMO e os guardrails continuam mandando.</p>
          </Panel>
          <Panel title="Vetos de risco" subtitle="Bloqueios explicitos do comite.">
            <p className="text-4xl font-semibold text-white">{committeeSummary.vetoes}</p>
            <p className="mt-3 text-sm leading-6 text-muted">Qualquer veto precisa aparecer de forma simples para nao abrir espaco para erro de leitura.</p>
          </Panel>
        </div>

        <Panel title="Mesa de votos" subtitle="Cada agente deixa lado, confianca e racional visiveis.">
          <div className="grid gap-4 xl:grid-cols-2">
            {committeeVotes.map((vote) => (
              <article key={vote.id} className="rounded-[24px] border border-white/10 bg-black/20 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-muted">{vote.specialty}</p>
                    <h3 className="mt-2 text-lg font-semibold text-white">{vote.name}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusChip label={traducaoVoto(vote.vote)} tone={tomVoto(vote.vote)} compact />
                    <StatusChip label={`${vote.confidence}%`} tone="neutral" compact />
                    {vote.veto ? <StatusChip label="veto" tone="danger" compact /> : null}
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-muted">{vote.rationale}</p>
              </article>
            ))}
          </div>
        </Panel>
      </div>
    );
  }

  if (section === "trades") {
    const demoPositions = positions.filter((item) => item.environment === "DEMO");
    const openExposure = positions.reduce((total, item) => total + item.exposure, 0);
    const openPnl = positions.reduce((total, item) => total + item.pnl, 0);

    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Trades"
          title="Posicoes, ordens e contexto de execucao"
          description="A tela de trades traduz o que esta aberto, o que ja foi executado e qual parte continua apenas como historico protegido."
          action={<StatusChip label={killSwitchArmed ? "execucao bloqueada" : `${environment} ativo`} tone={killSwitchArmed ? "danger" : environmentTone} />}
        />

        <div className="grid gap-4 xl:grid-cols-3">
          <Panel title="Posicoes abertas" subtitle="Leitura rapida da carteira monitorada.">
            <p className="text-4xl font-semibold text-white">{positions.length}</p>
            <p className="mt-3 text-sm leading-6 text-muted">{demoPositions.length} em DEMO seguem como trilha principal de validacao.</p>
          </Panel>
          <Panel title="Exposicao total" subtitle="Soma da exposicao monitorada agora.">
            <p className="text-4xl font-semibold text-white">{formatCurrency(openExposure)}</p>
            <p className="mt-3 text-sm leading-6 text-muted">A exposicao continua legivel antes de qualquer decisao de aumentar tamanho.</p>
          </Panel>
          <Panel title="PnL aberto" subtitle="Resultado combinado das posicoes ativas.">
            <p className="text-4xl font-semibold text-white">{formatCurrency(openPnl)}</p>
            <p className="mt-3 text-sm leading-6 text-muted">PnL ajuda contexto, mas nunca substitui leitura de risco e ambiente.</p>
          </Panel>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <Panel title="Posicoes monitoradas" subtitle="Exibidas com ambiente, risco e PnL na mesma superficie.">
            <div className="space-y-4">
              {positions.map((position) => (
                <article key={position.id} className="rounded-[24px] border border-white/10 bg-black/20 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusChip label={position.symbol} tone="gold" compact />
                        <StatusChip label={position.side} tone={position.side === "LONG" ? "positive" : "danger"} compact />
                        <StatusChip label={position.environment} tone={position.environment === "REAL" ? "danger" : "positive"} compact />
                      </div>
                      <p className="text-sm leading-6 text-muted">Entrada {formatCurrency(position.entry)} · Mark {formatCurrency(position.mark)} · Tag {position.riskTag}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-white">{formatCurrency(position.pnl)}</p>
                      <p className="mt-1 text-sm text-muted">{position.quantity} unidades · exposicao {formatCurrency(position.exposure)}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Panel>

          <Panel title="Flow recente" subtitle="Ordens abertas e historico executado com separacao clara de ambiente.">
            <div className="space-y-4">
              {orders.map((order) => (
                <article key={order.id} className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusChip label={order.side} tone={order.side === "BUY" ? "positive" : "danger"} compact />
                        <StatusChip label={traducaoOrderStatus(order.status)} tone={tomOrderStatus(order.status)} compact />
                        <StatusChip label={order.environment} tone={order.environment === "REAL" ? "danger" : "positive"} compact />
                      </div>
                      <p className="mt-3 text-sm leading-6 text-muted">
                        {order.symbol} · entrada {formatCurrency(order.entry)}
                        {order.exit ? ` · saida ${formatCurrency(order.exit)}` : ""} · duracao {order.duration}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-white">{order.pnl !== undefined ? formatCurrency(order.pnl) : "PnL pendente"}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.22em] text-muted">{new Date(order.createdAt).toLocaleString("pt-BR")}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    );
  }

  if (section === "risk-control") {
    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Controle de risco"
          title="Menos parametros, mais clareza"
          description="A regra e simples: proteger capital demo, impedir erro silencioso e dificultar qualquer ativacao real sem consciencia."
          action={<StatusChip label={killSwitchArmed ? "Kill switch armado" : "Guardrails ativos"} tone={killSwitchArmed ? "danger" : "gold"} />}
        />

        <div className="grid gap-4 xl:grid-cols-3">
          <Panel title="Perda diaria maxima" subtitle="Quando bate esse limite, a mesa deve parar.">
            <p className="text-4xl font-semibold text-white">{formatCurrency(riskConfig.maxDailyLoss)}</p>
          </Panel>
          <Panel title="Dimensionamento" subtitle="Ajuste automatico por volatilidade.">
            <p className="text-2xl font-semibold text-white capitalize">{riskConfig.positionSizing}</p>
          </Panel>
          <Panel title="Circuit breaker" subtitle="Ativo tanto em DEMO quanto em REAL.">
            <div className="flex items-center justify-between">
              <StatusChip label={riskConfig.circuitBreaker ? "Ativo" : "Desligado"} tone={riskConfig.circuitBreaker ? "positive" : "danger"} />
              <Toggle checked={riskConfig.circuitBreaker} onClick={() => null} />
            </div>
          </Panel>
        </div>

        <Panel title="Ativacao REAL" subtitle="Continua deliberadamente dificil para evitar erro humano.">
          <div className="grid gap-4 md:grid-cols-[1fr_auto]">
            <div className="rounded-[24px] border border-white/10 bg-black/20 p-5 text-sm leading-6 text-muted">
              {realEnabled
                ? "REAL ja foi armado nesta sessao, mas a mesa continua exigindo consciencia do ambiente ativo."
                : "REAL continua bloqueado por padrao. Toda ativacao exige modal dedicado, resumo de risco e confirmacao explicita."}
            </div>
            <ActionButton variant="secondary" onClick={() => requestEnvironmentSwitch("REAL")}>
              Revisar ativacao REAL
            </ActionButton>
          </div>
        </Panel>
      </div>
    );
  }

  if (section === "settings") {
    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Configuracoes"
          title="Defaults operacionais sem espaco para ambiguidade"
          description="Esta area resume os pactos da mesa: DEMO como caminho principal, REAL protegido e leitura operacional sempre visivel."
          action={<StatusChip label={realEnabled ? "REAL armado" : "REAL protegido"} tone={realEnabled ? "danger" : "gold"} />}
        />

        <div className="grid gap-4 xl:grid-cols-3">
          <Panel title="Ambiente ativo" subtitle="Mostrado de forma global e repetido aqui para auditoria rapida.">
            <p className="text-4xl font-semibold text-white">{environment}</p>
            <p className="mt-3 text-sm leading-6 text-muted">{accountLabel}</p>
          </Panel>
          <Panel title="Saldo monitorado" subtitle="Mantido junto do ambiente para reduzir erro humano.">
            <p className="text-4xl font-semibold text-white">{formatCurrency(balance)}</p>
            <p className="mt-3 text-sm leading-6 text-muted">O ambiente muda no topo, mas o valor continua refletindo a conta ligada a essa sessao.</p>
          </Panel>
          <Panel title="Postura da mesa" subtitle="Kill switch e conectividade resumidos em uma leitura so.">
            <div className="flex flex-wrap gap-2">
              <StatusChip label={killSwitchArmed ? "kill switch armado" : "kill switch pronto"} tone={killSwitchArmed ? "danger" : "neutral"} compact />
              <StatusChip label={traducaoStatusConector(connectionStatus)} tone={tomStatusConector(connectionStatus)} compact />
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">
              {killSwitchArmed
                ? "Novas execucoes estao bloqueadas ate o operador liberar a mesa."
                : "A mesa segue em standby protegido, pronta para operar apenas quando o contexto estiver valido."}
            </p>
          </Panel>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
          <Panel title="Mapa de configuracao" subtitle="Os grupos abaixo registram defaults que moldam a operacao da plataforma.">
            <div className="grid gap-4 md:grid-cols-2">
              {settingsGroups.map((group) => (
                <article key={group.title} className="rounded-[24px] border border-white/10 bg-black/20 p-4">
                  <p className="text-xs uppercase tracking-[0.22em] text-muted">{group.title}</p>
                  <div className="mt-3 space-y-2">
                    {group.items.map((item) => (
                      <p key={item} className="text-sm leading-6 text-muted">
                        {item}
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </Panel>

          <Panel title="Guardrails" subtitle="Regras curtas para a plataforma continuar segura e legivel.">
            <div className="space-y-3">
              <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">
                DEMO abre por padrao, com saldo e conta conectada sempre visiveis no shell global.
              </div>
              <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">
                REAL nunca vira default visual ou operacional; ele so entra depois de confirmacao explicita.
              </div>
              <div className="rounded-[22px] border border-white/10 bg-black/20 p-4 text-sm leading-6 text-muted">
                Conectores, risco e auditoria compartilham o mesmo contrato para evitar conflito entre leitura de mercado e capital real.
              </div>
            </div>
          </Panel>
        </div>
      </div>
    );
  }

  if (section === "audit-log") {
    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Auditoria"
          title="Rastro operacional da mesa"
          description="Tudo o que altera ambiente, risco ou conector aparece aqui de forma simples."
        />

        <Panel title="Eventos recentes" subtitle="Trocas de ambiente, testes de conector e guardrails.">
          <div className="space-y-4">
            {auditLog.map((item) => (
              <div key={item.id} className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusChip label={traducaoCategoria(item.category)} tone="gold" compact />
                      <StatusChip label={item.environment} tone={item.environment === "REAL" ? "danger" : "positive"} compact />
                    </div>
                    <p className="text-sm leading-6 text-white">{item.detail}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">{traducaoAtor(item.actor)}</p>
                    <p className="mt-1 text-sm text-muted">{new Date(item.createdAt).toLocaleString("pt-BR")}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    );
  }

  if (section === "strategy-lab") {
    return (
      <div className="space-y-6">
        <SectionIntro
          eyebrow="Strategy Lab"
          title="Fila de setups e modos de operacao"
          description="A mesa mantem as ideias de estrategia em uma superficie separada para nao misturar exploracao com execucao."
        />

        <div className="grid gap-4 xl:grid-cols-3">
          {strategyDeck.map((strategy) => (
            <Panel
              key={strategy.name}
              title={strategy.name}
              subtitle={strategy.description}
              action={<StatusChip label={strategy.status} tone={strategy.status === "Pronta" ? "positive" : strategy.status === "Na fila" ? "gold" : "neutral"} compact />}
            >
              <p className="text-sm leading-6 text-muted">{strategy.edge}</p>
            </Panel>
          ))}
        </div>
      </div>
    );
  }

  return (
    <EmptyState
      title="Modulo oculto para manter a mesa simples"
      description="Esta area continua no projeto, mas a interface principal agora prioriza apenas grafico, entrada, conectores, risco e auditoria."
      action={<ActionButton variant="secondary">Voltar para a mesa</ActionButton>}
    />
  );
}

function InfoRow({
  label,
  value,
  breakAll = false
}: {
  label: string;
  value: string;
  breakAll?: boolean;
}) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-muted">{label}</p>
      <p className={`mt-2 text-sm text-white ${breakAll ? "break-all" : ""}`}>{value}</p>
    </div>
  );
}
