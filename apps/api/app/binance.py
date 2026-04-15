import os
from datetime import datetime, timedelta, timezone

from .schemas import ConnectionStatus, EnvironmentMode, MarketCandle


class BinanceClient:
    """Environment-aware scaffold for future Binance integration."""

    def __init__(self) -> None:
        self.base_url = os.getenv("BINANCE_BASE_URL", "https://api.binance.com")
        self.testnet_base_url = os.getenv("BINANCE_TESTNET_BASE_URL", "https://testnet.binance.vision")

    def credentials_for(self, environment: EnvironmentMode) -> tuple[str, str]:
        if environment == EnvironmentMode.REAL:
            return (
                os.getenv("BINANCE_REAL_API_KEY") or os.getenv("BINANCE_API_KEY", ""),
                os.getenv("BINANCE_REAL_API_SECRET") or os.getenv("BINANCE_API_SECRET", ""),
            )

        return (
            os.getenv("BINANCE_DEMO_API_KEY") or os.getenv("BINANCE_API_KEY", ""),
            os.getenv("BINANCE_DEMO_API_SECRET") or os.getenv("BINANCE_API_SECRET", ""),
        )

    def test_connection(self, environment: EnvironmentMode) -> dict:
        api_key, api_secret = self.credentials_for(environment)
        has_credentials = bool(api_key and api_secret)

        return {
            "environment": environment,
            "status": ConnectionStatus.CONNECTED if has_credentials else ConnectionStatus.WARNING,
            "message": "Credentials available for adapter handshake." if has_credentials else "Missing credentials. Returning mock status.",
            "base_url": self.testnet_base_url if environment == EnvironmentMode.DEMO else self.base_url,
        }

    def get_market_data(self, symbol: str) -> dict:
        return {
            "symbol": symbol,
            "price": 2364.82,
            "change_24h": 1.38,
            "market_status": "OPEN",
            "regime": "Trend continuation",
        }

    def get_klines(self, symbol: str, interval: str = "15m", limit: int = 24) -> list[MarketCandle]:
        now = datetime.now(timezone.utc)
        candles: list[MarketCandle] = []
        base_price = 2352.4

        for index in range(limit):
            point = now - timedelta(minutes=(limit - index) * 15)
            close = round(base_price + (index * 0.48) + ((index % 3) * 1.2), 2)
            candles.append(
                MarketCandle(
                    time=point.isoformat(),
                    open=round(close - 1.8, 2),
                    high=round(close + 2.5, 2),
                    low=round(close - 2.7, 2),
                    close=close,
                    volume=round(1400 + (index * 45), 2),
                )
            )

        return candles

    def get_symbol_info(self, symbol: str) -> dict:
        return {
            "symbol": symbol,
            "source": "Binance mock adapter",
            "tick_size": "0.01",
            "quote_asset": "USDT",
            "base_asset": "PAXG",
        }

    def execute_demo_order(self, payload: dict) -> dict:
        return {
            "status": "FILLED",
            "environment": EnvironmentMode.DEMO,
            "message": "Demo execution completed through mock adapter.",
            "payload": payload,
        }

    def prepare_real_execution(self, payload: dict) -> dict:
        return {
            "status": "READY",
            "environment": EnvironmentMode.REAL,
            "message": "Real execution path prepared. Live order submission remains TODO.",
            "payload": payload,
        }

