import crypto from "node:crypto";

import { ensureWorkspaceEnvLoaded } from "@/lib/server/env";

import type { ConnectionStatus, EnvironmentMode } from "@gold-hand/shared";

export type BinanceProduct = "spot" | "futures";

export type BinanceEnvironmentDiagnostics = {
  environment: EnvironmentMode;
  product: BinanceProduct;
  baseUrl: string;
  wsUrl: string;
  apiKeyDetected: boolean;
  apiSecretDetected: boolean;
  apiKeyHint: string;
  secretHint: string;
  environmentConsistent: boolean;
  warnings: string[];
};

export type BinanceBalanceSummary = {
  currency: string;
  walletBalance: number;
  availableBalance: number;
  unrealizedPnl?: number;
  totalAssets?: number;
};

export type BinanceAccountSnapshot = {
  environment: EnvironmentMode;
  product: BinanceProduct;
  canTrade?: boolean;
  permissions?: string[];
  uid?: string | number;
  updateTime?: number;
  balancesCount: number;
  summary: BinanceBalanceSummary;
  raw: Record<string, unknown>;
};

export type BinancePositionSnapshot = {
  environment: EnvironmentMode;
  product: BinanceProduct;
  kind: "futures_position" | "spot_holding";
  symbol: string;
  asset?: string;
  side: "LONG" | "SHORT";
  quantity: number;
  entryPrice?: number | null;
  markPrice?: number | null;
  unrealizedPnl?: number | null;
  leverage?: number | null;
  free?: number | null;
  locked?: number | null;
};

type BinanceResolvedConfig = {
  environment: EnvironmentMode;
  product: BinanceProduct;
  baseUrl: string;
  wsUrl: string;
  apiKey: string;
  apiSecret: string;
  allowRealTrading: boolean;
};

const SPOT_DEMO_API_URL = "https://demo-api.binance.com/api";
const SPOT_DEMO_WS_URL = "wss://demo-stream.binance.com/stream";
const SPOT_TESTNET_API_URL = "https://testnet.binance.vision/api";
const SPOT_TESTNET_WS_URL = "wss://stream.testnet.binance.vision/stream";
const SPOT_REAL_API_URL = "https://api.binance.com/api";
const SPOT_REAL_WS_URL = "wss://stream.binance.com/stream";

const FUTURES_DEMO_API_URL = "https://demo-fapi.binance.com";
const FUTURES_DEMO_WS_URL = "wss://fstream.binancefuture.com";
const FUTURES_REAL_API_URL = "https://fapi.binance.com";
const FUTURES_REAL_WS_URL = "wss://fstream.binance.com";

const ENDPOINTS = {
  spot: {
    ping: "/v3/ping",
    time: "/v3/time",
    exchangeInfo: "/v3/exchangeInfo",
    tickerPrice: "/v3/ticker/price",
    klines: "/v3/klines",
    account: "/v3/account",
    openOrders: "/v3/openOrders",
    order: "/v3/order"
  },
  futures: {
    ping: "/fapi/v1/ping",
    time: "/fapi/v1/time",
    exchangeInfo: "/fapi/v1/exchangeInfo",
    tickerPrice: "/fapi/v1/ticker/price",
    klines: "/fapi/v1/klines",
    account: "/fapi/v2/account",
    positions: "/fapi/v2/positionRisk",
    openOrders: "/fapi/v1/openOrders",
    order: "/fapi/v1/order"
  }
} as const;

ensureWorkspaceEnvLoaded();

export class BinanceAdapterError extends Error {
  statusCode?: number;
  payload?: unknown;

