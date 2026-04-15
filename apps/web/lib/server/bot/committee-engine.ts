import type { TradeDirection } from "@gold-hand/shared";

export type LiveCommitteeVote = {
  id: string;
  name: string;
  vote: TradeDirection;
  confidence: number;
  rationale: string;
  role: "specialist" | "risk";
};

function oppositeAction(action: TradeDirection): TradeDirection {
  if (action === "LONG") return "SHORT";
  if (action === "SHORT") return "LONG";
  return "HOLD";
}

export function buildCommittee({
  action,
  confidence,
  regime,
  changePercent,
  riskReward,
  marketStatus,
  riskSummary
}: {
  action: TradeDirection;
  confidence: number;
  regime: string;
  changePercent: number;
  riskReward: number;
  marketStatus: string;
  riskSummary: string;
}): LiveCommitteeVote[] {
  const opposite = oppositeAction(action);
  const holdConfidence = Math.max(52, confidence - 12);
  const stretch = Math.abs(changePercent) > 0.9;
  const riskVote: TradeDirection = riskReward >= 1.8 && action !== "HOLD" ? action : "HOLD";

  return [
    {
      id: "macro-lead",
      name: "Macro Lead",
      vote: action,
      confidence,
      rationale:
        action === "LONG"
          ? "Fluxo macro segue construtivo para ouro e o price action ainda respeita a estrutura."
          : action === "SHORT"
            ? "O mercado perdeu sustentacao e o ouro mostra cansaco perto da resistencia."
            : "Macro sem vantagem clara agora.",
      role: "specialist"
    },
    {
      id: "trend-engine",
      name: "Trend Engine",
      vote: action,
      confidence: Math.min(92, confidence + 4),
      rationale: `As medias curtas seguem alinhadas com o regime atual: ${regime.toLowerCase()}.`,
      role: "specialist"
    },
    {
      id: "flow-radar",
      name: "Flow Radar",
      vote: action === "HOLD" ? "HOLD" : action,
      confidence: Math.max(55, confidence - 3),
      rationale: `Leitura de fluxo acompanha o contexto de ${marketStatus.toLowerCase()} sem ruptura agressiva contra a tese.`,
      role: "specialist"
    },
    {
      id: "volatility-guard",
      name: "Volatility Guard",
      vote: stretch ? "HOLD" : action,
      confidence: stretch ? holdConfidence : Math.max(55, confidence - 5),
      rationale: stretch ? "Preco esticado demais no curto prazo; vale preferir recuo antes de entrar." : "Volatilidade continua controlada para a tese atual.",
      role: "specialist"
    },
    {
      id: "liquidity-scout",
      name: "Liquidity Scout",
      vote: stretch && action !== "HOLD" ? opposite : action,
      confidence: stretch ? Math.max(51, confidence - 18) : Math.max(56, confidence - 6),
      rationale: stretch ? "Ha risco de sweep de liquidez antes da continuacao; cuidado com entrada atrasada." : "Liquidez ainda favorece continuidade sem distorcao grande.",
      role: "specialist"
    },
    {
      id: "risk-manager",
      name: "Risk Manager",
      vote: riskVote === action ? action : "HOLD",
      confidence: riskVote === action ? Math.max(60, confidence - 4) : holdConfidence,
      rationale: riskSummary,
      role: "risk"
    }
  ];
}
