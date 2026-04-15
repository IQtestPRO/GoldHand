---
phase: 1-platform-core-safety-ux
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - apps/web/app/layout.tsx
  - apps/web/app/page.tsx
  - apps/web/app/[section]/page.tsx
  - apps/web/components/platform-shell.tsx
  - apps/web/components/trading-platform.tsx
  - apps/web/components/hero-chart.tsx
  - apps/web/lib/api.ts
  - apps/web/lib/mock-data.ts
  - apps/web/lib/server/env.ts
  - apps/web/lib/server/binance.ts
  - apps/web/lib/server/platform-state.ts
  - apps/web/app/api/environment/current/route.ts
  - apps/web/app/api/environment/switch/route.ts
  - apps/web/app/api/kill-switch/route.ts
  - apps/web/app/api/paper/start/route.ts
  - apps/web/app/api/audit-log/route.ts
  - apps/web/app/api/connectors/binance/test/route.ts
  - packages/shared/src/index.ts
autonomous: true
requirements:
  - PLAT-01
  - PLAT-02
  - PLAT-03
  - ENV-01
  - ENV-02
  - ENV-03
  - ENV-04
must_haves:
  truths:
    - "Usuario navega por toda a plataforma em pt-BR dentro de uma linguagem visual unica e premium."
    - "DEMO abre por padrao com saldo demo visivel e o ambiente ativo aparece no topo global em qualquer rota."
    - "A troca para REAL exige confirmacao explicita e o retorno para DEMO acontece imediatamente."
    - "Kill switch global bloqueia novas execucoes e esse estado fica visivel no shell, no risco e na auditoria."
    - "Grafico ao vivo e conectores podem exibir referencia real e saude operacional sem confundir isso com capital real."
  artifacts:
    - path: "apps/web/components/platform-shell.tsx"
      provides: "Shell premium global com environment manager e guardrails visiveis"
    - path: "apps/web/components/trading-platform.tsx"
      provides: "Superficies de dashboard, risco, conectores e auditoria com copy coerente"
    - path: "apps/web/lib/server/platform-state.ts"
      provides: "Estado DEMO-first, kill switch, auditoria e fallback local"
    - path: "apps/web/app/api/environment/switch/route.ts"
      provides: "Gate server-side de troca DEMO/REAL"
    - path: "apps/web/app/api/kill-switch/route.ts"
      provides: "Controle server-side do kill switch"
    - path: "apps/web/app/api/connectors/binance/test/route.ts"
      provides: "Teste server-side de conector com dados mascarados"
    - path: "apps/web/components/hero-chart.tsx"
      provides: "Grafico principal com copy clara separando referencia real e execucao demo"
  key_links:
    - from: "apps/web/components/platform-shell.tsx"
      to: "apps/web/lib/api.ts"
      via: "fetchEnvironmentSnapshot, switchPlatformEnvironment, setGlobalKillSwitch, testBinanceConnector"
      pattern: "fetchEnvironmentSnapshot|switchPlatformEnvironment|setGlobalKillSwitch|testBinanceConnector"
    - from: "apps/web/lib/api.ts"
      to: "apps/web/app/api/environment/* and apps/web/app/api/kill-switch/route.ts"
      via: "fallback /api quando FastAPI nao responde"
      pattern: "PRIMARY_API_BASE_URL|FALLBACK_API_BASE_URL"
    - from: "apps/web/app/api/connectors/binance/test/route.ts"
      to: "apps/web/lib/server/binance.ts"
      via: "testConnection"
      pattern: "testConnection"
    - from: "apps/web/lib/server/platform-state.ts"
      to: "apps/web/app/api/audit-log/route.ts"
      via: "appendLog -> listAuditLog"
      pattern: "appendLog|listAuditLog"
---

<objective>
Consolidar a fase 1 como uma unica entrega executavel que fecha a base premium de seguranca operacional do produto.

Purpose: travar DEMO como padrao, proteger REAL por design e deixar shell, conectores, grafico ao vivo, fallback local e guardrails lendo como uma mesma experiencia.
Output: um shell global coerente em pt-BR, um state manager local em Next/Node para ambiente e risco, e superficies operacionais que deixam impossivel confundir dado real com dinheiro real.

Escopo desta fase: este plano cobre a integracao de UX e seguranca dos conectores e do grafico ao vivo porque eles ja aparecem no shell atual. O endurecimento completo de Binance e dados ao vivo continua sendo aprofundado nas fases 2 e 3.
</objective>

<context>
@AGENTS.md
@.planning/PROJECT.md
@.planning/REQUIREMENTS.md
@.planning/ROADMAP.md
@.planning/STATE.md
@packages/shared/src/index.ts
@apps/web/components/platform-shell.tsx
@apps/web/components/trading-platform.tsx
@apps/web/components/hero-chart.tsx
@apps/web/lib/api.ts
@apps/web/lib/server/platform-state.ts
@apps/web/lib/server/binance.ts
@apps/web/app/api/environment/current/route.ts
@apps/web/app/api/environment/switch/route.ts
@apps/web/app/api/kill-switch/route.ts
@apps/web/app/api/paper/start/route.ts
@apps/web/app/api/audit-log/route.ts
@apps/web/app/api/connectors/binance/test/route.ts

<interfaces>
From packages/shared/src/index.ts:
```ts
export type EnvironmentMode = "DEMO" | "REAL";
export interface EnvironmentState {
  current: EnvironmentMode;
  target: EnvironmentMode;
  realEnabled: boolean;
  confirmationRequired: boolean;
  connectionStatus: "connected" | "warning" | "offline";
  currentBalance: number;
  connectedAccount: string;
  killSwitchArmed: boolean;
  paperRunning?: boolean;
}
export interface BrokerConnection {
  environment: EnvironmentMode;
  status: "connected" | "warning" | "offline";
  lastHeartbeat: string;
  apiKeyHint: string;
  baseUrl?: string;
  wsUrl?: string;
  lastServerTime?: string | null;
  lastMessage?: string;
}
export interface AuditLog {
  category: string;
  environment: EnvironmentMode;
  actor: string;
  detail: string;
  createdAt: string;
}
```

