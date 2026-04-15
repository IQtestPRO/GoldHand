import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import type { EnvironmentMode, MarketCandle, TradeDirection } from "@gold-hand/shared";

type StudyOutcome = "open" | "win" | "loss" | "neutral" | "mixed";

type StudySignalContext = {
  environment: EnvironmentMode;
  interval: string;
  action: TradeDirection;
  confidence: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  regime: string;
  marketStatus: string;
  changePercent: number;
  updatedAt: string;
  referenceLabel: string;
  executionSymbol: string;
};

type StudyObservation = {
  id: string;
  fingerprint: string;
  createdAt: string;
  resolvedAt: string | null;
  anchorTime: string;
  environment: EnvironmentMode;
  interval: string;
  action: TradeDirection;
  confidence: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  regime: string;
  marketStatus: string;
  changePercent: number;
  patternKey: string;
  patternLabel: string;
  referenceLabel: string;
  executionSymbol: string;
  horizonBars: number;
  outcome: StudyOutcome;
  resultR: number | null;
};

type StudyStore = {
  version: number;
  createdAt: string;
  updatedAt: string;
  observations: StudyObservation[];
  archivedPatterns: ArchivedPatternRollup[];
};

type PatternRollup = {
  key: string;
  label: string;
  resolved: number;
  wins: number;
  losses: number;
  neutral: number;
  mixed: number;
  totalR: number;
  averageR: number;
  winRate: number;
  lastSeenAt: string;
};

type ArchivedPatternRollup = {
  key: string;
  label: string;
  resolved: number;
  wins: number;
  losses: number;
  neutral: number;
  mixed: number;
  totalR: number;
  lastSeenAt: string;
};

export type StudyMemorySnapshot = {
  studiedDays: number;
  studiedCandles: number;
  persisted: boolean;
  storagePath: string;
  totalObservations: number;
  resolvedObservations: number;
  openObservations: number;
  overallWinRate: number;
  overallAverageR: number;
  currentPatternLabel: string;
  currentPatternSamples: number;
  currentPatternWinRate: number;
  bestPatternLabel: string;
  bestPatternWinRate: number;
  biasLabel: string;
  memoryLevel: "aprendendo" | "estavel" | "maduro";
  archivedPatterns: number;
  retentionLabel: string;
  lastLesson: string;
  lessons: string[];
  updatedAt: string;
};

function directionLabelFor(action: TradeDirection) {
  return action === "LONG" ? "compras" : action === "SHORT" ? "vendas" : "espera";
}

function nowIso() {
  return new Date().toISOString();
}

function round(value: number, digits = 2) {
  return Number(value.toFixed(digits));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function parseIntervalMinutes(interval: string) {
  const match = interval.trim().match(/^(\d+)(m|h|d)$/i);
  if (!match) return 15;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  if (unit === "m") return amount;
  if (unit === "h") return amount * 60;
  if (unit === "d") return amount * 60 * 24;
  return 15;
}

function resolveWorkspaceRoot() {
  let cursor = process.cwd();

  for (let depth = 0; depth < 6; depth += 1) {
    if (fs.existsSync(path.join(cursor, "pnpm-workspace.yaml"))) {
      return cursor;
    }

    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }

  return path.resolve(process.cwd(), "..", "..");
}

function storageFile() {
  const root = resolveWorkspaceRoot();
  return path.join(root, ".runtime", "study-memory.json");
}

function storagePathLabel() {
  return ".runtime/study-memory.json";
}

function initialStore(): StudyStore {
  return {
    version: 2,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    observations: [],
    archivedPatterns: []
  };
}

function readStore() {
  const target = storageFile();
  if (!fs.existsSync(target)) {
    return initialStore();
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(target, "utf8")) as StudyStore;
    return {
      ...initialStore(),
      ...parsed,
      observations: Array.isArray(parsed.observations)
        ? parsed.observations.map((item) => ({
            ...item,
            patternLabel: observationPatternLabel(item)
          }))
        : [],
      archivedPatterns: Array.isArray(parsed.archivedPatterns) ? parsed.archivedPatterns : []
    };
  } catch {
    return initialStore();
  }
}