  constructor(message: string, statusCode?: number, payload?: unknown) {
    super(message);
    this.name = "BinanceAdapterError";
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

function nowIso() {
  return new Date().toISOString();
}

function log(level: "info" | "error", event: string, payload: Record<string, unknown>) {
  console[level](JSON.stringify({ event, at: nowIso(), ...payload }));
}

function requestTimeoutMs() {
  const seconds = Number(process.env.BINANCE_TIMEOUT_SECONDS ?? "15");
  return Math.max(5, Number.isFinite(seconds) ? seconds : 15) * 1000;
}

function normalizeEnvValue(value?: string) {
  return value?.trim() ?? "";
}

function defaultEnvironment(): EnvironmentMode {
  const requested = normalizeEnvValue(process.env.BINANCE_ENV || "demo").toLowerCase();
  return requested === "real" ? "REAL" : "DEMO";
}

function resolveEnvironment(environment?: EnvironmentMode): EnvironmentMode {
  return environment ?? defaultEnvironment();
}

function envPrefix(environment: EnvironmentMode) {
  return environment === "DEMO" ? "DEMO" : "REAL";
}

function useSharedBinanceEnv(environment: EnvironmentMode) {
  return environment === defaultEnvironment();
}

function looksLikeDemoUrl(url: string) {
  const normalized = url.toLowerCase();
  return normalized.includes("testnet.binance.vision") || normalized.includes("demo-api.binance.com") || normalized.includes("demo-stream.binance.com") || normalized.includes("demo-fapi") || normalized.includes("binancefuture.com");
}

function looksLikeRealUrl(url: string) {
  const normalized = url.toLowerCase();
  if (looksLikeDemoUrl(normalized)) {
    return false;
  }

  return normalized.includes("api.binance.com") || normalized.includes("fapi.binance.com") || normalized.includes("stream.binance.com");
}

function parseProduct(value?: string): BinanceProduct | null {
  const normalized = normalizeEnvValue(value).toLowerCase();
  if (normalized === "spot") return "spot";
  if (normalized === "futures" || normalized === "usd-m" || normalized === "usdm") return "futures";
  return null;
}

function inferProductFromUrl(url: string): BinanceProduct {
  return url.toLowerCase().includes("fapi") ? "futures" : "spot";
}

function defaultUrls(product: BinanceProduct, environment: EnvironmentMode) {
  if (product === "futures") {
    return environment === "DEMO"
      ? { baseUrl: FUTURES_DEMO_API_URL, wsUrl: FUTURES_DEMO_WS_URL }
      : { baseUrl: FUTURES_REAL_API_URL, wsUrl: FUTURES_REAL_WS_URL };
  }

  return environment === "DEMO"
    ? { baseUrl: SPOT_DEMO_API_URL, wsUrl: SPOT_DEMO_WS_URL }
    : { baseUrl: SPOT_REAL_API_URL, wsUrl: SPOT_REAL_WS_URL };
}

function isLegacySpotTestnetUrl(url: string) {
  const normalized = url.toLowerCase();
  return normalized.includes(SPOT_TESTNET_API_URL) || normalized.includes(SPOT_TESTNET_WS_URL);
}

function credentialsFor(environment?: EnvironmentMode) {
  const resolved = resolveEnvironment(environment);
  const prefix = envPrefix(resolved);
  const sharedFallback = useSharedBinanceEnv(resolved);
  return {
    apiKey: normalizeEnvValue(process.env[`BINANCE_${prefix}_API_KEY`] ?? (sharedFallback ? process.env.BINANCE_API_KEY : "")),
    apiSecret: normalizeEnvValue(process.env[`BINANCE_${prefix}_API_SECRET`] ?? (sharedFallback ? process.env.BINANCE_API_SECRET : ""))
  };
}

function resolveConfig(environment?: EnvironmentMode): BinanceResolvedConfig {
  const resolved = resolveEnvironment(environment);
  const prefix = envPrefix(resolved);
  const sharedFallback = useSharedBinanceEnv(resolved);
  const explicitProduct = parseProduct(process.env[`BINANCE_${prefix}_PRODUCT`] ?? (sharedFallback ? process.env.BINANCE_PRODUCT : ""));
  const baseUrlCandidate = normalizeEnvValue(process.env[`BINANCE_${prefix}_BASE_URL`] ?? (sharedFallback ? process.env.BINANCE_BASE_URL : ""));
  const inferredProduct = explicitProduct ?? (baseUrlCandidate ? inferProductFromUrl(baseUrlCandidate) : "spot");
  const defaults = defaultUrls(inferredProduct, resolved);
  const baseUrl = (baseUrlCandidate || defaults.baseUrl).replace(/\/$/, "");
  const wsUrlCandidate = process.env[`BINANCE_${prefix}_WS_URL`] ?? (sharedFallback ? process.env.BINANCE_WS_URL : undefined) ?? defaults.wsUrl;
  const wsUrl = normalizeEnvValue(wsUrlCandidate).replace(/\/$/, "");
  const { apiKey, apiSecret } = credentialsFor(resolved);

  return {
    environment: resolved,
    product: inferredProduct,
    baseUrl,
    wsUrl,
    apiKey,
    apiSecret,
    allowRealTrading: normalizeEnvValue(process.env.ENABLE_REAL_TRADING || "false").toLowerCase() === "true"
  };
}

function maskSecretHint(secret: string) {
  return secret ? `...${secret.slice(-3)}` : "nao-detectada";
}

export function keyHintFor(environment?: EnvironmentMode) {
  const { apiKey } = credentialsFor(environment);
  return apiKey ? `...${apiKey.slice(-4)}` : "nao-configurada";
}

export function secretHintFor(environment?: EnvironmentMode) {
  const { apiSecret } = credentialsFor(environment);
  return maskSecretHint(apiSecret);
}

function validateEnvironmentConsistency(config: BinanceResolvedConfig) {
  const warnings: string[] = [];
  const demoUrl = looksLikeDemoUrl(config.baseUrl);
  const realUrl = looksLikeRealUrl(config.baseUrl);

  if (config.environment === "DEMO" && realUrl) {
    warnings.push("Ambiente DEMO apontando para endpoint real.");
  }

  if (config.environment === "REAL" && demoUrl) {
    warnings.push("Ambiente REAL apontando para endpoint demo/testnet.");
  }

  return warnings;
}

function assertEnvironmentSafety(config: BinanceResolvedConfig, operation: "read" | "write") {
  const warnings = validateEnvironmentConsistency(config);
  if (warnings.length) {
    throw new BinanceAdapterError(warnings.join(" "), 400, { baseUrl: config.baseUrl, environment: config.environment });
  }

  if (operation === "write" && config.environment === "REAL" && !config.allowRealTrading) {
    throw new BinanceAdapterError("Execucao REAL bloqueada. Ative ENABLE_REAL_TRADING=true para ordens reais.", 403);
  }
}

function endpointPath(config: BinanceResolvedConfig, key: keyof typeof ENDPOINTS.spot | keyof typeof ENDPOINTS.futures) {
  const table = ENDPOINTS[config.product] as Record<string, string | undefined>;
  const path = table[key];
  if (!path) {
    throw new BinanceAdapterError(`Endpoint ${key} nao existe para ${config.product}.`, 400);
  }
  return path;
}

async function request(
  method: string,
  key: keyof typeof ENDPOINTS.spot | keyof typeof ENDPOINTS.futures,
  {
    environment,
    params,
    signed = false,
    operation = "read"
  }: {
    environment?: EnvironmentMode;
    params?: Record<string, string | number | boolean | undefined>;
    signed?: boolean;
    operation?: "read" | "write";
  }
) {
  const config = resolveConfig(environment);
  assertEnvironmentSafety(config, operation);

  const path = endpointPath(config, key);
  const query = new URLSearchParams();

  Object.entries(params ?? {}).forEach(([paramKey, value]) => {
    if (value !== undefined && value !== null) {
      query.set(paramKey, String(value));
    }
  });

  if (signed) {
    if (!config.apiKey || !config.apiSecret) {
      throw new BinanceAdapterError("Credenciais Binance nao configuradas para endpoint assinado.", 401);
    }

    if (!query.has("timestamp")) query.set("timestamp", String(Date.now()));
    if (!query.has("recvWindow")) query.set("recvWindow", "5000");

    const signature = crypto.createHmac("sha256", config.apiSecret).update(query.toString()).digest("hex");
    query.set("signature", signature);
  }

  const url = `${config.baseUrl}${path}${query.toString() ? `?${query.toString()}` : ""}`;
  const headers: HeadersInit = {};
  if (config.apiKey) headers["X-MBX-APIKEY"] = config.apiKey;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs());

  log("info", "binance_request", {
    method,
    key,
    product: config.product,
    environment: config.environment,
    signed,
    baseUrl: config.baseUrl,
    apiKeyDetected: Boolean(config.apiKey),
    apiSecretDetected: Boolean(config.apiSecret)
  });

  try {
    const response = await fetch(url, {
      method,
      headers,
      cache: "no-store",
      signal: controller.signal
    });

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      data = await response.text();
    }

    if (!response.ok) {
      log("error", "binance_http_error", {
        method,
        key,
        product: config.product,
        environment: config.environment,
        statusCode: response.status
      });
      throw new BinanceAdapterError("Binance retornou erro.", response.status, data);
    }

    log("info", "binance_response", {
      method,
      key,
      product: config.product,
      environment: config.environment,
      statusCode: response.status
    });

    return data;
  } catch (error) {
    if (error instanceof BinanceAdapterError) throw error;

    log("error", "binance_network_error", {
      method,
      key,
      product: config.product,
      environment: config.environment,
      error: String(error)
    });

    throw new BinanceAdapterError("Falha de rede ao acessar Binance.", undefined, String(error));
  } finally {
    clearTimeout(timeout);
  }
}

