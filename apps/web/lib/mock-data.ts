import type {
  AgentVote,
  AuditLog,
  BrokerConnection,
  EnvironmentMode,
  Order,
  Position,
  RiskConfig,
  TradeSignal
} from "@gold-hand/shared";

export const sidebarSections = [
  "dashboard",
  "ai-committee",
  "trades",
  "strategy-lab",
  "risk-control",
  "connectors",
  "settings",
  "audit-log"
] as const;

export type AppSection = (typeof sidebarSections)[number];

export const environmentBalance: Record<EnvironmentMode, number> = {
  DEMO: 10_000.0,
  REAL: 38_920.41
};

export const environmentAccounts: Record<EnvironmentMode, string> = {
  DEMO: "Binance Spot Demo / 10K USD",
  REAL: "Binance Prime Gold / Main"
};

export const marketPulse = {
  symbol: "PAXGUSDT",
  mappedSource: "XAU/USD ao vivo -> execucao DEMO via PAXGUSDT",
  price: 2364.82,
  change24h: 1.38,
  marketStatus: "ABERTO",
  regime: "Continuacao de tendencia",
  signal: "LONG",
  confidence: 84,
  tradesOpen: 3,
  pnlDay: 128.4,
  winRate: 68.4
};

export const pnlSeries = [
  { time: "08:00", pnl: 280, exposure: 31 },
  { time: "09:00", pnl: 520, exposure: 42 },
  { time: "10:00", pnl: 460, exposure: 38 },
  { time: "11:00", pnl: 880, exposure: 54 },
  { time: "12:00", pnl: 1025, exposure: 48 },
  { time: "13:00", pnl: 1240, exposure: 58 },
  { time: "14:00", pnl: 1388, exposure: 64 },
  { time: "15:00", pnl: 1841, exposure: 72 }
];

export const committeeVotes: AgentVote[] = [
  {
    id: "macro-lead",
    name: "Macro Lead",
    specialty: "juros + regime do dolar",
    vote: "LONG",
    confidence: 82,
    rationale: "A pressao nos juros perdeu forca e o ouro segue absorvendo oferta acima do VWAP intradiario."
  },
  {
    id: "flow-radar",
    name: "Flow Radar",
    specialty: "orderflow",
    vote: "LONG",
    confidence: 78,
    rationale: "O desequilibrio comprador segue firme nos ultimos recuos e o spread continua estavel."
  },
  {
    id: "volatility-guard",
    name: "Volatility Guard",
    specialty: "regime de vol",
    vote: "HOLD",
    confidence: 69,
    rationale: "A volatilidade realizada expandiu rapido; a tendencia e boa, mas a entrada precisa continuar seletiva."
  },
  {
    id: "trend-engine",
    name: "Trend Engine",
    specialty: "tendencia multi-timeframe",
    vote: "LONG",
    confidence: 87,
    rationale: "15m, 1h e 4h mantem estrutura altista com novo reclaim da maxima da sessao."
  },
  {
    id: "liquidity-scout",
    name: "Liquidity Scout",
    specialty: "zonas de liquidez",
    vote: "SHORT",
    confidence: 41,
    rationale: "O preco esta esticado perto da proxima zona de sweep, entao o premio de alta diminuiu."
  },
  {
    id: "risk-manager",
    name: "Risk Manager",
    specialty: "veto de risco da carteira",
    vote: "LONG",
    confidence: 74,
    rationale: "Sem veto. Permitir apenas tamanho reduzido enquanto o drawdown diario estiver abaixo de metade do limite.",
    veto: false
  }
];

export const latestSignal: TradeSignal = {
  id: "signal-001",
  symbol: "PAXGUSDT",
  timeframe: "15m",
  action: "LONG",
  confidence: 84,
  regime: "Continuacao de tendencia",
  thesis: "Comprar recuos acima de 2358.4 enquanto a maioria do comite e o motor de risco seguirem alinhados.",
  generatedAt: "2026-04-13T15:08:00Z"
};

export const positions: Position[] = [
  {
    id: "pos-01",
    symbol: "PAXGUSDT",
    side: "LONG",
    environment: "DEMO",
    quantity: 1.2,
    entry: 2352.12,
    mark: 2364.82,
    pnl: 44.45,
    exposure: 2837.78,
    riskTag: "Setup A+"
  },
  {
    id: "pos-02",
    symbol: "BTCUSDT",
    side: "SHORT",
    environment: "DEMO",
    quantity: 0.025,
    entry: 68210.0,
    mark: 67984.3,
    pnl: 40.63,
    exposure: 1699.61,
    riskTag: "Hedge"
  }
];

