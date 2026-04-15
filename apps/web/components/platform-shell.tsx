"use client";

import {
  Activity,
  ArrowUpDown,
  Bot,
  Flame,
  LayoutDashboard,
  PauseOctagon,
  PlugZap,
  ScrollText,
  Settings,
  ShieldAlert,
  Wallet,
  type LucideIcon
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { AuditLog, BrokerConnection, ConnectionStatus, EnvironmentMode, EnvironmentState } from "@gold-hand/shared";

import { ActionButton, StatusChip } from "@/components/ui-kit";
import {
  fetchAuditLog,
  fetchEnvironmentSnapshot,
  getApiErrorMessage,
  setGlobalKillSwitch,
  startPaperEngine,
  switchPlatformEnvironment,
  testBinanceConnector
} from "@/lib/api";
import { auditSeed, environmentAccounts, environmentBalance } from "@/lib/mock-data";
import { cn, formatCurrency } from "@/lib/utils";

type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const primaryNavigation: NavigationItem[] = [
  { href: "/", label: "Mesa", icon: LayoutDashboard },
  { href: "/ai-committee", label: "Comite", icon: Bot },
  { href: "/trades", label: "Trades", icon: ArrowUpDown },
  { href: "/risk-control", label: "Risco", icon: ShieldAlert }
];

const utilityNavigation: NavigationItem[] = [
  { href: "/connectors", label: "Conectores", icon: PlugZap },
  { href: "/settings", label: "Configuracoes", icon: Settings },
  { href: "/audit-log", label: "Auditoria", icon: ScrollText }
];

type PlatformContextValue = {
  environment: EnvironmentMode;
  balance: number;
  realEnabled: boolean;
  connectionStatus: ConnectionStatus;
  accountLabel: string;
  killSwitchArmed: boolean;
  botRunning: boolean;
  showRealModal: boolean;
  realAcknowledged: boolean;
  auditLog: AuditLog[];
  connections: BrokerConnection[];
  isSyncing: boolean;
  testingEnvironment: EnvironmentMode | null;
  platformMessage: string | null;
  setRealAcknowledged: (checked: boolean) => void;
  requestEnvironmentSwitch: (target: EnvironmentMode) => void;
  confirmRealSwitch: () => void;
  closeRealModal: () => void;
  activateBackToLive: () => void;
  toggleKillSwitch: () => void;
  runConnectorTest: (target: EnvironmentMode) => void;
};

const fallbackEnvironmentState: EnvironmentState = {
  current: "DEMO",
  target: "DEMO",
  realEnabled: false,
  confirmationRequired: true,
  connectionStatus: "warning",
  currentBalance: environmentBalance.DEMO,
  connectedAccount: environmentAccounts.DEMO,
  killSwitchArmed: false,
  paperRunning: true
};

const fallbackConnections: BrokerConnection[] = [
  {
    id: "conn-demo",
    broker: "Binance",
    accountLabel: environmentAccounts.DEMO,
    environment: "DEMO",
    status: "warning",
    lastHeartbeat: "aguardando teste",
    apiKeyHint: "nao-configurada",
    product: "spot",
    apiKeyDetected: false,
    apiSecretDetected: false,
    baseUrl: "https://demo-api.binance.com/api",
    wsUrl: "wss://demo-stream.binance.com/stream",
    lastMessage: "Demo pronta para validacao."
  },
  {
    id: "conn-real",
    broker: "Binance",
    accountLabel: environmentAccounts.REAL,
    environment: "REAL",
    status: "warning",
    lastHeartbeat: "desabilitado por padrao",
    apiKeyHint: "nao-configurada",
    product: "spot",
    apiKeyDetected: false,
    apiSecretDetected: false,
    baseUrl: "https://api.binance.com/api",
    wsUrl: "wss://stream.binance.com/stream",
    lastMessage: "Modo REAL protegido por confirmacao premium."
  }
];

const PlatformContext = createContext<PlatformContextValue | null>(null);

function traduzirStatusConexao(status: ConnectionStatus) {
  if (status === "connected") return "conectado";
  if (status === "offline") return "offline";
  return "atencao";
}

function tomStatus(status: ConnectionStatus): "positive" | "danger" | "gold" {
  if (status === "connected") return "positive";
  if (status === "offline") return "danger";
  return "gold";
}

function contaConectorValida(connection?: BrokerConnection) {
  return connection?.status === "connected" && connection.apiKeyDetected && connection.apiSecretDetected;
}

function NavigationLink({
  item,
  pathname,
  compact = false
}: {
  item: NavigationItem;
  pathname: string;
  compact?: boolean;
}) {
  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border transition",
        compact ? "px-3 py-2 text-[11px] uppercase tracking-[0.22em]" : "px-3.5 py-2.5 text-[11px] uppercase tracking-[0.28em]",
        active
          ? "border-gold/25 bg-gold/10 text-gold"
          : "border-white/10 bg-white/[0.025] text-muted hover:border-white/18 hover:bg-white/[0.05] hover:text-white"
      )}
    >
      <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      <span>{item.label}</span>
    </Link>
  );
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [environmentState, setEnvironmentState] = useState<EnvironmentState>(fallbackEnvironmentState);
  const [connections, setConnections] = useState<BrokerConnection[]>(fallbackConnections);
  const [showRealModal, setShowRealModal] = useState(false);
  const [realAcknowledged, setRealAcknowledged] = useState(false);
  const [auditLog, setAuditLog] = useState<AuditLog[]>(auditSeed);
  const [isSyncing, setIsSyncing] = useState(false);
  const [testingEnvironment, setTestingEnvironment] = useState<EnvironmentMode | null>(null);
  const [platformMessage, setPlatformMessage] = useState<string | null>(null);

  async function refreshPlatformSnapshot() {
    const [snapshot, logs] = await Promise.all([fetchEnvironmentSnapshot(), fetchAuditLog()]);
    setEnvironmentState(snapshot.environment);
    setConnections(snapshot.connections);
    setAuditLog(logs);
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [snapshot, logs] = await Promise.all([fetchEnvironmentSnapshot(), fetchAuditLog()]);
        if (cancelled) return;
        setEnvironmentState(snapshot.environment);
        setConnections(snapshot.connections);
        setAuditLog(logs);
        const demoConnection = snapshot.connections.find((item) => item.environment === "DEMO");

        if (demoConnection?.apiKeyDetected && demoConnection?.apiSecretDetected && demoConnection.status !== "connected") {
          try {
            const verification = await testBinanceConnector("DEMO");
            if (cancelled) return;
            setEnvironmentState(verification.environment);
            setConnections((current) => current.map((item) => (item.environment === "DEMO" ? verification.connection : item)));
            setAuditLog(await fetchAuditLog());
            setPlatformMessage(verification.result.message);
            return;
          } catch (error) {
            if (cancelled) return;
            setPlatformMessage(getApiErrorMessage(error, "Nao foi possivel validar a conta DEMO."));
            return;
          }
        }

        setPlatformMessage(null);
      } catch (error) {
        if (cancelled) return;
        setPlatformMessage(getApiErrorMessage(error, "API local ainda nao respondeu."));
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!platformMessage) return;

    const timer = window.setTimeout(() => {
      setPlatformMessage(null);
    }, 5200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [platformMessage]);

  function requestEnvironmentSwitch(target: EnvironmentMode) {
    if (target === "REAL") {
      setRealAcknowledged(false);
      setShowRealModal(true);
      return;
    }

    void (async () => {
      setIsSyncing(true);
      try {
        const nextEnvironment = await switchPlatformEnvironment("DEMO", false);
        setEnvironmentState(nextEnvironment);
        await refreshPlatformSnapshot();
        setPlatformMessage("Voce voltou para DEMO.");
      } catch (error) {
        setPlatformMessage(getApiErrorMessage(error, "Nao foi possivel voltar para DEMO agora."));
      } finally {
        setIsSyncing(false);
      }
    })();
  }

  function confirmRealSwitch() {
    if (!realAcknowledged) return;

    void (async () => {
      setIsSyncing(true);
      try {
        const nextEnvironment = await switchPlatformEnvironment("REAL", true);
        setEnvironmentState(nextEnvironment);
        await refreshPlatformSnapshot();
        setShowRealModal(false);
        setRealAcknowledged(false);
        setPlatformMessage("Modo REAL armado com confirmacao.");
      } catch (error) {
        setPlatformMessage(getApiErrorMessage(error, "Nao foi possivel ativar o modo REAL."));
      } finally {
        setIsSyncing(false);
      }
    })();
  }

  function closeRealModal() {
    setShowRealModal(false);
    setRealAcknowledged(false);
  }

  function activateBackToLive() {
    if (environmentState.killSwitchArmed) {
      setPlatformMessage("Retomar a mesa esta bloqueado enquanto o kill switch estiver armado.");
      return;
    }

    void (async () => {
      setIsSyncing(true);
      try {
        const nextEnvironment = await startPaperEngine();
        setEnvironmentState(nextEnvironment);
        await refreshPlatformSnapshot();
        setPlatformMessage("Mesa retomada em modo paper.");
        router.push("/");
      } catch (error) {
        setPlatformMessage(getApiErrorMessage(error, "Nao foi possivel retomar o monitoramento agora."));
      } finally {
        setIsSyncing(false);
      }
    })();
  }

  function toggleKillSwitch() {
    void (async () => {
      setIsSyncing(true);
      try {
        const nextEnvironment = await setGlobalKillSwitch(!environmentState.killSwitchArmed);
        setEnvironmentState(nextEnvironment);
        await refreshPlatformSnapshot();
        setPlatformMessage(nextEnvironment.killSwitchArmed ? "Kill switch armado." : "Kill switch liberado.");
      } catch (error) {
        setPlatformMessage(getApiErrorMessage(error, "Nao foi possivel alterar o kill switch."));
      } finally {
        setIsSyncing(false);
      }
    })();
  }

  function runConnectorTest(target: EnvironmentMode) {
    void (async () => {
      setTestingEnvironment(target);
      try {
        const response = await testBinanceConnector(target);
        setEnvironmentState(response.environment);
        setConnections((current) => current.map((item) => (item.environment === target ? response.connection : item)));
        setAuditLog(await fetchAuditLog());
        setPlatformMessage(response.result.message);
      } catch (error) {
        setPlatformMessage(getApiErrorMessage(error, `Nao foi possivel testar a conexao ${target}.`));
      } finally {
        setTestingEnvironment(null);
      }
    })();
  }

  const environment = environmentState.current;
  const accountLabel = environmentState.connectedAccount || environmentAccounts[environment];
  const activeConnection = connections.find((item) => item.environment === environment);
  const connectionStatus = environmentState.connectionStatus || activeConnection?.status || "warning";
  const balance = environmentState.currentBalance || environmentBalance[environment];
  const botRunning = environmentState.paperRunning ?? true;
  const realConnection = connections.find((item) => item.environment === "REAL");
  const demoConnection = connections.find((item) => item.environment === "DEMO");
  const demoReady = contaConectorValida(demoConnection);
  const killSwitchArmed = environmentState.killSwitchArmed;

  return (
    <PlatformContext.Provider
      value={{
        environment,
        balance,
        realEnabled: environmentState.realEnabled,
        connectionStatus,
        accountLabel,
        killSwitchArmed: environmentState.killSwitchArmed,
        botRunning,
        showRealModal,
        realAcknowledged,
        auditLog,
        connections,
        isSyncing,
        testingEnvironment,
        platformMessage,
        setRealAcknowledged,
        requestEnvironmentSwitch,
        confirmRealSwitch,
        closeRealModal,
        activateBackToLive,
        toggleKillSwitch,
        runConnectorTest
      }}
    >
      <div className="min-h-screen bg-transparent text-white">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06090f]/94 backdrop-blur-2xl">
          <div className="mx-auto flex w-full max-w-[1760px] flex-col gap-3 px-4 py-3 lg:px-6">
            <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
              <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:gap-5">
                <div className="flex min-w-0 items-center gap-3 rounded-[24px] border border-white/10 bg-white/[0.025] px-3 py-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-gold/95 to-[#8d6a1c] text-black shadow-[0_10px_40px_rgba(245,201,106,0.18)]">
                    <Flame className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.34em] text-gold">Gold Hand</p>
                    <p className="truncate text-sm font-semibold text-white">XAU/USD institutional desk</p>
                  </div>
                </div>

                <nav className="flex flex-wrap items-center gap-1.5">
                  {primaryNavigation.map((item) => (
                    <NavigationLink key={item.href} item={item} pathname={pathname} />
                  ))}
                  <span className="mx-1 hidden h-5 w-px bg-white/10 xl:block" />
                  {utilityNavigation.map((item) => (
                    <NavigationLink key={item.href} item={item} pathname={pathname} compact />
                  ))}
                </nav>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/25 p-1">
                  <button
                    type="button"
                    onClick={() => requestEnvironmentSwitch("DEMO")}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] transition",
                      environment === "DEMO" ? "bg-demo/15 text-demo" : "text-muted hover:bg-white/[0.05] hover:text-white"
                    )}
                  >
                    DEMO
                  </button>
                  <button
                    type="button"
                    onClick={() => requestEnvironmentSwitch("REAL")}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] transition",
                      environment === "REAL" ? "bg-real/15 text-real" : "text-muted hover:bg-white/[0.05] hover:text-white"
                    )}
                  >
                    REAL
                  </button>
                </div>

                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white">
                  <Wallet className="h-3.5 w-3.5 text-gold" />
                  {formatCurrency(balance)}
                </span>

                <ActionButton
                  variant="secondary"
                  onClick={activateBackToLive}
                  disabled={isSyncing}
                  className="rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em]"
                >
                  Live
                </ActionButton>
                <ActionButton
                  variant={killSwitchArmed ? "secondary" : "danger"}
                  onClick={toggleKillSwitch}
                  disabled={isSyncing}
                  className="rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em]"
                >
                  <PauseOctagon className="mr-2 h-3.5 w-3.5" />
                  Kill
                </ActionButton>
              </div>
            </div>

            <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip label={environment} tone={environment === "REAL" ? "danger" : "positive"} compact />
                <StatusChip label={traduzirStatusConexao(connectionStatus)} tone={tomStatus(connectionStatus)} compact />
                <StatusChip label={demoReady ? "demo validada" : "demo pendente"} tone={demoReady ? "positive" : "gold"} compact />
                <StatusChip label={environmentState.realEnabled ? "real armado" : "real protegido"} tone={environmentState.realEnabled ? "danger" : "gold"} compact />
                <StatusChip label={botRunning ? "paper rodando" : "paper em espera"} tone={botRunning ? "neutral" : "gold"} compact />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-muted">
                <span>Conta: {accountLabel}</span>
                <span className="hidden h-4 w-px bg-white/10 md:block" />
                <span>Heartbeat: {activeConnection?.lastHeartbeat ?? "aguardando"}</span>
                <span className="hidden h-4 w-px bg-white/10 xl:block" />
                <span>Auditoria: {auditLog.length} eventos</span>
              </div>
            </div>

            {platformMessage ? (
              <div className="flex items-start gap-2 rounded-[18px] border border-gold/15 bg-gold/[0.06] px-4 py-3 text-sm text-white/90">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <p className="leading-6">{platformMessage}</p>
              </div>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1760px] px-4 py-5 lg:px-6 lg:py-6">{children}</main>

        {showRealModal ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070c]/82 px-4 backdrop-blur-md">
            <div className="w-full max-w-[560px] rounded-[32px] border border-white/10 bg-[#0b1017]/96 p-6 shadow-[0_40px_120px_rgba(0,0,0,0.45)]">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip label="REAL gateway" tone="danger" compact />
                  <StatusChip label={realConnection?.status === "connected" ? "conectado" : "protegido"} tone={realConnection?.status === "connected" ? "danger" : "gold"} compact />
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-white">Armar ambiente REAL</h2>
                  <p className="text-sm leading-6 text-muted">
                    DEMO continua sendo o fluxo principal. O gateway REAL so deve ser ativado quando voce quiser revisar risco,
                    conector e ambiente de forma explicita nesta mesma mesa.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">Conta alvo</p>
                    <p className="mt-3 text-base font-semibold text-white">{realConnection?.accountLabel ?? environmentAccounts.REAL}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{realConnection?.lastMessage ?? "Conector REAL protegido por padrao."}</p>
                  </div>
                  <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">Protecao</p>
                    <p className="mt-3 text-base font-semibold text-white">Kill switch e auditoria ativos</p>
                    <p className="mt-2 text-sm leading-6 text-muted">Nenhuma credencial aparece na interface, e toda troca de ambiente deixa rastro.</p>
                  </div>
                </div>

                <label className="flex items-start gap-3 rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                  <input
                    type="checkbox"
                    checked={realAcknowledged}
                    onChange={(event) => setRealAcknowledged(event.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent text-real focus:ring-real"
                  />
                  <span className="text-sm leading-6 text-white/88">
                    Entendo que REAL nao e o caminho padrao, que o conector deve estar validado e que o objetivo desta mesa
                    continua sendo priorizar DEMO antes de qualquer operacao real.
                  </span>
                </label>

                <div className="flex flex-wrap justify-end gap-2">
                  <ActionButton variant="secondary" onClick={closeRealModal} disabled={isSyncing}>
                    Cancelar
                  </ActionButton>
                  <ActionButton variant="danger" onClick={confirmRealSwitch} disabled={!realAcknowledged || isSyncing}>
                    {isSyncing ? "Armando REAL..." : "Ativar REAL"}
                  </ActionButton>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const context = useContext(PlatformContext);

  if (!context) {
    throw new Error("usePlatform precisa ser usado dentro de PlatformShell.");
  }

  return context;
}