From apps/web/lib/api.ts:
```ts
export async function fetchEnvironmentSnapshot(): Promise<EnvironmentSnapshot>;
export async function fetchAuditLog(): Promise<AuditLog[]>;
export async function switchPlatformEnvironment(targetEnvironment: EnvironmentMode, acknowledgedRealRisk: boolean): Promise<EnvironmentState>;
export async function startPaperEngine(): Promise<EnvironmentState>;
export async function setGlobalKillSwitch(enabled: boolean): Promise<EnvironmentState>;
export async function testBinanceConnector(environment: EnvironmentMode): Promise<ConnectorTestResponse>;
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Consolidar shell premium em pt-BR e contexto operacional global</name>
  <files>apps/web/app/layout.tsx, apps/web/app/page.tsx, apps/web/app/[section]/page.tsx, apps/web/components/platform-shell.tsx, apps/web/components/trading-platform.tsx, apps/web/lib/mock-data.ts, packages/shared/src/index.ts</files>
  <action>Usar o shell atual como base e fechar a linguagem visual unica para Painel, Comite, Operacoes, Controle de risco, Conectores, Configuracoes e Auditoria. O ambiente ativo precisa ficar sempre visivel no topo e na lateral, com saldo, conta conectada, postura operacional e copy consistente em pt-BR. Preservar DEMO como abertura padrao, manter o design premium existente e garantir que grafico ao vivo e conectores herdem o mesmo contexto de ambiente sem qualquer manuseio de credencial no frontend.</action>
  <verify>
    <automated>pnpm --filter @gold-hand/web build</automated>
  </verify>
  <done>Todas as rotas principais renderizam dentro do mesmo shell, a plataforma abre em DEMO por padrao e o usuario enxerga o ambiente atual sem precisar interpretar widgets secundarios.</done>
</task>

<task type="auto">
  <name>Task 2: Endurecer state manager local e guardrails DEMO-first</name>
  <files>apps/web/lib/api.ts, apps/web/lib/server/platform-state.ts, apps/web/app/api/environment/current/route.ts, apps/web/app/api/environment/switch/route.ts, apps/web/app/api/kill-switch/route.ts, apps/web/app/api/paper/start/route.ts, apps/web/app/api/audit-log/route.ts</files>
  <action>Tratar o fallback local em Next/Node como fonte operacional padrao enquanto FastAPI estiver indisponivel localmente. Garantir boot em DEMO com 10 mil USD, ativacao REAL apenas com acknowledge explicito, retorno imediato para DEMO, kill switch global bloqueando novas execucoes e logando cada mudanca de ambiente ou guardrail. Expor para a UI apenas estado operacional e auditoria; nunca segredos ou payloads sensiveis.</action>
  <verify>
    <automated>pnpm --filter @gold-hand/web build</automated>
  </verify>
  <done>As rotas de environment, paper, kill switch e audit log formam uma maquina de estado DEMO-first coerente, resiliente ao fallback local e com trilha de auditoria para cada transicao relevante.</done>
</task>

<task type="auto">
  <name>Task 3: Amarrar conectores, grafico ao vivo e copy de risco ao mesmo contrato de seguranca</name>
  <files>apps/web/components/hero-chart.tsx, apps/web/components/trading-platform.tsx, apps/web/app/api/connectors/binance/test/route.ts, apps/web/lib/server/binance.ts, apps/web/lib/server/env.ts, apps/web/lib/server/platform-state.ts</files>
  <action>Fechar a narrativa operacional da fase 1: o grafico principal precisa afirmar que XAU/USD e referencia real de mercado enquanto a execucao continua em dinheiro demo; a tela de conectores precisa mostrar heartbeat, endpoint, horario do servidor e hint mascarado de API key por ambiente; e a auditoria precisa refletir testes de conector e guardrails. Manter leitura de `.env` somente server-side, preservar DEMO/testnet como caminho principal e deixar REAL preparado, mas nunca autoativado.</action>
  <verify>
    <automated>pnpm --filter @gold-hand/web build</automated>
  </verify>
  <done>Usuario consegue ler mercado ao vivo, saude dos conectores, ambiente ativo, risco e auditoria sem ambiguidade entre referencia real de dados e uso real de capital.</done>
</task>

</tasks>

<verification>
Executar `pnpm --filter @gold-hand/web build`.
Subir a web e validar manualmente `/`, `/risk-control`, `/connectors` e `/audit-log`.
Confirmar na UI:
- DEMO abre por padrao.
- REAL so abre via modal com confirmacao explicita.
- Voltar para DEMO e imediato.
- Emergency Stop muda postura operacional e gera trilha de auditoria.
- Conectores e grafico ao vivo deixam claro que dado real nao significa execucao real.
</verification>

<success_criteria>
- Navegacao, copy e layout de todas as rotas principais permanecem premium e coerentes em pt-BR.
- DEMO segue como padrao visivel, REAL permanece protegido e kill switch fica impossivel de ignorar.
- Fallback local em Next/Node sustenta ambiente, auditoria e guardrails sem depender do runtime Python.
- Conectores, grafico ao vivo e auditoria reforcam a separacao entre leitura de mercado real e execucao demo.
</success_criteria>

<output>
Ao concluir a execucao, registrar um resumo em `.planning/phases/1/SUMMARY.md` com o estado final do shell, dos guardrails e das superficies operacionais.
</output>
