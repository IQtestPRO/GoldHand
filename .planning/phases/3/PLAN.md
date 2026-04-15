---
phase: 3-trading-workstation-chart-first
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - apps/web/app/page.tsx
  - apps/web/components/trading-platform.tsx
  - apps/web/components/hero-chart.tsx
  - apps/web/components/live-entry-desk.tsx
  - apps/web/app/api/market/current/route.ts
  - apps/web/app/api/market/candles/route.ts
  - apps/web/app/api/signals/latest/route.ts
  - apps/web/app/api/orchestrator/status/route.ts
  - apps/web/lib/server/market.ts
  - apps/web/lib/server/orchestrator.ts
  - packages/shared/src/index.ts
autonomous: true
requirements:
  - GOLD-01
  - GOLD-02
  - GOLD-03
  - WORK-01
  - WORK-02
  - WORK-03
  - WORK-04
must_haves:
  truths:
    - "Usuario abre a home e encontra um layout chart-first com cara de mesa operacional, nao um dashboard espalhado."
    - "O grafico principal domina a leitura e deixa claro quando a referencia vem de ouro/forex real e quando a execucao segue em DEMO."
    - "A lateral resume analise em tempo real, vies de entrada, stop, alvo e invalidacao sem abrir outras telas."
    - "Saldo DEMO, ambiente ativo e guardrails continuam visiveis na mesma experiencia."
    - "A home mostra a cadeia market_data -> ai_committee -> risk_engine -> execution_engine -> audit_log, com environment_manager governando o fluxo."
  artifacts:
    - path: "apps/web/components/trading-platform.tsx"
      provides: "Layout principal da workstation chart-first e composicao da home"
    - path: "apps/web/components/hero-chart.tsx"
      provides: "Area dominante de grafico estilo exchange com copy operacional clara"
    - path: "apps/web/components/live-entry-desk.tsx"
      provides: "Painel lateral com opiniao de entrada, stop, alvo e invalidacao"
    - path: "apps/web/lib/server/market.ts"
      provides: "Snapshot unico de mercado e sinal ao vivo para ouro/forex"
    - path: "apps/web/lib/server/orchestrator.ts"
      provides: "Estado da orquestracao GSD para market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager"
    - path: "apps/web/app/api/orchestrator/status/route.ts"
      provides: "Endpoint force-dynamic para a home consultar a orquestracao atual"
  key_links:
    - from: "apps/web/components/trading-platform.tsx"
      to: "apps/web/components/hero-chart.tsx"
      via: "composicao da area principal da home"
      pattern: "HeroChart"
    - from: "apps/web/components/trading-platform.tsx"
      to: "apps/web/components/live-entry-desk.tsx"
      via: "painel lateral de decisao"
      pattern: "LiveEntryDesk"
    - from: "apps/web/components/live-entry-desk.tsx"
      to: "/api/signals/latest and /api/market/candles"
      via: "polling no-store em tempo real"
      pattern: "/api/signals/latest|/api/market/candles"
    - from: "apps/web/app/api/signals/latest/route.ts"
      to: "apps/web/lib/server/market.ts"
      via: "getLatestSignalSnapshot"
      pattern: "getLatestSignalSnapshot"
    - from: "apps/web/app/api/orchestrator/status/route.ts"
      to: "apps/web/lib/server/orchestrator.ts"
      via: "getOrchestratorStatus"
      pattern: "getOrchestratorStatus"
---

<objective>
Reposicionar a fase 3 como a entrega da nova home: uma trading workstation simples, chart-first e inspirada em exchange.

Purpose: reduzir ruido visual, transformar o grafico em protagonista e concentrar a decisao operacional em uma lateral unica, sem perder DEMO-first, risco e auditoria.
Output: home simplificada, grafico dominante para ouro/forex, painel lateral com analise/opiniao/niveis e estado de orquestracao GSD visivel.
</objective>

<context>
@AGENTS.md
@.planning/PROJECT.md
@.planning/REQUIREMENTS.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/research/SUMMARY.md
@apps/web/app/page.tsx
@apps/web/components/trading-platform.tsx
@apps/web/components/hero-chart.tsx
@apps/web/components/live-entry-desk.tsx
@apps/web/lib/server/market.ts
@apps/web/lib/server/orchestrator.ts
@apps/web/app/api/market/current/route.ts
@apps/web/app/api/market/candles/route.ts
@apps/web/app/api/signals/latest/route.ts
@apps/web/app/api/orchestrator/status/route.ts

<interfaces>
From apps/web/lib/server/market.ts:
```ts
export type MarketSignalSnapshot = {
  referenceLabel: string;
  executionSymbol: string;
  marketSource: "DEMO" | "REAL";
  interval: string;
  currentPrice: number;
  changePercent: number;
  marketStatus: string;
  regime: string;
  action: TradeDirection;
  confidence: number;
  entryPrice: number;
  entryZoneLow: number;
  entryZoneHigh: number;
  stopLoss: number;
  takeProfit: number;
  riskReward: number;
  invalidation: string;
  thesis: string;
  tacticalPlan: string;
  caution: string;
  updatedAt: string;
  committee: LiveCommitteeVote[];
};
```

