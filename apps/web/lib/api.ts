import type { AuditLog, BrokerConnection, EnvironmentMode, EnvironmentState, OrchestratorStatus } from "@gold-hand/shared";

const PRIMARY_API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").replace(/\/$/, "");
const FALLBACK_API_BASE_URL = "/api";
const REQUEST_TIMEOUT_MS = 4500;

type RawConnectionStatus = "connected" | "warning" | "offline";
type RawEnvironmentMode = "DEMO" | "REAL";
type RawOrchestratorLaneStatus = "active" | "standby" | "blocked";

type RawBrokerConnection = {
  id: string;
  broker: string;
  account_label?: string;
  accountLabel?: string;
  environment: RawEnvironmentMode;
  status: RawConnectionStatus;
  last_heartbeat?: string;
  lastHeartbeat?: string;
  api_key_hint?: string;
  apiKeyHint?: string;
  secret_hint?: string;
  secretHint?: string;
  product?: "spot" | "futures";
  api_key_detected?: boolean;
  apiKeyDetected?: boolean;
  api_secret_detected?: boolean;
  apiSecretDetected?: boolean;
  base_url?: string;
  baseUrl?: string;
  ws_url?: string;
  wsUrl?: string;
  last_server_time?: string | null;
  lastServerTime?: string | null;
  last_message?: string;
  lastMessage?: string;
};

type RawEnvironmentState = {
  current: RawEnvironmentMode;
  target: RawEnvironmentMode;
  real_enabled?: boolean;
  realEnabled?: boolean;
  confirmation_required?: boolean;
  confirmationRequired?: boolean;
  connection_status?: RawConnectionStatus;
  connectionStatus?: RawConnectionStatus;
  current_balance?: number;
  currentBalance?: number;
  connected_account?: string;
  connectedAccount?: string;
  kill_switch_armed?: boolean;
  killSwitchArmed?: boolean;
  paper_running?: boolean;
  paperRunning?: boolean;
};

type RawAuditLog = {
  id: string;
  category: string;
  environment: RawEnvironmentMode;
  actor: string;
  detail: string;
  created_at?: string;
  createdAt?: string;
};

type RawOrchestratorStatus = {
  id: string;
  environment: RawEnvironmentMode;
  status: RawOrchestratorLaneStatus;
  summary: string;
  lanes: Array<{
    id: string;
    label: string;
    status: RawOrchestratorLaneStatus;
  }>;
};

export type EnvironmentSnapshot = {
  environment: EnvironmentState;
  connections: BrokerConnection[];
};

export type ConnectorTestResponse = {
  environment: EnvironmentState;
  connection: BrokerConnection;
  result: {
    status: RawConnectionStatus;
    message: string;
    auth_ok?: boolean;
    product?: "spot" | "futures";
    api_key_detected?: boolean;
    api_secret_detected?: boolean;
    secret_hint?: string;
    base_url?: string;
    ws_url?: string;
    api_key_hint?: string;
    server_time?: {
      serverTime?: number;
      serverTimeIso?: string | null;
    };
  };
};

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function normalizeEnvironment(raw: RawEnvironmentState): EnvironmentState {
  return {
    current: raw.current,
    target: raw.target,
    realEnabled: raw.real_enabled ?? raw.realEnabled ?? false,
    confirmationRequired: raw.confirmation_required ?? raw.confirmationRequired ?? true,
    connectionStatus: raw.connection_status ?? raw.connectionStatus ?? "warning",
    currentBalance: raw.current_balance ?? raw.currentBalance ?? 0,
    connectedAccount: raw.connected_account ?? raw.connectedAccount ?? "",
    killSwitchArmed: raw.kill_switch_armed ?? raw.killSwitchArmed ?? false,
    paperRunning: raw.paper_running ?? raw.paperRunning ?? true
  };
}

function normalizeConnection(raw: RawBrokerConnection): BrokerConnection {
  return {
    id: raw.id,
    broker: raw.broker,
    accountLabel: raw.account_label ?? raw.accountLabel ?? "",
    environment: raw.environment,
    status: raw.status,
    lastHeartbeat: raw.last_heartbeat ?? raw.lastHeartbeat ?? "",
    apiKeyHint: raw.api_key_hint ?? raw.apiKeyHint ?? "nao-configurada",
    secretHint: raw.secret_hint ?? raw.secretHint,
    product: raw.product,
    apiKeyDetected: raw.api_key_detected ?? raw.apiKeyDetected,
    apiSecretDetected: raw.api_secret_detected ?? raw.apiSecretDetected,
    baseUrl: raw.base_url ?? raw.baseUrl,
    wsUrl: raw.ws_url ?? raw.wsUrl,
    lastServerTime: raw.last_server_time ?? raw.lastServerTime,
    lastMessage: raw.last_message ?? raw.lastMessage
  };
}

