import hashlib
import hmac
import json
import logging
import os
import time
from datetime import datetime, timezone
from typing import Any, Optional
from urllib.parse import urlencode

import requests

from .schemas import ConnectionStatus, EnvironmentMode, MarketCandle

logger = logging.getLogger("gold-hand.binance")

TESTNET_API_URL = "https://testnet.binance.vision/api"
TESTNET_WS_URL = "wss://stream.testnet.binance.vision/stream"
REAL_API_URL = "https://api.binance.com/api"
REAL_WS_URL = "wss://stream.binance.com/stream"


class BinanceAdapterError(Exception):
    def __init__(self, message: str, status_code: Optional[int] = None, payload: Any | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.payload = payload


class BinanceSpotAdapter:
    def __init__(self) -> None:
        self.timeout = float(os.getenv("BINANCE_TIMEOUT_SECONDS", "15"))

    def default_environment(self) -> EnvironmentMode:
        requested = os.getenv("BINANCE_ENV", "demo").lower()
        if requested == "real" and self.supports_real_mode():
            return EnvironmentMode.REAL
        return EnvironmentMode.DEMO

    def resolve_environment(self, environment: Optional[EnvironmentMode] = None) -> EnvironmentMode:
        return environment or self.default_environment()

    def supports_real_mode(self) -> bool:
        return os.getenv("ENABLE_REAL_TRADING", "false").lower() == "true"

    def _env_prefix(self, environment: EnvironmentMode) -> str:
        return "DEMO" if environment == EnvironmentMode.DEMO else "REAL"

    def credentials_for(self, environment: Optional[EnvironmentMode] = None) -> tuple[str, str]:
        resolved = self.resolve_environment(environment)
        prefix = self._env_prefix(resolved)
        api_key = os.getenv(f"BINANCE_{prefix}_API_KEY") or os.getenv("BINANCE_API_KEY", "")
        api_secret = os.getenv(f"BINANCE_{prefix}_API_SECRET") or os.getenv("BINANCE_API_SECRET", "")
        return api_key, api_secret

    def urls_for(self, environment: Optional[EnvironmentMode] = None) -> dict[str, str]:
        resolved = self.resolve_environment(environment)
        prefix = self._env_prefix(resolved)

        if resolved == EnvironmentMode.DEMO:
            base_url = os.getenv(f"BINANCE_{prefix}_BASE_URL") or os.getenv("BINANCE_BASE_URL") or TESTNET_API_URL
            ws_url = os.getenv(f"BINANCE_{prefix}_WS_URL") or os.getenv("BINANCE_WS_URL") or TESTNET_WS_URL
        else:
            base_url = os.getenv(f"BINANCE_{prefix}_BASE_URL") or os.getenv("BINANCE_BASE_URL") or REAL_API_URL
            ws_url = os.getenv(f"BINANCE_{prefix}_WS_URL") or os.getenv("BINANCE_WS_URL") or REAL_WS_URL

        return {
            "base_url": base_url.rstrip("/"),
            "ws_url": ws_url.rstrip("/")
        }

    def key_hint_for(self, environment: Optional[EnvironmentMode] = None) -> str:
        api_key, _ = self.credentials_for(environment)
        if not api_key:
            return "nao-configurada"
        return f"...{api_key[-4:]}"

    def _log(self, level: str, event: str, **payload: Any) -> None:
        body = json.dumps({"event": event, **payload}, default=str)
        getattr(logger, level)(body)

    def _request(
        self,
        method: str,
        path: str,
        *,
        environment: Optional[EnvironmentMode] = None,
        params: Optional[dict[str, Any]] = None,
        signed: bool = False,
    ) -> Any:
        resolved = self.resolve_environment(environment)
        urls = self.urls_for(resolved)
        api_key, api_secret = self.credentials_for(resolved)
        payload = {key: value for key, value in (params or {}).items() if value is not None}
        headers: dict[str, str] = {}

        if signed:
            if not api_key or not api_secret:
                raise BinanceAdapterError("Credenciais Binance nao configuradas para endpoint assinado.", status_code=401)
            payload.setdefault("timestamp", int(time.time() * 1000))
            payload.setdefault("recvWindow", 5000)
            query_string = urlencode(payload, doseq=True)
            payload["signature"] = hmac.new(api_secret.encode("utf-8"), query_string.encode("utf-8"), hashlib.sha256).hexdigest()
            headers["X-MBX-APIKEY"] = api_key
        elif api_key:
            headers["X-MBX-APIKEY"] = api_key

        url = f"{urls['base_url']}{path}"
        self._log("info", "binance_request", method=method, path=path, environment=resolved.value, base_url=urls["base_url"], signed=signed)

        try:
            response = requests.request(method=method, url=url, params=payload, headers=headers, timeout=self.timeout)
        except requests.RequestException as exc:
            self._log("error", "binance_network_error", method=method, path=path, environment=resolved.value, error=str(exc))
            raise BinanceAdapterError("Falha de rede ao acessar Binance.", payload=str(exc)) from exc

        try:
            data = response.json()
        except ValueError:
            data = response.text

        if response.status_code >= 400:
            self._log(
                "error",
                "binance_http_error",
                method=method,
                path=path,
                environment=resolved.value,
                status_code=response.status_code,
                payload=data,
            )
            raise BinanceAdapterError("Binance retornou erro.", status_code=response.status_code, payload=data)

        self._log("info", "binance_response", method=method, path=path, environment=resolved.value, status_code=response.status_code)
        return data

    def get_server_time(self, environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        data = self._request("GET", "/v3/time", environment=environment)
        server_time = data.get("serverTime")
        return {
            "serverTime": server_time,
            "serverTimeIso": datetime.fromtimestamp(server_time / 1000, tz=timezone.utc).isoformat() if server_time else None,
        }

    def get_exchange_info(self, environment: Optional[EnvironmentMode] = None, symbol: Optional[str] = None) -> dict[str, Any]:
        params = {"symbol": symbol} if symbol else None
        return self._request("GET", "/v3/exchangeInfo", environment=environment, params=params)

    def get_symbol_info(self, symbol: str, environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        exchange_info = self.get_exchange_info(environment=environment, symbol=symbol)
        symbols = exchange_info.get("symbols", []) if isinstance(exchange_info, dict) else []
        if not symbols:
            raise BinanceAdapterError(f"Simbolo {symbol} nao encontrado em exchangeInfo.", status_code=404, payload=exchange_info)
        return symbols[0]

    def get_ticker_price(self, symbol: str, environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        return self._request("GET", "/v3/ticker/price", environment=environment, params={"symbol": symbol})

    def get_klines(self, symbol: str, interval: str = "15m", limit: int = 100, environment: Optional[EnvironmentMode] = None) -> list[MarketCandle]:
        raw = self._request(
            "GET",
            "/v3/klines",
            environment=environment,
            params={"symbol": symbol, "interval": interval, "limit": limit},
        )
        candles: list[MarketCandle] = []
        for item in raw:
            candles.append(
                MarketCandle(
                    time=datetime.fromtimestamp(item[0] / 1000, tz=timezone.utc).isoformat(),
                    open=float(item[1]),
                    high=float(item[2]),
                    low=float(item[3]),
                    close=float(item[4]),
                    volume=float(item[5]),
                )
            )
        return candles

    def get_account_info(self, environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        return self._request("GET", "/v3/account", environment=environment, signed=True)

    def place_order(self, order_payload: dict[str, Any], environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        return self._request("POST", "/v3/order", environment=environment, params=order_payload, signed=True)

    def cancel_order(self, cancel_payload: dict[str, Any], environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        return self._request("DELETE", "/v3/order", environment=environment, params=cancel_payload, signed=True)

    def get_open_orders(self, environment: Optional[EnvironmentMode] = None, symbol: Optional[str] = None) -> list[dict[str, Any]]:
        params = {"symbol": symbol} if symbol else None
        return self._request("GET", "/v3/openOrders", environment=environment, params=params, signed=True)

    def test_connection(self, environment: Optional[EnvironmentMode] = None) -> dict[str, Any]:
        resolved = self.resolve_environment(environment)
        urls = self.urls_for(resolved)
        api_key, api_secret = self.credentials_for(resolved)

        ping_ok = self._request("GET", "/v3/ping", environment=resolved)
        server_time = self.get_server_time(environment=resolved)

        status = ConnectionStatus.CONNECTED
        auth_ok = False
        account_summary: dict[str, Any] | None = None
        message = "Conexao Spot valida."

        if api_key and api_secret:
            try:
                account_info = self.get_account_info(environment=resolved)
                auth_ok = True
                account_summary = {
                    "canTrade": account_info.get("canTrade"),
                    "permissions": account_info.get("permissions", []),
                    "uid": account_info.get("uid"),
                }
                message = "Conexao Spot valida com autenticacao ativa."
            except BinanceAdapterError as exc:
                status = ConnectionStatus.WARNING
                message = f"Conexao de mercado ok, mas autenticacao falhou: {exc.payload or exc.message}"
        else:
            status = ConnectionStatus.WARNING
            message = "Conexao de mercado ok, mas as credenciais nao estao configuradas."

        return {
            "environment": resolved,
            "status": status,
            "message": message,
            "ping": ping_ok == {},
            "server_time": server_time,
            "base_url": urls["base_url"],
            "ws_url": urls["ws_url"],
            "api_key_configured": bool(api_key),
            "api_secret_configured": bool(api_secret),
            "api_key_hint": self.key_hint_for(resolved),
            "auth_ok": auth_ok,
            "account_summary": account_summary,
        }


