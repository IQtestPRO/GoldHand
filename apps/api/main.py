import json
import logging
import os
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from services.engine.engine import AICommitteeService, FeatureEngineeringService, MarketDataService`r`nfrom services.engine.orchestrator import TradingOrchestratorService
from services.execution.execution import ExecutionEngine

from app.binance_adapter import BinanceAdapterError, BinanceSpotAdapter
from app.schemas import (
    ActionResponse,
    BinanceCancelOrderRequest,
    BinanceOrderRequest,
    BinanceTestRequest,
    CommitteeResponse,
    ConnectionStatus,
    EnvironmentMode,
    EnvironmentSwitchRequest,
    HealthResponse,
    KillSwitchRequest,
    RiskUpdateRequest,
)
from app.state import PlatformState

load_dotenv(Path(__file__).resolve().parents[2] / ".env")`r`n`r`nlogging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("gold-hand-api")

app = FastAPI(
    title="Gold Hand API",
    version="0.2.0",
    description="FastAPI backend for premium AI trading orchestration with Binance Spot demo/real environment management."
)

origins = [origin.strip() for origin in os.getenv("API_CORS_ORIGINS", "http://localhost:3000").split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

state = PlatformState()
adapter = BinanceSpotAdapter()
market_service = MarketDataService()
feature_service = FeatureEngineeringService()
committee_service = AICommitteeService()
execution_engine = ExecutionEngine()`r`norchestrator_service = TradingOrchestratorService()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def resolve_environment(environment: Optional[EnvironmentMode]) -> EnvironmentMode:
    return environment or state.current_environment().current


def log_event(event: str, **payload: object) -> None:
    logger.info(json.dumps({"event": event, **payload}, default=str))


def handle_binance_error(exc: BinanceAdapterError) -> None:
    detail = exc.payload if exc.payload else exc.message
    raise HTTPException(status_code=exc.status_code or 502, detail=detail) from exc


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    log_event("health_check")
    return HealthResponse(status="ok", environment=state.current_environment(), timestamp=now_iso())


@app.get("/market/current")
def market_current(symbol: str = Query(default="PAXGUSDT"), environment: Optional[EnvironmentMode] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    log_event("market_current", symbol=symbol, environment=resolved.value)
    snapshot = market_service.latest_snapshot()
    features = feature_service.build_snapshot()

    try:
        ticker = adapter.get_ticker_price(symbol=symbol, environment=resolved)
        symbol_info = adapter.get_symbol_info(symbol=symbol, environment=resolved)
    except BinanceAdapterError as exc:
        ticker = {"symbol": symbol, "price": str(snapshot.get("price", 0))}
        symbol_info = {"symbol": symbol, "source": "fallback"}
        log_event("market_current_fallback", reason=str(exc.payload or exc.message), environment=resolved.value)

    return {
        "environment": state.current_environment(),
        "market": ticker,
        "snapshot": snapshot,
        "feature_snapshot": {
            "regime": features.regime,
            "volatility": features.volatility,
            "momentum": features.momentum,
            "liquidity_score": features.liquidity_score,
        },
        "symbol_info": symbol_info,
    }


@app.get("/market/candles")
def market_candles(
    symbol: str = Query(default="PAXGUSDT"),
    interval: str = Query(default="15m"),
    limit: int = Query(default=24, le=250),
    environment: Optional[EnvironmentMode] = Query(default=None),
) -> dict:
    resolved = resolve_environment(environment)
    log_event("market_candles", symbol=symbol, interval=interval, limit=limit, environment=resolved.value)
    try:
        candles = adapter.get_klines(symbol=symbol, interval=interval, limit=limit, environment=resolved)
    except BinanceAdapterError as exc:
        log_event("market_candles_error", environment=resolved.value, reason=str(exc.payload or exc.message))
        handle_binance_error(exc)
        return {}

    return {
        "symbol": symbol,
        "interval": interval,
        "environment": state.current_environment(),
        "candles": candles,
    }


@app.get("/signals/latest")
def latest_signal() -> dict:
    log_event("latest_signal")
    return {
        "environment": state.current_environment(),
        "signal": state.signal,
        "execution_preview": execution_engine.simulate_fill(symbol=state.signal.symbol, side="BUY", quantity=1.0),
    }


@app.get("/committee/latest", response_model=CommitteeResponse)
def committee_latest() -> CommitteeResponse:
    log_event("committee_latest")
    committee_service.latest_votes()
    return CommitteeResponse(
        feature_snapshot=state.feature_snapshot,
        votes=state.committee_votes,
        signal=state.signal,
    )


@app.get("/positions")
def list_positions() -> dict:
    log_event("positions")
    return {
        "environment": state.current_environment(),
        "positions": state.list_positions(),
    }


@app.get("/orders")
def list_orders() -> dict:
    log_event("orders")
    return {
        "environment": state.current_environment(),
        "orders": state.list_orders(),
    }


@app.post("/connectors/binance/test")
def test_binance_connector(payload: BinanceTestRequest) -> dict:
    resolved = resolve_environment(payload.environment)
    try:
        result = adapter.test_connection(environment=resolved)
    except BinanceAdapterError as exc:
        result = {
            "environment": resolved,
            "status": ConnectionStatus.OFFLINE,
            "message": str(exc.payload or exc.message),
            "server_time": {"serverTimeIso": None},
            "base_url": adapter.urls_for(resolved)["base_url"],
            "ws_url": adapter.urls_for(resolved)["ws_url"],
            "api_key_hint": adapter.key_hint_for(resolved),
            "account_summary": None,
        }

    account_label = state.broker_connections[resolved].account_label
    if result.get("account_summary") and result["account_summary"].get("uid"):
        account_label = f"Binance Spot {resolved.value} / UID {result['account_summary']['uid']}"

    connection = state.sync_connection(
        environment=resolved,
        status=result["status"],
        note=result["message"],
        api_key_hint=result.get("api_key_hint"),
        base_url=result.get("base_url"),
        ws_url=result.get("ws_url"),
        server_time_iso=result.get("server_time", {}).get("serverTimeIso"),
        account_label=account_label,
    )
    log_event("connector_test", environment=resolved.value, status=result["status"].value)
    return {
        "result": result,
        "connection": connection,
        "environment": state.current_environment(),
    }


@app.get("/connectors/binance/server-time")
def binance_server_time(environment: Optional[EnvironmentMode] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    try:
        return adapter.get_server_time(environment=resolved)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}


@app.get("/connectors/binance/exchange-info")
def binance_exchange_info(environment: Optional[EnvironmentMode] = Query(default=None), symbol: Optional[str] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    try:
        return adapter.get_exchange_info(environment=resolved, symbol=symbol)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}


@app.get("/connectors/binance/symbol-info")
def binance_symbol_info(symbol: str = Query(default="PAXGUSDT"), environment: Optional[EnvironmentMode] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    try:
        return adapter.get_symbol_info(symbol=symbol, environment=resolved)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}


@app.get("/connectors/binance/ticker-price")
def binance_ticker_price(symbol: str = Query(default="PAXGUSDT"), environment: Optional[EnvironmentMode] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    try:
        return adapter.get_ticker_price(symbol=symbol, environment=resolved)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}


@app.get("/connectors/binance/account")
def binance_account_info(environment: Optional[EnvironmentMode] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    try:
        return adapter.get_account_info(environment=resolved)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}


@app.get("/connectors/binance/open-orders")
def binance_open_orders(symbol: Optional[str] = Query(default=None), environment: Optional[EnvironmentMode] = Query(default=None)) -> dict:
    resolved = resolve_environment(environment)
    try:
        orders = adapter.get_open_orders(environment=resolved, symbol=symbol)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}

    return {"environment": resolved, "orders": orders}


@app.post("/connectors/binance/order")
def binance_place_order(payload: BinanceOrderRequest) -> dict:
    resolved = resolve_environment(payload.environment)
    try:
        result = adapter.place_order(order_payload=payload.model_dump(exclude_none=True, exclude={"environment"}), environment=resolved)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}

    log_event("place_order", environment=resolved.value, symbol=payload.symbol, side=payload.side, order_type=payload.type)
    return {"environment": resolved, "result": result}