function normalizeAuditLog(raw: RawAuditLog): AuditLog {
  return {
    id: raw.id,
    category: raw.category,
    environment: raw.environment,
    actor: raw.actor,
    detail: raw.detail,
    createdAt: raw.created_at ?? raw.createdAt ?? new Date().toISOString()
  };
}

function normalizeOrchestrator(raw: RawOrchestratorStatus): OrchestratorStatus {
  return {
    id: raw.id,
    environment: raw.environment,
    status: raw.status,
    summary: raw.summary,
    lanes: raw.lanes.map((lane) => ({
      id: lane.id,
      label: lane.label,
      status: lane.status
    }))
  };
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {})
      }
    });

    if (!response.ok) {
      let message = `Falha na API (${response.status})`;
      try {
        const payload = await response.json();
        if (typeof payload?.detail === "string") {
          message = payload.detail;
        } else if (payload?.detail) {
          message = JSON.stringify(payload.detail);
        }
      } catch {
        message = response.statusText || message;
      }
      throw new ApiError(message, response.status);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const primaryUrl = `${PRIMARY_API_BASE_URL}${path}`;
  const fallbackUrl = `${FALLBACK_API_BASE_URL}${path}`;

  try {
    return await fetchJson<T>(primaryUrl, init);
  } catch (primaryError) {
    const shouldFallback = primaryUrl !== fallbackUrl && (primaryError instanceof TypeError || (primaryError instanceof Error && primaryError.name === "AbortError"));

    if (!shouldFallback) {
      throw primaryError;
    }

    return fetchJson<T>(fallbackUrl, init);
  }
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

export async function fetchEnvironmentSnapshot(): Promise<EnvironmentSnapshot> {
  const payload = await apiFetch<{
    environment: RawEnvironmentState;
    connections: RawBrokerConnection[];
  }>("/environment/current");

  return {
    environment: normalizeEnvironment(payload.environment),
    connections: payload.connections.map(normalizeConnection)
  };
}

export async function fetchAuditLog(): Promise<AuditLog[]> {
  const payload = await apiFetch<{ logs: RawAuditLog[] }>("/audit-log");
  return payload.logs.map(normalizeAuditLog);
}

export async function fetchOrchestratorStatus(): Promise<OrchestratorStatus> {
  const payload = await apiFetch<{ orchestrator: RawOrchestratorStatus }>("/orchestrator/status");
  return normalizeOrchestrator(payload.orchestrator);
}

export async function switchPlatformEnvironment(targetEnvironment: EnvironmentMode, acknowledgedRealRisk: boolean): Promise<EnvironmentState> {
  const payload = await apiFetch<{ environment: RawEnvironmentState }>("/environment/switch", {
    method: "POST",
    body: JSON.stringify({ target_environment: targetEnvironment, acknowledged_real_risk: acknowledgedRealRisk })
  });

  return normalizeEnvironment(payload.environment);
}

export async function startPaperEngine(): Promise<EnvironmentState> {
  const payload = await apiFetch<{ environment: RawEnvironmentState }>("/paper/start", {
    method: "POST",
    body: JSON.stringify({})
  });
  return normalizeEnvironment(payload.environment);
}

export async function setGlobalKillSwitch(enabled: boolean): Promise<EnvironmentState> {
  const payload = await apiFetch<{ environment: RawEnvironmentState }>("/kill-switch", {
    method: "POST",
    body: JSON.stringify({ enabled })
  });
  return normalizeEnvironment(payload.environment);
}

export async function testBinanceConnector(environment: EnvironmentMode): Promise<ConnectorTestResponse> {
  const payload = await apiFetch<{
    environment: RawEnvironmentState;
    connection: RawBrokerConnection;
    result: ConnectorTestResponse["result"];
  }>("/connectors/binance/test", {
    method: "POST",
    body: JSON.stringify({ environment })
  });

  return {
    environment: normalizeEnvironment(payload.environment),
    connection: normalizeConnection(payload.connection),
    result: payload.result
  };
}