function writeStore(store: StudyStore) {
  const target = storageFile();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(store, null, 2));
}

function patternKeyFor(context: StudySignalContext) {
  const direction = context.action;
  const marketBucket =
    Math.abs(context.changePercent) >= 1.2
      ? "impulso"
      : Math.abs(context.changePercent) >= 0.45
        ? "direcional"
        : "equilibrado";

  const regimeBucket = context.regime.toLowerCase().includes("alta")
    ? "alta"
    : context.regime.toLowerCase().includes("vendedora") || context.regime.toLowerCase().includes("short")
      ? "baixa"
      : "faixa";

  return `${context.interval}|${direction}|${regimeBucket}|${marketBucket}`;
}

function patternLabelFor(context: StudySignalContext) {
  const directionLabel = directionLabelFor(context.action);
  const marketLabel = context.marketStatus.replace(/^Mercado\s+/i, "").toLowerCase();

  return `${directionLabel} ${context.interval} em contexto ${marketLabel}`;
}

function observationPatternLabel(observation: Pick<StudyObservation, "action" | "interval" | "marketStatus">) {
  const directionLabel = directionLabelFor(observation.action);
  const marketLabel = observation.marketStatus.replace(/^Mercado\s+/i, "").toLowerCase();

  return `${directionLabel} ${observation.interval} em contexto ${marketLabel}`;
}

function fingerprintFor(context: StudySignalContext) {
  return [
    context.environment,
    context.interval,
    context.action,
    context.executionSymbol,
    context.updatedAt,
    round(context.entryPrice),
    round(context.stopLoss),
    round(context.takeProfit)
  ].join("|");
}

function horizonBarsFor(interval: string) {
  const minutes = parseIntervalMinutes(interval);
  const twelveHours = Math.max(8, Math.round((12 * 60) / minutes));
  return clamp(twelveHours, 8, 72);
}

function createObservation(context: StudySignalContext): StudyObservation {
  return {
    id: randomUUID(),
    fingerprint: fingerprintFor(context),
    createdAt: nowIso(),
    resolvedAt: null,
    anchorTime: context.updatedAt,
    environment: context.environment,
    interval: context.interval,
    action: context.action,
    confidence: context.confidence,
    entryPrice: context.entryPrice,
    stopLoss: context.stopLoss,
    takeProfit: context.takeProfit,
    regime: context.regime,
    marketStatus: context.marketStatus,
    changePercent: context.changePercent,
    patternKey: patternKeyFor(context),
    patternLabel: patternLabelFor(context),
    referenceLabel: context.referenceLabel,
    executionSymbol: context.executionSymbol,
    horizonBars: horizonBarsFor(context.interval),
    outcome: "open",
    resultR: null
  };
}

function sortCandles(candles: MarketCandle[]) {
  return [...candles].sort((left, right) => new Date(left.time).getTime() - new Date(right.time).getTime());
}

function resolveObservation(observation: StudyObservation, candles: MarketCandle[]): StudyObservation {
  if (observation.outcome !== "open") {
    return observation;
  }

  const laterCandles = candles.filter((candle) => new Date(candle.time).getTime() > new Date(observation.anchorTime).getTime());
  if (!laterCandles.length) {
    return observation;
  }

  const reviewCandles = laterCandles.slice(0, observation.horizonBars);
  const riskPerUnit = Math.max(Math.abs(observation.entryPrice - observation.stopLoss), 0.0001);

  for (const candle of reviewCandles) {
    const hitTarget =
      observation.action === "LONG"
        ? candle.high >= observation.takeProfit
        : candle.low <= observation.takeProfit;
    const hitStop =
      observation.action === "LONG"
        ? candle.low <= observation.stopLoss
        : candle.high >= observation.stopLoss;

    if (hitTarget && hitStop) {
      return {
        ...observation,
        outcome: "mixed",
        resultR: 0,
        resolvedAt: candle.time
      };
    }

    if (hitTarget) {
      return {
        ...observation,
        outcome: "win",
        resultR: round(Math.abs(observation.takeProfit - observation.entryPrice) / riskPerUnit, 2),
        resolvedAt: candle.time
      };
    }

    if (hitStop) {
      return {
        ...observation,
        outcome: "loss",
        resultR: -1,
        resolvedAt: candle.time
      };
    }
  }

  if (reviewCandles.length < observation.horizonBars) {
    return observation;
  }

  const lastCandle = reviewCandles.at(-1);
  if (!lastCandle) {
    return observation;
  }

  const directionalR =
    observation.action === "LONG"
      ? (lastCandle.close - observation.entryPrice) / riskPerUnit
      : (observation.entryPrice - lastCandle.close) / riskPerUnit;

  const normalizedR = round(directionalR, 2);
  const outcome: StudyOutcome =
    Math.abs(normalizedR) < 0.2 ? "neutral" : normalizedR > 0 ? "win" : "loss";

  return {
    ...observation,
    outcome,
    resultR: normalizedR,
    resolvedAt: lastCandle.time
  };
}

