export type EnvironmentMode = "DEMO" | "REAL";
export type TradeDirection = "LONG" | "SHORT" | "HOLD";
export type MarketStatus = "OPEN" | "RANGE" | "VOLATILE";
export type ConnectionStatus = "connected" | "warning" | "offline";
export type OrchestratorLaneStatus = "active" | "standby" | "blocked";

export interface BrokerConnection {
  id: string;
  broker: "Binance" | string;
  accountLabel: string;
  environment: EnvironmentMode;
  status: ConnectionStatus;
  lastHeartbeat: string;
  apiKeyHint: string;
  secretHint?: string;
  product?: "spot" | "futures";
  apiKeyDetected?: boolean;
  apiSecretDetected?: boolean;
  baseUrl?: string;
  wsUrl?: string;
  lastServerTime?: string | null;
  lastMessage?: string;
}

export interface EnvironmentState {
  current: EnvironmentMode;
  target: EnvironmentMode;
  realEnabled: boolean;
  confirmationRequired: boolean;
  connectionStatus: ConnectionStatus;
  currentBalance: number;
  connectedAccount: string;
  killSwitchArmed: boolean;
  paperRunning?: boolean;
}

export interface OrchestratorLane {
  id: string;
  label: string;
  status: OrchestratorLaneStatus;
}

export interface OrchestratorStatus {
  id: string;
  environment: EnvironmentMode;
  status: OrchestratorLaneStatus;
  lanes: OrchestratorLane[];
  summary: string;
}

export interface MarketCandle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface FeatureSnapshot {
  regime: string;
  sessionBias: string;
  volatility: number;
  momentum: number;
  liquidityScore: number;
}

export interface AgentVote {
  id: string;
  name: string;
  specialty: string;
  vote: TradeDirection;
  confidence: number;
  rationale: string;
  veto?: boolean;
}

export interface TradeSignal {
  id: string;
  symbol: string;
  timeframe: string;
  action: TradeDirection;
  confidence: number;
  regime: string;
  thesis: string;
  generatedAt: string;
}

export interface Order {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  status: "OPEN" | "FILLED" | "CANCELLED" | "REJECTED";
  environment: EnvironmentMode;
  quantity: number;
  entry: number;
  exit?: number;
  pnl?: number;
  duration: string;
  createdAt: string;
}

export interface Position {
  id: string;
  symbol: string;
  side: "LONG" | "SHORT";
  environment: EnvironmentMode;
  quantity: number;
  entry: number;
  mark: number;
  pnl: number;
  exposure: number;
  riskTag: string;
}

export interface ExecutionEvent {
  id: string;
  environment: EnvironmentMode;
  type: string;
  message: string;
  createdAt: string;
}

export interface RiskConfig {
  maxDailyLoss: number;
  mandatoryStop: boolean;
  takeProfit: number;
  positionSizing: string;
  maxOpenPositions: number;
  cooldownMinutes: number;
  circuitBreaker: boolean;
}

export interface StrategyConfig {
  symbol: string;
  timeframe: string;
  executionMode: EnvironmentMode;
  allowWeekendReview: boolean;
  notifyOnFill: boolean;
}

export interface AuditLog {
  id: string;
  category: string;
  environment: EnvironmentMode;
  actor: string;
  detail: string;
  createdAt: string;
}