function toNumber(value: unknown) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function buildBalanceSummary(accountInfo: Record<string, unknown>, product: BinanceProduct): BinanceBalanceSummary {
  if (product === "futures") {
    return {
      currency: "USDT",
      walletBalance: toNumber(accountInfo.totalWalletBalance),
      availableBalance: toNumber(accountInfo.availableBalance),
      unrealizedPnl: toNumber(accountInfo.totalUnrealizedProfit)
    };
  }

  const balances = Array.isArray(accountInfo.balances) ? accountInfo.balances as Array<Record<string, unknown>> : [];
  const quoteAssets = ["USDT", "USDC", "FDUSD", "BUSD"];
  const quoteBalance = balances
    .filter((balance) => quoteAssets.includes(String(balance.asset)))
    .reduce((sum, balance) => sum + toNumber(balance.free) + toNumber(balance.locked), 0);

  const totalAssets = balances.reduce((sum, balance) => sum + toNumber(balance.free) + toNumber(balance.locked), 0);

  return {
    currency: "USDT",
    walletBalance: quoteBalance,
    availableBalance: quoteBalance,
    totalAssets
  };
}

export function getEnvironmentDiagnostics(environment?: EnvironmentMode): BinanceEnvironmentDiagnostics {
  const config = resolveConfig(environment);
  const warnings = validateEnvironmentConsistency(config);
  if (config.environment === "DEMO" && config.product === "spot" && isLegacySpotTestnetUrl(config.baseUrl)) {
    warnings.push("Voce esta usando Spot Testnet legado. Para Demo Mode realista, prefira https://demo-api.binance.com/api.");
  }
  return {
    environment: config.environment,
    product: config.product,
    baseUrl: config.baseUrl,
    wsUrl: config.wsUrl,
    apiKeyDetected: Boolean(config.apiKey),
    apiSecretDetected: Boolean(config.apiSecret),
    apiKeyHint: keyHintFor(config.environment),
    secretHint: secretHintFor(config.environment),
    environmentConsistent: warnings.length === 0,
    warnings
  };
}