function mergeArchivedPattern(target: ArchivedPatternRollup, observation: StudyObservation) {
  target.resolved += 1;
  if (observation.outcome === "win") target.wins += 1;
  if (observation.outcome === "loss") target.losses += 1;
  if (observation.outcome === "neutral") target.neutral += 1;
  if (observation.outcome === "mixed") target.mixed += 1;
  target.totalR += observation.resultR ?? 0;

  if (new Date(observation.createdAt).getTime() > new Date(target.lastSeenAt).getTime()) {
    target.lastSeenAt = observation.createdAt;
  }
}

function compactStore(store: StudyStore) {
  const archiveCutoff = Date.now() - 45 * 24 * 60 * 60 * 1000;
  const archiveMap = new Map<string, ArchivedPatternRollup>(
    store.archivedPatterns.map((item) => [item.key, { ...item }])
  );

  const keptResolved: StudyObservation[] = [];
  const openObservations: StudyObservation[] = [];

  for (const observation of store.observations) {
    if (observation.outcome === "open") {
      openObservations.push(observation);
      continue;
    }

    const createdAt = new Date(observation.createdAt).getTime();
    if (createdAt < archiveCutoff) {
      const archived = archiveMap.get(observation.patternKey) ?? {
        key: observation.patternKey,
        label: observation.patternLabel,
        resolved: 0,
        wins: 0,
        losses: 0,
        neutral: 0,
        mixed: 0,
        totalR: 0,
        lastSeenAt: observation.createdAt
      };
      mergeArchivedPattern(archived, observation);
      archiveMap.set(observation.patternKey, archived);
      continue;
    }

    keptResolved.push(observation);
  }

  const sortedResolved = keptResolved.sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
  );
  const keptRecentResolved = sortedResolved.slice(0, 500);
  const overflowResolved = sortedResolved.slice(500);
  for (const observation of overflowResolved) {
    const archived = archiveMap.get(observation.patternKey) ?? {
      key: observation.patternKey,
      label: observation.patternLabel,
      resolved: 0,
      wins: 0,
      losses: 0,
      neutral: 0,
      mixed: 0,
      totalR: 0,
      lastSeenAt: observation.createdAt
    };
    mergeArchivedPattern(archived, observation);
    archiveMap.set(observation.patternKey, archived);
  }

  store.observations = [...openObservations, ...keptRecentResolved].sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
  );
  store.archivedPatterns = [...archiveMap.values()].sort(
    (left, right) => new Date(right.lastSeenAt).getTime() - new Date(left.lastSeenAt).getTime()
  );
}