From apps/web/lib/server/orchestrator.ts:
```ts
export function getOrchestratorStatus(environment: EnvironmentMode, paperRunning: boolean, killSwitchArmed: boolean): {
  id: string;
  environment: EnvironmentMode;
  status: "blocked" | "active" | "standby";
  lanes: { id: string; label: string; status: string }[];
  summary: string;
};
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Simplificar a home para uma workstation chart-first</name>
  <files>apps/web/app/page.tsx, apps/web/components/trading-platform.tsx, apps/web/components/hero-chart.tsx</files>
  <action>Refazer a composicao da home para priorizar um unico fluxo visual per WORK-01: grafico dominante a esquerda, lateral de decisao a direita e menos cards concorrendo por atencao. Preservar copy premium em pt-BR, inspiracao de exchange e clareza de ambiente. O grafico deve continuar explicando per GOLD-01 e GOLD-02 que a referencia de ouro/forex e real, enquanto a execucao segue protegida em DEMO; nao voltar para um dashboard generico com muitos widgets simetricos.</action>
  <verify>
    <automated>pnpm --filter @gold-hand/web build</automated>
  </verify>
  <done>A home fica visualmente mais simples, com o chart como protagonista e com DEMO/REAL ainda legivel sem depender de cards secundarios.</done>
</task>

<task type="auto">
  <name>Task 2: Concentrar analise, opiniao de entrada e niveis operacionais na lateral</name>
  <files>apps/web/components/live-entry-desk.tsx, apps/web/app/api/market/current/route.ts, apps/web/app/api/market/candles/route.ts, apps/web/app/api/signals/latest/route.ts, apps/web/lib/server/market.ts, packages/shared/src/index.ts</files>
  <action>Fortalecer o painel lateral per WORK-02 e WORK-03 para que a home responda em segundos: vies atual, confianca, tese curta, entrada, zona, stop, alvo, invalidacao e timestamp. Permitir leitura para ouro e pares forex prioritarios sem quebrar o contrato atual de XAU/USD. Manter polling simples e estavel, usando um snapshot unico de mercado/sinal para evitar duplicacao de logica entre rotas e UI. Saldo demo de 10 mil USD continua presente no contexto principal per GOLD-03.</action>
  <verify>
    <automated>pnpm --filter @gold-hand/web build</automated>
  </verify>
  <done>A lateral da home passa a ser a mesa de decisao principal, com opiniao acionavel e niveis de risco claros na mesma superficie.</done>
</task>

<task type="auto">
  <name>Task 3: Expor a orquestracao GSD da workstation sem esconder risco e auditoria</name>
  <files>apps/web/components/trading-platform.tsx, apps/web/app/api/orchestrator/status/route.ts, apps/web/lib/server/orchestrator.ts</files>
  <action>Fechar WORK-04 tornando visivel na home a cadeia market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager. O objetivo nao e criar automacao total nesta fase; e deixar clara a origem da analise, o gate de risco, o estado da execucao e a trilha auditavel que sustenta a decisao. Incluir environment_manager como lane explicita e manter o kill switch como bloqueio operacional dominante quando armado.</action>
  <verify>
    <automated>pnpm --filter @gold-hand/web build</automated>
  </verify>
  <done>A home comunica como a decisao nasce, passa pelo risco, chega na execucao demo e permanece auditavel sob controle do ambiente ativo.</done>
</task>

</tasks>

<verification>
Executar `pnpm --filter @gold-hand/web build`.
Subir a web e validar manualmente `/` com foco nestes pontos:
- o chart ocupa a area dominante da home;
- a lateral entrega vies, entrada, stop, alvo e invalidacao sem abrir outra pagina;
- o saldo demo, o ambiente ativo e o kill switch continuam visiveis;
- a home mostra a cadeia market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager.
</verification>

<success_criteria>
- Home deixa de parecer um dashboard disperso e vira uma workstation chart-first coerente.
- Ouro/forex ao vivo e decisao operacional ficam concentrados em uma unica superficie.
- Stop, alvo e invalidacao aparecem com a mesma prioridade visual da opiniao de entrada.
- A home reforca DEMO-first e a separacao entre referencia real de mercado e execucao demo.
- A orquestracao GSD fica inteligivel para futuras fases sem esconder auditoria ou risco.
</success_criteria>

<output>
Ao concluir a execucao, registrar um resumo em `.planning/phases/3/SUMMARY.md` com a nova home workstation, os contratos de sinal/mercado e o estado da orquestracao exibido na tela.
</output>
