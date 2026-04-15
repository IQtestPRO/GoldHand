from dataclasses import asdict, dataclass
from typing import Dict, List


@dataclass
class MarketFeatureVector:
    regime: str
    market_status: str
    volatility: float
    momentum: float
    session_position: float
    volume_pressure: float


@dataclass
class RawSignalPlan:
    action: str
    confidence: float
    entry_price: float
    stop_loss: float
    take_profit: float
    risk_reward: float
    thesis: str


@dataclass
class RiskDecision:
    action: str
    confidence: float
    approval: str
    execution_ready: bool
    summary: str


class MarketDataService:
    """Read-only market feed facade prepared for REST/WebSocket adapters."""

    def latest_snapshot(self) -> Dict[str, str]:
        return {
            "symbol": "PAXGUSDT",
            "reference_label": "XAU/USD",
            "price": "2364.82",
            "market_status": "OPEN",
            "session": "London / NY overlap",
        }


class FeatureEngineeringService:
    """Transforms candles into an explicit feature vector."""

    def build_snapshot(self) -> MarketFeatureVector:
        return MarketFeatureVector(
            regime="Tendencia de alta controlada",
            market_status="Mercado direcional",
            volatility=0.64,
            momentum=0.72,
            session_position=0.48,
            volume_pressure=1.11,
        )


class SignalEngineService:
    """Signal generation only. No risk or execution side effects here."""

    def build_plan(self, features: MarketFeatureVector) -> RawSignalPlan:
        return RawSignalPlan(
            action="LONG",
            confidence=0.74,
            entry_price=2364.82,
            stop_loss=2356.40,
            take_profit=2380.20,
            risk_reward=1.83,
            thesis=f"Leitura alinhada com {features.regime.lower()} no curto prazo.",
        )


class MemoryEngineService:
    """Placeholder for bounded persistent learning and pattern rollups."""

    def calibrate(self, plan: RawSignalPlan) -> Dict[str, float | str]:
        return {
            "adapted_action": plan.action,
            "adapted_confidence": plan.confidence,
            "memory_level": "estavel",
        }


class RiskEngineService:
    """Applies guardrails after signal generation and memory calibration."""

    def evaluate(self, plan: RawSignalPlan, adapted_confidence: float) -> RiskDecision:
        if plan.risk_reward < 1.7 or adapted_confidence < 0.60:
            return RiskDecision(
                action="HOLD",
                confidence=adapted_confidence,
                approval="blocked",
                execution_ready=False,
                summary="Leitura encontrada, mas bloqueada pelos guardrails.",
            )

        return RiskDecision(
            action=plan.action,
            confidence=adapted_confidence,
            approval="approved",
            execution_ready=True,
            summary="Entrada aprovada para demo com a mesma logica base do modo real.",
        )


class AICommitteeService:
    """Human-readable committee built on top of signal + risk, not the source of truth."""

    def latest_votes(self) -> List[Dict[str, str]]:
        return [
            {"name": "Macro Lead", "vote": "LONG", "confidence": "0.82"},
            {"name": "Flow Radar", "vote": "LONG", "confidence": "0.78"},
            {"name": "Volatility Guard", "vote": "HOLD", "confidence": "0.69"},
        ]


class EngineBlueprintService:
    """High-level view of the engine layering to help future API integration."""

    def describe(self) -> Dict[str, object]:
        return {
            "layers": [
                "market_feed",
                "feature_engine",
                "signal_engine",
                "memory_engine",
                "risk_engine",
                "execution_engine",
                "monitoring",
            ],
            "demo_and_real_share_logic": True,
            "execution_guardrails_live": True,
        }

    def snapshot(self) -> Dict[str, object]:
        features = FeatureEngineeringService().build_snapshot()
        plan = SignalEngineService().build_plan(features)
        memory = MemoryEngineService().calibrate(plan)
        risk = RiskEngineService().evaluate(plan, float(memory["adapted_confidence"]))
        return {
            "features": asdict(features),
            "plan": asdict(plan),
            "memory": memory,
            "risk": asdict(risk),
        }