export const orders: Order[] = [
  {
    id: "ord-1001",
    symbol: "PAXGUSDT",
    side: "BUY",
    status: "FILLED",
    environment: "DEMO",
    quantity: 0.8,
    entry: 2354.5,
    exit: 2361.8,
    pnl: 14.6,
    duration: "24m",
    createdAt: "2026-04-13T13:48:00Z"
  },
  {
    id: "ord-1002",
    symbol: "PAXGUSDT",
    side: "BUY",
    status: "OPEN",
    environment: "DEMO",
    quantity: 0.4,
    entry: 2360.2,
    duration: "08m",
    createdAt: "2026-04-13T15:00:00Z"
  },
  {
    id: "ord-1003",
    symbol: "ETHUSDT",
    side: "SELL",
    status: "FILLED",
    environment: "REAL",
    quantity: 1.0,
    entry: 3480.2,
    exit: 3464.1,
    pnl: 16.1,
    duration: "41m",
    createdAt: "2026-04-11T14:18:00Z"
  }
];

export const brokerConnections: BrokerConnection[] = [
  {
    id: "conn-demo",
    broker: "Binance",
    accountLabel: "Conta Demo Ouro",
    environment: "DEMO",
    status: "connected",
    lastHeartbeat: "ha 2s",
    apiKeyHint: "....A1DE"
  },
  {
    id: "conn-real",
    broker: "Binance",
    accountLabel: "Conta Real Principal",
    environment: "REAL",
    status: "warning",
    lastHeartbeat: "Nao armada",
    apiKeyHint: "....R9LX"
  }
];

export const riskConfig: RiskConfig = {
  maxDailyLoss: 1800,
  mandatoryStop: true,
  takeProfit: 2.4,
  positionSizing: "ajustado por volatilidade",
  maxOpenPositions: 3,
  cooldownMinutes: 18,
  circuitBreaker: true
};

export const auditSeed: AuditLog[] = [
  {
    id: "log-01",
    category: "environment",
    environment: "DEMO",
    actor: "sistema",
    detail: "A plataforma iniciou em DEMO como ambiente padrao.",
    createdAt: "2026-04-13T13:00:00Z"
  },
  {
    id: "log-02",
    category: "connector",
    environment: "DEMO",
    actor: "operador",
    detail: "O heartbeat do conector demo da Binance foi verificado com sucesso.",
    createdAt: "2026-04-13T13:02:00Z"
  },
  {
    id: "log-03",
    category: "risk",
    environment: "DEMO",
    actor: "risk-engine",
    detail: "O cooldown caiu de 20m para 18m depois da normalizacao da volatilidade.",
    createdAt: "2026-04-13T14:17:00Z"
  }
];

export const connectorChecks = [
  {
    label: "Dados de mercado",
    value: "Saudavel",
    tone: "connected"
  },
  {
    label: "Permissoes de ordem",
    value: "Apenas demo",
    tone: "warning"
  },
  {
    label: "Sincronismo de relogio",
    value: "Alinhado",
    tone: "connected"
  }
];

export const strategyDeck = [
  {
    name: "London Breakout Gold",
    status: "Pronta",
    edge: "+2.1 Sharpe mock",
    description: "Continuacao de momentum com filtros risk-off e gate do comite."
  },
  {
    name: "Mean Revert Fade",
    status: "Somente paper",
    edge: "Precisa de ajuste",
    description: "Fade contra a tendencia nas zonas de liquidez. Desativada para execucao ao vivo."
  },
  {
    name: "Macro Hedge Overlay",
    status: "Na fila",
    edge: "Hedge da carteira",
    description: "Camada de hedge cross-asset usando BTC e proxies de sentimento do DXY."
  }
];

export const settingsGroups = [
  {
    title: "Mapeamento de simbolos",
    items: ["Fonte principal: XAUUSD", "Proxy de execucao: PAXGUSDT", "Ativo de fallback: BTCUSDT"]
  },
  {
    title: "Comportamento de execucao",
    items: ["Sempre iniciar em DEMO", "REAL exige confirmacao premium", "Kill switch persiste entre sessoes"]
  },
  {
    title: "Notificacoes",
    items: ["Slack / Telegram prontos", "Alertas de fill ativados", "Alertas de risco em alta prioridade"]
  }
];


