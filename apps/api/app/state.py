import copy
import os
import uuid
from datetime import datetime, timezone

from .schemas import (
    AgentVote,
    AuditLog,
    BrokerConnection,
    ConnectionStatus,
    EnvironmentMode,
    EnvironmentState,
    FeatureSnapshot,
    Order,
    Position,
    RiskConfig,
    StrategyConfig,
    TradeSignal,
)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class PlatformState:
    def __init__(self) -> None:
        startup_hint = os.getenv("BINANCE_ENV", "demo").lower()
        default_env = EnvironmentMode.DEMO

        self.broker_connections = {
            EnvironmentMode.DEMO: BrokerConnection(
                id="conn-demo",
                broker="Binance",
                account_label="Binance Spot Demo / 10K USD",
                environment=EnvironmentMode.DEMO,
                status=ConnectionStatus.WARNING,
                last_heartbeat="aguardando teste",
                api_key_hint="nao-configurada",
                base_url=os.getenv("BINANCE_DEMO_BASE_URL") or os.getenv("BINANCE_BASE_URL", "https://testnet.binance.vision/api"),
                ws_url=os.getenv("BINANCE_DEMO_WS_URL") or os.getenv("BINANCE_WS_URL", "wss://stream.testnet.binance.vision/stream"),
                last_message="Demo/Testnet pronto para validacao.",
            ),
            EnvironmentMode.REAL: BrokerConnection(
                id="conn-real",
                broker="Binance",
                account_label="Binance Spot Real",
                environment=EnvironmentMode.REAL,
                status=ConnectionStatus.WARNING,
                last_heartbeat="desabilitado por padrao",
                api_key_hint="nao-configurada",
                base_url=os.getenv("BINANCE_REAL_BASE_URL") or "https://api.binance.com/api",
                ws_url=os.getenv("BINANCE_REAL_WS_URL") or "wss://stream.binance.com/stream",
                last_message="Modo REAL existe na plataforma, mas com ativacao protegida.",
            ),
        }

        self.environment = EnvironmentState(
            current=default_env,
            target=default_env,
            real_enabled=False,
            confirmation_required=True,
            connection_status=ConnectionStatus.WARNING,
            current_balance=10000.0 if default_env == EnvironmentMode.DEMO else 38920.41,
            connected_account=self.broker_connections[default_env].account_label,
            kill_switch_armed=False,
            paper_running=True,
        )

        self.feature_snapshot = FeatureSnapshot(
            regime="Trend continuation",
            session_bias="Bullish continuation",
            volatility=0.64,
            momentum=0.72,
            liquidity_score=0.81,
        )

        self.committee_votes = [
            AgentVote(
                id="macro-lead",
                name="Macro Lead",
                specialty="rates + dollar regime",
                vote="LONG",
                confidence=82,
                rationale="Yield pressure cooled while gold proxy keeps absorbing offers above intraday VWAP.",
            ),
            AgentVote(
                id="flow-radar",
                name="Flow Radar",
                specialty="orderflow",
                vote="LONG",
                confidence=78,
                rationale="Buy-side imbalance remains stacked on the last two pullbacks and spread is stable.",
            ),
            AgentVote(
                id="volatility-guard",
                name="Volatility Guard",
                specialty="vol regime",
                vote="HOLD",
                confidence=69,
                rationale="Realized volatility expanded quickly; entry quality should stay selective.",
            ),
            AgentVote(
                id="trend-engine",
                name="Trend Engine",
                specialty="multi-timeframe trend",
                vote="LONG",
                confidence=87,
                rationale="15m, 1h and 4h all hold bullish structure with fresh reclaim of session high.",
            ),
            AgentVote(
                id="liquidity-scout",
                name="Liquidity Scout",
                specialty="liquidity zones",
                vote="SHORT",
                confidence=41,
                rationale="Price is extended near the next sweep pocket, so upside reward is shrinking.",
            ),
            AgentVote(
                id="risk-manager",
                name="Risk Manager",
                specialty="portfolio risk veto",
                vote="LONG",
                confidence=74,
                rationale="No veto. Only allow reduced size while daily drawdown stays under half limit.",
                veto=False,
            ),
        ]

        self.signal = TradeSignal(
            id="signal-001",
            symbol="PAXGUSDT",
            timeframe="15m",
            action="LONG",
            confidence=84,
            regime="Trend continuation",
            thesis="Buy pullbacks above 2358.4 while committee majority and risk engine remain aligned.",
            generated_at=utc_now(),
        )

        self.positions = [
            Position(
                id="pos-01",
                symbol="PAXGUSDT",
                side="LONG",
                environment=EnvironmentMode.DEMO,
                quantity=1.2,
                entry=2352.12,
                mark=2364.82,
                pnl=44.45,
                exposure=2837.78,
                risk_tag="A+ setup",
            ),
            Position(
                id="pos-02",
                symbol="BTCUSDT",
                side="SHORT",
                environment=EnvironmentMode.DEMO,
                quantity=0.025,
                entry=68210.0,
                mark=67984.3,
                pnl=40.63,
                exposure=1699.61,
                risk_tag="hedge",
            ),
        ]

        self.orders = [
            Order(
                id="ord-1001",
                symbol="PAXGUSDT",
                side="BUY",
                status="FILLED",
                environment=EnvironmentMode.DEMO,
                quantity=0.8,
                entry=2354.5,
                exit=2361.8,
                pnl=14.6,
                duration="24m",
                created_at=utc_now(),
            ),
            Order(
                id="ord-1002",
                symbol="PAXGUSDT",
                side="BUY",
                status="OPEN",
                environment=EnvironmentMode.DEMO,
                quantity=0.4,
                entry=2360.2,
                duration="08m",
                created_at=utc_now(),
            ),
        ]

        self.risk = RiskConfig(
            max_daily_loss=1800,
            mandatory_stop=True,
            take_profit=2.4,
            position_sizing="volatility-adjusted",
            max_open_positions=3,
            cooldown_minutes=18,
            circuit_breaker=True,
        )

        self.strategy = StrategyConfig(
            symbol="PAXGUSDT",
            timeframe="15m",
            execution_mode=EnvironmentMode.DEMO,
            allow_weekend_review=True,
            notify_on_fill=True,
        )

        self.audit_log = [
            AuditLog(
                id="log-01",
                category="environment",
                environment=default_env,
                actor="system",
                detail=f"Plataforma iniciou em DEMO por padrao. BINANCE_ENV recebido: {startup_hint}.",
                created_at=utc_now(),
            )
        ]

    def _balance_for(self, environment: EnvironmentMode) -> float:
        return 10000.0 if environment == EnvironmentMode.DEMO else 38920.41

    def _connection_for(self, environment: EnvironmentMode) -> ConnectionStatus:
        return self.broker_connections[environment].status

    def _account_for(self, environment: EnvironmentMode) -> str:
        return self.broker_connections[environment].account_label

    def _append_log(self, category: str, environment: EnvironmentMode, detail: str, actor: str = "operator") -> None:
        self.audit_log.insert(
            0,
            AuditLog(
                id=str(uuid.uuid4()),
                category=category,
                environment=environment,
                actor=actor,
                detail=detail,
                created_at=utc_now(),
            ),
        )

    def current_environment(self) -> EnvironmentState:
        self.environment.current_balance = self._balance_for(self.environment.current)
        self.environment.connected_account = self._account_for(self.environment.current)
        self.environment.connection_status = (
            ConnectionStatus.OFFLINE if self.environment.kill_switch_armed else self._connection_for(self.environment.current)
        )
        return copy.deepcopy(self.environment)

    def switch_environment(self, target: EnvironmentMode, acknowledged_real_risk: bool) -> EnvironmentState:
        if target == EnvironmentMode.REAL and not acknowledged_real_risk:
            raise ValueError("O ambiente REAL exige confirmacao explicita de risco.")

        self.environment.target = target

        if target == EnvironmentMode.REAL:
            self.environment.real_enabled = True
            self.environment.current = EnvironmentMode.REAL
            self.environment.paper_running = False
            self._append_log(
                "environment",
                EnvironmentMode.REAL,
                "Ambiente REAL armado com confirmacao explicita. A execucao permanece pausada ate ser retomada.",
            )
        else:
            self.environment.current = EnvironmentMode.DEMO
            self.environment.paper_running = True
            self._append_log(
                "environment",
                EnvironmentMode.DEMO,
                "Retorno imediato para DEMO pelo environment manager.",
            )

        return self.current_environment()

    def sync_connection(
        self,
        environment: EnvironmentMode,
        status: ConnectionStatus,
        note: str,
        *,
        api_key_hint: str | None = None,
        base_url: str | None = None,
        ws_url: str | None = None,
        server_time_iso: str | None = None,
        account_label: str | None = None,
    ) -> BrokerConnection:
        connection = self.broker_connections[environment]
        connection.status = status
        connection.last_heartbeat = utc_now()
        connection.last_message = note
        if api_key_hint is not None:
            connection.api_key_hint = api_key_hint
        if base_url is not None:
            connection.base_url = base_url
        if ws_url is not None:
            connection.ws_url = ws_url
        if server_time_iso is not None:
            connection.last_server_time = server_time_iso
        if account_label is not None:
            connection.account_label = account_label
        self._append_log("connector", environment, f"Conector {connection.broker} {environment.value} testado: {note}")
        return copy.deepcopy(connection)

    def start_paper(self) -> EnvironmentState:
        self.environment.paper_running = True
        self._append_log("session", self.environment.current, "Motor paper retomado.")
        return self.current_environment()

    def stop_paper(self) -> EnvironmentState:
        self.environment.paper_running = False
        self._append_log("session", self.environment.current, "Motor paper pausado.")
        return self.current_environment()

    def set_kill_switch(self, enabled: bool) -> EnvironmentState:
        self.environment.kill_switch_armed = enabled
        if enabled:
            self.environment.paper_running = False
            self._append_log("guardrail", self.environment.current, "Kill switch global armado. Novas execucoes estao bloqueadas.")
        else:
            self._append_log("guardrail", self.environment.current, "Kill switch global liberado. A plataforma voltou ao standby protegido.")
        return self.current_environment()

    def update_risk(self, payload: dict) -> RiskConfig:
        current = self.risk.model_dump()
        current.update({key: value for key, value in payload.items() if value is not None})
        self.risk = RiskConfig(**current)
        self._append_log("risk", self.environment.current, "Configuracao de risco atualizada via API.")
        return copy.deepcopy(self.risk)

    def list_positions(self) -> list[Position]:
        return [position.model_copy(update={"environment": self.environment.current}) for position in self.positions]

    def list_orders(self) -> list[Order]:
        return [order.model_copy(update={"environment": self.environment.current}) for order in self.orders]

    def list_logs(self) -> list[AuditLog]:
        return copy.deepcopy(self.audit_log)

    def list_connections(self) -> list[BrokerConnection]:
        return [copy.deepcopy(connection) for connection in self.broker_connections.values()]





