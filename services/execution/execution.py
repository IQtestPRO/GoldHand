from dataclasses import dataclass


@dataclass
class ExecutionGuardrails:
    allow_real: bool = False
    kill_switch_armed: bool = False
    max_open_positions: int = 3


class ExecutionEngine:
    """Execution placeholder for paper and live adapters."""

    def simulate_fill(self, symbol: str, side: str, quantity: float) -> dict:
        return {
            "symbol": symbol,
            "side": side,
            "quantity": quantity,
            "status": "FILLED",
            "environment": "DEMO",
        }
