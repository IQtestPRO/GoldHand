import type { AuditLog, BrokerConnection, ConnectionStatus, EnvironmentMode, EnvironmentState } from "@gold-hand/shared";

import { ensureWorkspaceEnvLoaded } from "@/lib/server/env";
import { getEnvironmentDiagnostics } from "@/lib/server/binance";

ensureWorkspaceEnvLoaded();

const DEMO_BALANCE = 10_000;
const REAL_BALANCE = 38_920.41;

type PlatformStore = {
  environment: EnvironmentState;
  connections: Record<EnvironmentMode, BrokerConnection>;
  balances: Record<EnvironmentMode, number>;
  auditLog: AuditLog[];
};

declare global {
  var __goldHandPlatformStore: PlatformStore | undefined;
}

function nowIso() {
  return new Date().toISOString();
}

function appendLog(store: PlatformStore, category: string, environment: EnvironmentMode, detail: string, actor = "sistema") {
  store.auditLog.unshift({
    id: crypto.randomUUID(),
    category,
    environment,
    actor,
    detail,
    createdAt: nowIso()
  });
}

export function recordAuditEvent({
  category,
  environment,
  detail,
  actor = "sistema"
}: {
  category: string;
  environment: EnvironmentMode;
  detail: string;
  actor?: string;
}) {
  const store = getPlatformStore();
  appendLog(store, category, environment, detail, actor);
}

function balancesFor(environment: EnvironmentMode) {
  return environment === "DEMO" ? DEMO_BALANCE : REAL_BALANCE;
}

function initialStore(): PlatformStore {
  const demoDiagnostics = getEnvironmentDiagnostics("DEMO");
  const realDiagnostics = getEnvironmentDiagnostics("REAL");

  const environment: EnvironmentState = {
    current: "DEMO",
    target: "DEMO",
    realEnabled: false,
    confirmationRequired: true,
    connectionStatus: "warning",
    currentBalance: DEMO_BALANCE,
    connectedAccount: "Binance Spot Demo / 10K USD",
    killSwitchArmed: false,
    paperRunning: true
  };

  const connections: Record<EnvironmentMode, BrokerConnection> = {
    DEMO: {
      id: "conn-demo",
      broker: "Binance",
      accountLabel: demoDiagnostics.product === "futures" ? "Binance Futures Demo" : "Binance Spot Demo / 10K USD",
      environment: "DEMO",
      status: "warning",
      lastHeartbeat: "aguardando teste",
      apiKeyHint: demoDiagnostics.apiKeyHint,
      secretHint: demoDiagnostics.secretHint,
      product: demoDiagnostics.product,
      apiKeyDetected: demoDiagnostics.apiKeyDetected,
      apiSecretDetected: demoDiagnostics.apiSecretDetected,
      baseUrl: demoDiagnostics.baseUrl,
      wsUrl: demoDiagnostics.wsUrl,
      lastServerTime: null,
      lastMessage: demoDiagnostics.environmentConsistent ? "Demo pronta para validacao." : demoDiagnostics.warnings.join(" ")
    },
    REAL: {
      id: "conn-real",
      broker: "Binance",
      accountLabel: realDiagnostics.product === "futures" ? "Binance Futures Real" : "Binance Spot Real",
      environment: "REAL",
      status: "warning",
      lastHeartbeat: "desabilitado por padrao",
      apiKeyHint: realDiagnostics.apiKeyHint,
      secretHint: realDiagnostics.secretHint,
      product: realDiagnostics.product,
      apiKeyDetected: realDiagnostics.apiKeyDetected,
      apiSecretDetected: realDiagnostics.apiSecretDetected,
      baseUrl: realDiagnostics.baseUrl,
      wsUrl: realDiagnostics.wsUrl,
      lastServerTime: null,
      lastMessage: realDiagnostics.environmentConsistent
        ? "Modo REAL existe na plataforma, mas com ativacao protegida."
        : realDiagnostics.warnings.join(" ")
    }
  };

  return {
    environment,
    connections,
    balances: {
      DEMO: DEMO_BALANCE,
      REAL: REAL_BALANCE
    },
    auditLog: [
      {
        id: crypto.randomUUID(),
        category: "environment",
        environment: "DEMO",
        actor: "sistema",
        detail: "Plataforma local iniciou em DEMO com saldo demo de 10 mil USD.",
        createdAt: nowIso()
      }
    ]
  };
}

export function getPlatformStore(): PlatformStore {
  if (!globalThis.__goldHandPlatformStore) {
    globalThis.__goldHandPlatformStore = initialStore();
  }

  return globalThis.__goldHandPlatformStore;
}

export function getCurrentEnvironment(): EnvironmentState {
  const store = getPlatformStore();
  const currentConnection = store.connections[store.environment.current];

  return {
    ...store.environment,
    currentBalance: store.balances[store.environment.current] ?? balancesFor(store.environment.current),
    connectedAccount: currentConnection.accountLabel,
    connectionStatus: store.environment.killSwitchArmed ? "offline" : currentConnection.status
  };
}

export function listConnections(): BrokerConnection[] {
  const store = getPlatformStore();
  return [store.connections.DEMO, store.connections.REAL].map((connection) => ({ ...connection }));
}

export function listAuditLog(): AuditLog[] {
  return getPlatformStore().auditLog.map((item) => ({ ...item }));
}

export function switchEnvironment(target: EnvironmentMode, acknowledgedRealRisk: boolean): EnvironmentState {
  const store = getPlatformStore();

  if (target === "REAL" && !acknowledgedRealRisk) {
    throw new Error("O ambiente REAL exige confirmacao explicita de risco.");
  }

  store.environment.target = target;

  if (target === "REAL") {
    store.environment.realEnabled = true;
    store.environment.current = "REAL";
    store.environment.paperRunning = false;
    appendLog(store, "environment", "REAL", "Ambiente REAL armado com confirmacao explicita. A execucao permanece pausada ate ser retomada.");
  } else {
    store.environment.current = "DEMO";
    store.environment.paperRunning = true;
    appendLog(store, "environment", "DEMO", "Retorno imediato para DEMO pelo environment manager local.");
  }

  return getCurrentEnvironment();
}

export function startPaperEngine(): EnvironmentState {
  const store = getPlatformStore();
  store.environment.paperRunning = true;
  appendLog(store, "session", store.environment.current, "Motor paper retomado no backend local.");
  return getCurrentEnvironment();
}

export function setKillSwitch(enabled: boolean): EnvironmentState {
  const store = getPlatformStore();
  store.environment.killSwitchArmed = enabled;
  store.environment.paperRunning = enabled ? false : store.environment.paperRunning;
  appendLog(
    store,
    "guardrail",
    store.environment.current,
    enabled ? "Kill switch global armado. Novas execucoes estao bloqueadas." : "Kill switch global liberado. A plataforma voltou ao standby protegido."
  );
  return getCurrentEnvironment();
}

export function syncConnection(
  environment: EnvironmentMode,
  payload: Partial<BrokerConnection> & { status: ConnectionStatus; lastMessage: string; currentBalance?: number }
) {
  const store = getPlatformStore();
  store.connections[environment] = {
    ...store.connections[environment],
    ...payload,
    environment,
    lastHeartbeat: nowIso()
  };

  if (typeof payload.currentBalance === "number" && Number.isFinite(payload.currentBalance)) {
    store.balances[environment] = payload.currentBalance;
  }

  appendLog(store, "connector", environment, `Conector Binance ${environment} testado: ${payload.lastMessage}`);
  return { ...store.connections[environment] };
}