@app.delete("/connectors/binance/order")
def binance_cancel_order(payload: BinanceCancelOrderRequest) -> dict:
    resolved = resolve_environment(payload.environment)
    try:
        result = adapter.cancel_order(cancel_payload=payload.model_dump(exclude_none=True, exclude={"environment"}), environment=resolved)
    except BinanceAdapterError as exc:
        handle_binance_error(exc)
        return {}

    log_event("cancel_order", environment=resolved.value, symbol=payload.symbol)
    return {"environment": resolved, "result": result}


@app.post("/environment/switch", response_model=ActionResponse)
def switch_environment(payload: EnvironmentSwitchRequest) -> ActionResponse:
    try:
        environment = state.switch_environment(
            target=payload.target_environment,
            acknowledged_real_risk=payload.acknowledged_real_risk,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    log_event("environment_switch", target=payload.target_environment.value, real_enabled=environment.real_enabled)
    return ActionResponse(
        status="ok",
        message=f"Ambiente alterado para {payload.target_environment.value}.",
        environment=environment,
    )


@app.get("/environment/current")
def current_environment() -> dict:
    log_event("environment_current")
    return {
        "environment": state.current_environment(),
        "connections": state.list_connections(),
    }


@app.post("/paper/start", response_model=ActionResponse)
def start_paper() -> ActionResponse:
    environment = state.start_paper()
    log_event("paper_start", current=environment.current.value)
    return ActionResponse(status="ok", message="Motor paper iniciado.", environment=environment)


@app.post("/paper/stop", response_model=ActionResponse)
def stop_paper() -> ActionResponse:
    environment = state.stop_paper()
    log_event("paper_stop", current=environment.current.value)
    return ActionResponse(status="ok", message="Motor paper pausado.", environment=environment)


@app.post("/kill-switch", response_model=ActionResponse)
def set_kill_switch(payload: KillSwitchRequest) -> ActionResponse:
    environment = state.set_kill_switch(payload.enabled)
    log_event("kill_switch", enabled=payload.enabled)
    return ActionResponse(
        status="ok",
        message="Kill switch armado." if payload.enabled else "Kill switch liberado.",
        environment=environment,
    )


@app.post("/risk/update")
def update_risk(payload: RiskUpdateRequest) -> dict:
    risk = state.update_risk(payload.model_dump())
    log_event("risk_update")
    return {
        "status": "ok",
        "environment": state.current_environment(),
        "risk": risk,
    }


@app.get("/audit-log")
def audit_log() -> dict:
    log_event("audit_log")
    return {
        "environment": state.current_environment(),
        "logs": state.list_logs(),
    }


@app.get("/orchestrator/status")`r`ndef orchestrator_status() -> dict:`r`n    environment = state.current_environment()`r`n    return {`r`n        "environment": environment,`r`n        "orchestrator": orchestrator_service.status(`r`n            environment=environment.current,`r`n            paper_running=environment.paper_running,`r`n            kill_switch_armed=environment.kill_switch_armed,`r`n        ),`r`n    }`r`n`r`n`r`n@app.get("/")
def root() -> dict:
    return {
        "service": "gold-hand-api",
        "status": "ready",
        "default_environment": state.current_environment().current,
        "real_trading_enabled": state.current_environment().real_enabled,
        "binance_adapter": {
            "demo_status": state.broker_connections[EnvironmentMode.DEMO].status,
            "real_status": state.broker_connections[EnvironmentMode.REAL].status,
            "docs": "https://developers.binance.com/docs/binance-spot-api-docs",
        },
    }