function buildRollups(observations: StudyObservation[], archivedPatterns: ArchivedPatternRollup[]) {
  const map = new Map<string, PatternRollup>();

  for (const archived of archivedPatterns) {
    map.set(archived.key, {
      ...archived,
      averageR: archived.resolved ? round(archived.totalR / archived.resolved, 2) : 0,
      winRate: archived.resolved ? round((archived.wins / archived.resolved) * 100, 1) : 0
    });
  }

  for (const item of observations) {
    const current = map.get(item.patternKey) ?? {
      key: item.patternKey,
      label: item.patternLabel,
      resolved: 0,
      wins: 0,
      losses: 0,
      neutral: 0,
      mixed: 0,
      totalR: 0,
      averageR: 0,
      winRate: 0,
      lastSeenAt: item.createdAt
    };

    if (new Date(item.createdAt).getTime() > new Date(current.lastSeenAt).getTime()) {
      current.lastSeenAt = item.createdAt;
    }

    current.label = item.patternLabel;

    if (item.outcome !== "open") {
      current.resolved += 1;
      if (item.outcome === "win") current.wins += 1;
      if (item.outcome === "loss") current.losses += 1;
      if (item.outcome === "neutral") current.neutral += 1;
      if (item.outcome === "mixed") current.mixed += 1;
      current.totalR += item.resultR ?? 0;
    }

    map.set(item.patternKey, current);
  }

  return [...map.values()].map((item) => ({
    ...item,
    averageR: item.resolved ? round(item.totalR / item.resolved, 2) : 0,
    winRate: item.resolved ? round((item.wins / item.resolved) * 100, 1) : 0
  }));
}

function buildBiasLabel(candles: MarketCandle[]) {
  const first = candles.at(0)?.close ?? 0;
  const last = candles.at(-1)?.close ?? 0;
  if (!first || !last) return "Sem bias suficiente";

  const change = ((last - first) / first) * 100;
  if (change >= 1.1) return "Bias de alta nos 7 dias";
  if (change <= -1.1) return "Bias de baixa nos 7 dias";
  if (Math.abs(change) >= 0.35) return "Bias direcional curto";
  return "Mercado lateral nos 7 dias";
}

function buildLessons({
  context,
  resolvedCount,
  overallWinRate,
  overallAverageR,
  currentPattern,
  adaptedAction,
  candles,
  archivedPatterns
}: {
  context: StudySignalContext;
  resolvedCount: number;
  overallWinRate: number;
  overallAverageR: number;
  currentPattern?: PatternRollup;
  adaptedAction: TradeDirection;
  candles: MarketCandle[];
  archivedPatterns: number;
}) {
  const lessons: string[] = [];

  lessons.push(`O bot releu ${candles.length} candles dos ultimos 7 dias antes de opinar agora.`);

  if (currentPattern && currentPattern.resolved > 0) {
    lessons.push(
      `Setups parecidos com este fecharam ${currentPattern.winRate}% de acerto e media ${currentPattern.averageR}R na memoria salva.`
    );
  } else {
    lessons.push("Esse setup ainda esta formando memoria propria; o bot segue mais conservador ate ganhar mais amostra.");
  }

  if (adaptedAction === "HOLD" && context.action !== "HOLD") {
    lessons.push("A memoria vetou a entrada agora porque setups parecidos ainda nao provaram vantagem suficiente.");
  } else if (resolvedCount === 0) {
    lessons.push("A memoria acabou de nascer nesta mesa e vai ficar mais inteligente conforme novos trades forem sendo observados.");
  } else if (overallWinRate > 56 && overallAverageR > 0) {
    lessons.push("A memoria geral continua saudavel, entao o bot aceita ser um pouco mais confiante quando o contexto encaixa.");
  } else if (overallWinRate < 46) {
    lessons.push("A memoria geral ficou mais defensiva, entao o bot segura a mao e exige contexto melhor antes de entrar.");
  } else {
    lessons.push("A memoria segue lapidando o modelo em tempo real sem apagar estudos antigos.");
  }

  if (archivedPatterns > 0) {
    lessons.push("A memoria antiga foi compactada em padroes agregados para continuar util sem crescer sem limite.");
  }

  return lessons;
}