export async function getServerTime(environment?: EnvironmentMode) {
  const data = (await request("GET", "time", { environment })) as { serverTime?: number };
  return {
    serverTime: data.serverTime,
    serverTimeIso: data.serverTime ? new Date(data.serverTime).toISOString() : null
  };
}

export async function getExchangeInfo(environment?: EnvironmentMode, symbol?: string) {
  return request("GET", "exchangeInfo", { environment, params: symbol ? { symbol } : undefined });
}

export async function getSymbolInfo(symbol: string, environment?: EnvironmentMode) {
  const data = (await getExchangeInfo(environment, symbol)) as { symbols?: Array<Record<string, unknown>> };
  const [first] = data.symbols ?? [];
  if (!first) {
    throw new BinanceAdapterError(`Simbolo ${symbol} nao encontrado em exchangeInfo.`, 404, data);
  }
  return first;
}

export async function getTickerPrice(symbol: string, environment?: EnvironmentMode) {
  return request("GET", "tickerPrice", { environment, params: { symbol } });
}

export async function getKlines(symbol: string, interval = "15m", limit = 100, environment?: EnvironmentMode) {
  return request("GET", "klines", { environment, params: { symbol, interval, limit } });
}

export async function getAccountInfo(environment?: EnvironmentMode) {
  return request("GET", "account", { environment, signed: true });
}

export async function getAccountSnapshot(environment?: EnvironmentMode): Promise<BinanceAccountSnapshot> {
  const config = resolveConfig(environment);
  const raw = await getAccountInfo(config.environment) as Record<string, unknown>;
  const balancesCount = config.product === "futures"
    ? Array.isArray(raw.assets) ? raw.assets.length : 0
    : Array.isArray(raw.balances) ? raw.balances.length : 0;

  return {
    environment: config.environment,
    product: config.product,
    canTrade: typeof raw.canTrade === "boolean" ? raw.canTrade : undefined,
    permissions: Array.isArray(raw.permissions) ? raw.permissions.map(String) : undefined,
    uid: raw.uid as string | number | undefined,
    updateTime: toNumber(raw.updateTime),
    balancesCount,
    summary: buildBalanceSummary(raw, config.product),
    raw
  };
}

