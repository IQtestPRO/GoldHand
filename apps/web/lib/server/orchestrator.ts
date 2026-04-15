import type { EnvironmentMode } from "@gold-hand/shared";

import { listConnections } from "@/lib/server/platform-state";

const EXECUTION_SYMBOL = process.env.DEFAULT_TRADING_SYMBOL ?? "PAXGUSDT";
const REFERENCE_SYMBOL = "XAU/USD";

function laneState({
  active,
  blocked = false
}: {
  active: boolean;
  blocked?: boolean;
}) {
  if (blocked) return "blocked" as const;
  return active ? "active" : "standby";
}

function connectorReady(environment: EnvironmentMode) {
  const connection = listConnections().find((item) => item.environment === environment);
  return Boolean(connection?.status === "connected" && connection.apiKeyDetected && connection.apiSecretDetected);
}

export function getOrchestratorStatus(environment: EnvironmentMode, paperRunning: boolean, killSwitchArmed: boolean) {
  const connections = listConnections();
  const demoConnection = connections.find((item) => item.environment === "DEMO");
  const demoReady = connectorReady("DEMO");
  const executionStatus = laneState({ active: demoReady && paperRunning, blocked: killSwitchArmed });
  const realGatewayStatus = laneState({ active: environment === "REAL" && !killSwitchArmed, blocked: environment !== "REAL" || killSwitchArmed });

  return {
    id: "gold-hand-codex-operator",
    environment,
    status: laneState({ active: paperRunning, blocked: killSwitchArmed }),
    summary: killSwitchArmed
      ? "Codex Operator travou a execucao e manteve a mesa em postura defensiva."
      : paperRunning
        ? "Prompt Master, skills, GSD, design e execucao DEMO seguem alinhados em uma unica mesa de XAU/USD."
        : "A mesa esta em standby protegido aguardando retomada do motor paper.",
    operator: {
      title: "Codex Operator",
      posture: killSwitchArmed
        ? "Modo defesa: a leitura continua, mas nenhuma execucao demo deve atravessar o kill switch."
        : demoReady
          ? "Modo mesa: o agente coordena contexto, design e execucao demo sem misturar REAL na superficie principal."
          : "Modo bootstrap: o agente mantem a mesa limpa enquanto a conta demo ainda precisa ser validada.",
      promptMaster: "Traduz pedidos vagos em escopo seguro, risco declarado, validacao e criterio de entrega.",
      skillAudit: "seo-audit protege a homepage publica para que o redesign clean nao enfraqueca indexacao nem a mensagem DEMO-first.",
      gsdMode: "GSD organiza a evolucao por fase, verificacao e criterio de pronto antes de abrir nova frente.",
      designMode: "Design segue linguagem de terminal institucional, leitura rapida e foco central no XAU/USD."
    },
    demoDesk: {
      referenceSymbol: REFERENCE_SYMBOL,
      executionSymbol: EXECUTION_SYMBOL,
      connectionStatus: demoConnection?.status ?? "warning",
      accountLabel: demoConnection?.accountLabel ?? "Binance Spot Demo / 10K USD",
      product: demoConnection?.product,
      baseUrl: demoConnection?.baseUrl,
      lastServerTime: demoConnection?.lastServerTime ?? null,
      ready: demoReady && !killSwitchArmed,
      note: killSwitchArmed
        ? "Kill switch armado. O backend demo continua observando a Binance, mas a mesa nao deve enviar ordem."
        : demoReady
          ? `Binance DEMO pronta. ${REFERENCE_SYMBOL} segue como referencia e ${EXECUTION_SYMBOL} permanece como proxy operacional.`
          : "Validar a conta demo da Binance e o heartbeat antes de liberar qualquer botao de execucao."
    },
    playbook: [
      {
        id: "scope",
        title: "Prompt Master",
        description: "Definir escopo, ambiente, risco e validacao antes de tocar em mercado ou layout.",
        status: "active"
      },
      {
        id: "skills",
        title: "Skills",
        description: "Aplicar seo-audit na homepage e manter a narrativa publica enxuta, premium e pt-BR.",
        status: "active"
      },
      {
        id: "gsd",
        title: "GSD",
        description: "Planejar fase, executar por contrato e confirmar que a entrega continua coerente com a mesa.",
        status: "active"
      },
      {
        id: "design",
        title: "Design",
        description: "Priorizar visual de mesa institucional, leitura de tape e grafico dominante para XAU/USD.",
        status: "active"
      },
      {
        id: "execution",
        title: "Demo Binance",
        description: demoReady
          ? "Executar somente em DEMO, com REAL protegido e endpoint alinhado ao ambiente correto."
          : "Manter execucao em espera ate a conta demo responder com autenticacao valida.",
        status: executionStatus
      },
      {
        id: "audit",
        title: "Auditoria",
        description: "Registrar ambiente, conector, risco e eventos de execucao no mesmo rastro operacional.",
        status: "active"
      }
    ],
    lanes: [
      {
        id: "prompt_master",
        label: "Prompt Master",
        status: "active",
        summary: "Orienta escopo, guardrails e criterio de pronto para cada mudanca da mesa."
      },
      {
        id: "skills",
        label: "Skills",
        status: "active",
        summary: "seo-audit cobre a superficie publica e evita ruido entre SEO, copy e operacao."
      },
      {
        id: "gsd",
        label: "GSD",
        status: "active",
        summary: "Mantem fase, verificacao e entrega sob contrato antes de abrir novas frentes."
      },
      {
        id: "design_system",
        label: "Design System",
        status: "active",
        summary: "Empurra a experiencia para um visual clean de terminal institucional, nao para uma landing inflada."
      },
      {
        id: "environment_manager",
        label: "Environment Manager",
        status: "active",
        summary: "DEMO continua default e REAL segue como gateway protegido por confirmacao."
      },
      {
        id: "market_data",
        label: "Market Data",
        status: laneState({ active: paperRunning }),
        summary: `${REFERENCE_SYMBOL} e a referencia visual; ${EXECUTION_SYMBOL} segue como ativo operacional no backend demo.`
      },
      {
        id: "ai_committee",
        label: "AI Committee",
        status: laneState({ active: paperRunning }),
        summary: "Comite traduz regime, risco e direcao em BUY, SELL ou WAIT antes da execucao."
      },
      {
        id: "risk_engine",
        label: "Risk Engine",
        status: killSwitchArmed ? "blocked" : "active",
        summary: killSwitchArmed
          ? "Risco travou a mesa e manteve a plataforma em defensiva."
          : "Risco continua ativo para impedir confusao entre DEMO e REAL."
      },
      {
        id: "execution_engine",
        label: "Execution Engine",
        status: executionStatus,
        summary: killSwitchArmed
          ? "Execucao travada pelo kill switch."
          : demoReady
            ? "Execucao liberada somente em DEMO com Binance autenticada."
            : "Execucao em espera enquanto a demo nao valida as credenciais."
      },
      {
        id: "audit_log",
        label: "Audit Log",
        status: "active",
        summary: "Toda troca de ambiente, teste de conector e evento operacional deixa rastro visivel."
      },
      {
        id: "real_gateway",
        label: "REAL Gateway",
        status: realGatewayStatus,
        summary: environment === "REAL"
          ? "REAL foi armado, mas continua cercado por guardrails e revisao explicita."
          : "REAL existe na arquitetura, mas permanece fora do fluxo natural da mesa."
      }
    ]
  };
}
