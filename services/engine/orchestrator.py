from dataclasses import asdict, dataclass
from typing import Dict, List

from app.schemas import EnvironmentMode


@dataclass
class OrchestratorLane:
    id: str
    label: str
    status: str


class TradingOrchestratorService:
    """High-level orchestrator for market data, committee, risk, execution and audit."""

    def status(self, environment: EnvironmentMode, paper_running: bool, kill_switch_armed: bool) -> Dict[str, object]:
        runtime_status = "blocked" if kill_switch_armed else "active" if paper_running else "standby"
        lanes: List[OrchestratorLane] = [
            OrchestratorLane(id="market_data", label="Market Data", status="active"),
            OrchestratorLane(id="feature_engine", label="Feature Engine", status="active"),
            OrchestratorLane(id="signal_engine", label="Signal Engine", status="active"),
            OrchestratorLane(id="memory_engine", label="Memory Engine", status="active"),
            OrchestratorLane(id="risk_engine", label="Risk Engine", status="active"),
            OrchestratorLane(id="ai_committee", label="AI Committee", status="active" if paper_running else "standby"),
            OrchestratorLane(id="execution_engine", label="Execution Engine", status=runtime_status),
            OrchestratorLane(id="monitoring", label="Monitoring", status="active"),
            OrchestratorLane(id="audit_log", label="Audit Log", status="active"),
        ]
        return {
            "id": "gold-hand-orchestrator",
            "environment": environment,
            "status": runtime_status,
            "summary": (
                "Orquestrador bloqueado pelo kill switch global."
                if kill_switch_armed
                else "Orquestrador monitorando mercado, features, memoria, risco e execucao demo."
                if paper_running
                else "Orquestrador em standby protegido aguardando retomada."
            ),
            "lanes": [asdict(lane) for lane in lanes],
        }
