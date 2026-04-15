import type { EnvironmentMode } from "@gold-hand/shared";

import { getLatestSignalSnapshot, type MarketSignalSnapshot } from "@/lib/server/market";

type AnalysisKey = `${EnvironmentMode}:${string}:${string}`;

type AnalysisCacheEntry = {
  params: {
    environment: EnvironmentMode;
    symbol?: string;
    interval: string;
  };
  snapshot: MarketSignalSnapshot | null;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorMessage: string | null;
  refreshing: boolean;
  timer: NodeJS.Timeout | null;
};

type AnalysisStore = {
  entries: Record<string, AnalysisCacheEntry>;
};

declare global {
  var __goldHandContinuousAnalysis: AnalysisStore | undefined;
}

const REFRESH_INTERVAL_MS = 12_000;

function keyFor({
  environment,
  symbol,
  interval
}: {
  environment: EnvironmentMode;
  symbol?: string;
  interval: string;
}) {
  return `${environment}:${symbol ?? "default"}:${interval}` as AnalysisKey;
}

function getStore(): AnalysisStore {
  if (!globalThis.__goldHandContinuousAnalysis) {
    globalThis.__goldHandContinuousAnalysis = {
      entries: {}
    };
  }

  return globalThis.__goldHandContinuousAnalysis;
}

async function refreshEntry(entry: AnalysisCacheEntry) {
  if (entry.refreshing) return entry.snapshot;

  entry.refreshing = true;

  try {
    const snapshot = await getLatestSignalSnapshot(entry.params);
    entry.snapshot = {
      ...snapshot,
      analysisMode: "continuous",
      analysisHeartbeatAt: new Date().toISOString()
    };
    entry.lastSuccessAt = entry.snapshot.analysisHeartbeatAt;
    entry.lastErrorAt = null;
    entry.lastErrorMessage = null;
    return entry.snapshot;
  } catch (error) {
    entry.lastErrorAt = new Date().toISOString();
    entry.lastErrorMessage = error instanceof Error ? error.message : "Falha desconhecida no loop de analise.";

    if (entry.snapshot) {
      entry.snapshot = {
        ...entry.snapshot,
        analysisMode: "continuous",
        analysisHeartbeatAt: new Date().toISOString(),
        chartStatusLabel: "analise continua ativa, mas ultima leitura falhou"
      };
    }

    throw error;
  } finally {
    entry.refreshing = false;
  }
}

function ensureEntry(params: { environment: EnvironmentMode; symbol?: string; interval: string }) {
  const store = getStore();
  const key = keyFor(params);
  const existing = store.entries[key];

  if (existing) {
    return existing;
  }

  const created: AnalysisCacheEntry = {
    params,
    snapshot: null,
    lastSuccessAt: null,
    lastErrorAt: null,
    lastErrorMessage: null,
    refreshing: false,
    timer: null
  };

  created.timer = setInterval(() => {
    void refreshEntry(created).catch(() => null);
  }, REFRESH_INTERVAL_MS);

  store.entries[key] = created;
  void refreshEntry(created).catch(() => null);
  return created;
}

export async function getContinuousSignalSnapshot(params: {
  environment: EnvironmentMode;
  symbol?: string;
  interval: string;
}) {
  const entry = ensureEntry(params);

  if (!entry.snapshot) {
    try {
      await refreshEntry(entry);
    } catch {
      // The background loop may still be warming up.
    }
  }

  if (!entry.snapshot) {
    const fallback = await getLatestSignalSnapshot(params);
    entry.snapshot = {
      ...fallback,
      analysisMode: "continuous",
      analysisHeartbeatAt: new Date().toISOString(),
      chartStatusLabel: `${fallback.chartStatusLabel} - loop inicializando`
    };
    entry.lastSuccessAt = entry.snapshot.analysisHeartbeatAt;
    entry.lastErrorAt = null;
    entry.lastErrorMessage = null;
  }

  return {
    signal: entry.snapshot,
    engine: {
      active: true,
      refreshIntervalMs: REFRESH_INTERVAL_MS,
      lastSuccessAt: entry.lastSuccessAt,
      lastErrorAt: entry.lastErrorAt,
      lastErrorMessage: entry.lastErrorMessage
    }
  };
}