export async function refreshStudyMemory({
  context,
  candles
}: {
  context: StudySignalContext;
  candles: MarketCandle[];
}) {
  const orderedCandles = sortCandles(candles);
  const store = readStore();

  store.observations = store.observations.map((observation) =>
    observation.executionSymbol === context.executionSymbol && observation.interval === context.interval
      ? resolveObservation(observation, orderedCandles)
      : observation
  );

  if (context.action !== "HOLD") {
    const fingerprint = fingerprintFor(context);
    const alreadyTracked = store.observations.some((item) => item.fingerprint === fingerprint);

    if (!alreadyTracked) {
      store.observations.unshift(createObservation(context));
    }
  }

  compactStore(store);
  store.updatedAt = nowIso();
  writeStore(store);

  const open = store.observations.filter((item) => item.outcome === "open");
  const rollups = buildRollups(store.observations, store.archivedPatterns);
  const currentPattern = rollups.find((item) => item.key === patternKeyFor(context));
  const bestPattern =
    [...rollups]
      .filter((item) => item.resolved >= 3)
      .sort((left, right) => right.winRate - left.winRate || right.averageR - left.averageR)[0] ??
    currentPattern;

  const totals = rollups.reduce(
    (accumulator, item) => ({
      resolved: accumulator.resolved + item.resolved,
      wins: accumulator.wins + item.wins,
      totalR: accumulator.totalR + item.totalR
    }),
    { resolved: 0, wins: 0, totalR: 0 }
  );

  const overallWinRate = totals.resolved
    ? round((totals.wins / totals.resolved) * 100, 1)
    : 0;
  const overallAverageR = totals.resolved
    ? round(totals.totalR / totals.resolved, 2)
    : 0;

  let adaptedAction = context.action;
  let confidenceAdjustment = 0;

  if (currentPattern?.resolved) {
    if (currentPattern.winRate >= 60) {
      confidenceAdjustment += Math.min(6, Math.round((currentPattern.winRate - 54) / 4));
    }

    if (currentPattern.winRate <= 45) {
      confidenceAdjustment -= Math.min(9, Math.round((48 - currentPattern.winRate) / 2.5));
    }

    if (currentPattern.averageR >= 0.7) confidenceAdjustment += 2;
    if (currentPattern.averageR <= -0.15) confidenceAdjustment -= 3;

    if (currentPattern.resolved >= 6 && currentPattern.winRate < 40 && context.action !== "HOLD") {
      adaptedAction = "HOLD";
    }
  }

  if (totals.resolved >= 12) {
    if (overallWinRate >= 58 && overallAverageR > 0.15) confidenceAdjustment += 2;
    if (overallWinRate <= 45 || overallAverageR < 0) confidenceAdjustment -= 2;
  }

  const confidence = clamp(context.confidence + confidenceAdjustment, 45, 94);
  const lessons = buildLessons({
    context,
    resolvedCount: totals.resolved,
    overallWinRate,
    overallAverageR,
    currentPattern,
    adaptedAction,
    candles: orderedCandles,
    archivedPatterns: store.archivedPatterns.length
  });

  const snapshot: StudyMemorySnapshot = {
    studiedDays: 7,
    studiedCandles: orderedCandles.length,
    persisted: true,
    storagePath: storagePathLabel(),
    totalObservations: open.length + totals.resolved,
    resolvedObservations: totals.resolved,
    openObservations: open.length,
    overallWinRate,
    overallAverageR,
    currentPatternLabel: currentPattern?.label ?? patternLabelFor(context),
    currentPatternSamples: currentPattern?.resolved ?? 0,
    currentPatternWinRate: currentPattern?.winRate ?? 0,
    bestPatternLabel: bestPattern?.label ?? "Ainda formando memoria",
    bestPatternWinRate: bestPattern?.winRate ?? 0,
    biasLabel: buildBiasLabel(orderedCandles),
    memoryLevel: totals.resolved >= 40 ? "maduro" : totals.resolved >= 12 ? "estavel" : "aprendendo",
    archivedPatterns: store.archivedPatterns.length,
    retentionLabel:
      store.archivedPatterns.length > 0
        ? "memoria compactada por padroes"
        : "memoria recente em resolucao completa",
    lastLesson: lessons[lessons.length - 1] ?? "Memoria viva atualizada.",
    lessons,
    updatedAt: store.updatedAt
  };

  return {
    adaptedAction,
    adaptedConfidence: confidence,
    study: snapshot
  };
}
