from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class EnvironmentMode(str, Enum):
    DEMO = "DEMO"
    REAL = "REAL"


class ConnectionStatus(str, Enum):
    CONNECTED = "connected"
    WARNING = "warning"
    OFFLINE = "offline"


class BrokerConnection(BaseModel):
    id: str
    broker: str
    account_label: str
    environment: EnvironmentMode
    status: ConnectionStatus
    last_heartbeat: str
    api_key_hint: str
    base_url: str = ""
    ws_url: str = ""
    last_server_time: Optional[str] = None
    last_message: str = ""


class EnvironmentState(BaseModel):
    current: EnvironmentMode = EnvironmentMode.DEMO
    target: EnvironmentMode = EnvironmentMode.DEMO
    real_enabled: bool = False
    confirmation_required: bool = True
    connection_status: ConnectionStatus = ConnectionStatus.CONNECTED
    current_balance: float = 0.0
    connected_account: str = ""
    kill_switch_armed: bool = False
    paper_running: bool = True


class MarketCandle(BaseModel):
    time: str
    open: float
    high: float
    low: float
    close: float
    volume: float


class FeatureSnapshot(BaseModel):
    regime: str
    session_bias: str
    volatility: float
    momentum: float
    liquidity_score: float


class AgentVote(BaseModel):
    id: str
    name: str
    specialty: str
    vote: str
    confidence: float
    rationale: str
    veto: bool = False


class TradeSignal(BaseModel):
    id: str
    symbol: str
    timeframe: str
    action: str
    confidence: float
    regime: str
    thesis: str
    generated_at: str


class Order(BaseModel):
    id: str
    symbol: str
    side: str
    status: str
    environment: EnvironmentMode
    quantity: float
    entry: float
    exit: Optional[float] = None
    pnl: Optional[float] = None
    duration: str
    created_at: str


class Position(BaseModel):
    id: str
    symbol: str
    side: str
    environment: EnvironmentMode
    quantity: float
    entry: float
    mark: float
    pnl: float
    exposure: float
    risk_tag: str


class ExecutionEvent(BaseModel):
    id: str
    environment: EnvironmentMode
    type: str
    message: str
    created_at: str


class RiskConfig(BaseModel):
    max_daily_loss: float
    mandatory_stop: bool
    take_profit: float
    position_sizing: str
    max_open_positions: int
    cooldown_minutes: int
    circuit_breaker: bool


class StrategyConfig(BaseModel):
    symbol: str
    timeframe: str
    execution_mode: EnvironmentMode
    allow_weekend_review: bool
    notify_on_fill: bool


class AuditLog(BaseModel):
    id: str
    category: str
    environment: EnvironmentMode
    actor: str
    detail: str
    created_at: str


class HealthResponse(BaseModel):
    status: str
    environment: EnvironmentState
    timestamp: str


class BinanceTestRequest(BaseModel):
    environment: Optional[EnvironmentMode] = None


class EnvironmentSwitchRequest(BaseModel):
    target_environment: EnvironmentMode
    acknowledged_real_risk: bool = False


class KillSwitchRequest(BaseModel):
    enabled: bool = True


class RiskUpdateRequest(BaseModel):
    max_daily_loss: Optional[float] = None
    mandatory_stop: Optional[bool] = None
    take_profit: Optional[float] = None
    position_sizing: Optional[str] = None
    max_open_positions: Optional[int] = None
    cooldown_minutes: Optional[int] = None
    circuit_breaker: Optional[bool] = None


class BinanceOrderRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    environment: Optional[EnvironmentMode] = None
    symbol: str
    side: str
    type: str = Field(default="MARKET")
    quantity: Optional[str] = None
    quoteOrderQty: Optional[str] = None
    price: Optional[str] = None
    timeInForce: Optional[str] = None
    recvWindow: Optional[int] = None
    newClientOrderId: Optional[str] = None


class BinanceCancelOrderRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    environment: Optional[EnvironmentMode] = None
    symbol: str
    orderId: Optional[int] = None
    origClientOrderId: Optional[str] = None
    recvWindow: Optional[int] = None


class CommitteeResponse(BaseModel):
    feature_snapshot: FeatureSnapshot
    votes: List[AgentVote]
    signal: TradeSignal


class ActionResponse(BaseModel):
    status: str
    message: str
    environment: EnvironmentState