export async function getPositions(environment?: EnvironmentMode, symbol?: string): Promise<BinancePositionSnapshot[]> {
  const config = resolveConfig(environment);

  if (config.product === "futures") {
    const payload = await request("GET", "positions", { environment: config.environment, signed: true, params: symbol ? { symbol } : undefined }) as Array<Record<string, unknown>>;
    return payload
      .filter((item) => Math.abs(toNumber(item.positionAmt)) > 0 || (symbol && String(item.symbol) === symbol))
      .map((item) => {
        const quantity = toNumber(item.positionAmt);
        return {
          environment: config.environment,
          product: config.product,
          kind: "futures_position",
          symbol: String(item.symbol ?? ""),
          side: quantity >= 0 ? "LONG" : "SHORT",
          quantity: Math.abs(quantity),
          entryPrice: toNumber(item.entryPrice),
          markPrice: toNumber(item.markPrice),
          unrealizedPnl: toNumber(item.unRealizedProfit),
          leverage: toNumber(item.leverage)
        };
      });
  }

  const account = await getAccountInfo(config.environment) as Record<string, unknown>;
  const balances = Array.isArray(account.balances) ? account.balances as Array<Record<string, unknown>> : [];

  return balances
    .map((balance) => {
      const free = toNumber(balance.free);
      const locked = toNumber(balance.locked);
      const quantity = free + locked;

      return {
        environment: config.environment,
        product: config.product,
        kind: "spot_holding" as const,
        symbol: `${String(balance.asset ?? "")}USDT`,
        asset: String(balance.asset ?? ""),
        side: "LONG" as const,
        quantity,
        free,
        locked,
        entryPrice: null,
        markPrice: null,
        unrealizedPnl: null,
        leverage: null
      };
    })
    .filter((item) => item.quantity > 0 && (!symbol || item.symbol === symbol));
}

export async function getOpenOrders(environment?: EnvironmentMode, symbol?: string) {
  return request("GET", "openOrders", {
    environment,
    params: symbol ? { symbol } : undefined,
    signed: true
  });
}

export async function placeOrder(orderPayload: Record<string, string | number | boolean | undefined>, environment?: EnvironmentMode) {
  return request("POST", "order", {
    environment,
    params: orderPayload,
    signed: true,
    operation: "write"
  });
}

export async function cancelOrder(cancelPayload: Record<string, string | number | boolean | undefined>, environment?: EnvironmentMode) {
  return request("DELETE", "order", {
    environment,
    params: cancelPayload,
    signed: true,
    operation: "write"
  });
}

export async function testConnection(environment?: EnvironmentMode) {
  const diagnostics = getEnvironmentDiagnostics(environment);

  await request("GET", "ping", { environment: diagnostics.environment });
  const serverTime = await getServerTime(diagnostics.environment);

  let status: ConnectionStatus = diagnostics.environmentConsistent ? "connected" : "warning";
  let authOk = false;
  let accountSummary: Record<string, unknown> | null = null;
  let message = diagnostics.product === "futures" ? "Conexao Futures valida." : "Conexao Spot valida.";

  if (diagnostics.apiKeyDetected && diagnostics.apiSecretDetected) {
    try {
      const account = await getAccountSnapshot(diagnostics.environment);
      authOk = true;
      accountSummary = {
        canTrade: account.canTrade,
        permissions: account.permissions ?? [],
        uid: account.uid,
        balancesCount: account.balancesCount,
        balanceSummary: account.summary
      };
      message = `Conexao ${diagnostics.product === "futures" ? "Futures" : "Spot"} valida com autenticacao ativa.`;
    } catch (error) {
      status = "warning";
      message = `Mercado respondeu, mas autenticacao falhou: ${error instanceof BinanceAdapterError ? JSON.stringify(error.payload ?? error.message) : String(error)}`;
    }
  } else {
    status = "warning";
    message = "Conexao de mercado ok, mas as credenciais nao estao configuradas.";
  }

  if (!diagnostics.environmentConsistent) {
    status = "warning";
    message = `${message} Ajuste o endpoint para o ambiente correto.`;
  }

  return {
    environment: diagnostics.environment,
    status,
    message,
    product: diagnostics.product,
    baseUrl: diagnostics.baseUrl,
    wsUrl: diagnostics.wsUrl,
    serverTime,
    apiKeyConfigured: diagnostics.apiKeyDetected,
    apiSecretConfigured: diagnostics.apiSecretDetected,
    apiKeyHint: diagnostics.apiKeyHint,
    secretHint: diagnostics.secretHint,
    authOk,
    accountSummary,
    diagnostics
  };
}
