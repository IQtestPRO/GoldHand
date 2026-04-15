import type { EnvironmentMode, TradeDirection } from "@gold-hand/shared";

export type MarketFeatures = {
  interval: string;
  currentPrice: number;
  lastClose: number;
  previousClose: number;
  changePercent: number;
  momentumPercent: number;
  fastAverage: number;
  slowAverage: number;
  atr: number;
  sessionLow: number;
  sessionHigh: number;
  sessionPosition: number;
  volumePressure: number;
  stretch: boolean;
  regime: string;
  marketStatus: string;
  trendStrength: number;
  momentumStrength: number;
  updatedAt: string;
};

export type RawSignalPlan = {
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
};

export type RiskDecision = {
  action: TradeDirection;
  confidence: number;
  approval: "approved" | "watch" | "blocked";
  executionReady: boolean;
  summary: string;
  guardrails: string[];
};

export type DecisionTrailItem = {
  createdAt: string;
  action: TradeDirection;
  confidence: number;
  waitStreak: number;
  waitOverrideActive: boolean;
};

export type DecisionJournalEntry = {
  id: string;
  createdAt: string;
  environment: EnvironmentMode;
  symbol: string;
  interval: string;
  marketSource: EnvironmentMode;
  action: TradeDirection;
  confidence: number;
  approval: RiskDecision["approval"];
  executionReady: boolean;
  chartRealtimeVerified: boolean;
  chartStatusLabel: string;
  marketDataAgeSeconds: number;
  marketStatus: string;
  regime: string;
  riskReward: number;
  memoryLevel: string;
  currentPatternWinRate: number;
  overallWinRate: number;
  waitStreak: number;
  waitLimit: number;
  waitOverrideActive: boolean;
  waitOverrideReason?: string | null;
};
