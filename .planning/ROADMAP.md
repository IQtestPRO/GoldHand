# Roadmap: Gold Hand

## Overview

Gold Hand avanca em quatro entregas coerentes: primeiro a base premium de operacao segura em pt-BR, depois a confianca operacional dos conectores Binance Spot Demo, em seguida a home chart-first em formato de trading workstation com ouro/forex e contexto demo explicito, e por fim a camada de orquestracao que prepara market data, comite, risco, execucao e futuros fluxos GSD sem confundir demo com real.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [ ] **Phase 1: Plataforma Core & Safety UX** - Base premium em pt-BR com navegacao consistente, DEMO/REAL visivel e kill switch claro.
- [ ] **Phase 2: Binance Spot Demo & Connectors** - Conectores protegidos validam Binance Spot Demo e deixam o caminho para Spot Real preparado.
- [ ] **Phase 3: Trading Workstation Chart-First** - Home vira uma mesa de decisao simples, inspirada em exchange, com grafico dominante, opiniao operacional e orquestracao visivel.
- [ ] **Phase 4: Orquestracao & GSD Agents** - Estrutura de agentes e operacao prepara market data, comite, risco, execucao e evolucao futura do projeto.

## Phase Details

### Phase 1: Plataforma Core & Safety UX
**Goal**: Usuario opera a plataforma inteira com UX premium em pt-BR e entende sem esforco quando esta em DEMO, quando entra em REAL e quando o kill switch bloqueia novas execucoes.
**Depends on**: Nothing (first phase)
**Requirements**: PLAT-01, PLAT-02, PLAT-03, ENV-01, ENV-02, ENV-03, ENV-04
**Success Criteria** (what must be TRUE):
  1. Usuario navega entre Dashboard, Comite, Trades, Risk, Connectors, Settings e Audit em uma linguagem visual unica e premium.
  2. Plataforma inicia em DEMO por padrao e o ambiente ativo fica visivel no topo global em qualquer tela.
  3. Usuario so consegue trocar de DEMO para REAL por uma confirmacao explicita, e pode voltar de REAL para DEMO imediatamente.
  4. Kill switch global fica visivel na interface e bloqueia novas execucoes sem ambiguidade operacional.
**Plans**: 3 plans

Plans:
- [ ] 01-01: Consolidar shell de navegacao premium em pt-BR e estados globais de ambiente.
- [ ] 01-02: Endurecer fluxo DEMO/REAL com modal de confirmacao e retorno imediato para DEMO.
- [ ] 01-03: Integrar kill switch e sinais operacionais visiveis no topo da experiencia.
**UI hint**: yes

### Phase 2: Binance Spot Demo & Connectors
**Goal**: Usuario valida a Binance Spot Demo pela tela Connectors com status confiavel, segredos protegidos no backend e estrutura reaproveitavel para Spot Real.
**Depends on**: Phase 1
**Requirements**: BNB-01, BNB-02, BNB-03, BNB-04
**Success Criteria** (what must be TRUE):
  1. Usuario testa a conexao da Binance Spot Demo a partir da tela Connectors e recebe retorno claro de sucesso ou falha.
  2. Sistema exibe por ambiente o status da conexao, endpoint, trecho mascarado da API key e ultimo heartbeat.
  3. Sistema consulta horario do servidor Binance e informacoes basicas da conta demo sem expor credenciais na UI.
  4. Fluxo demo e o caminho principal e a camada de conectores fica pronta para ativacao futura de Spot Real.
**Plans**: 3 plans

Plans:
- [ ] 02-01: Implementar gateway server-side para teste e heartbeat de Binance Spot Demo usando `.env`.
- [ ] 02-02: Sincronizar Connectors UI com status, endpoint, API key mascarada e telemetria basica.
- [ ] 02-03: Preparar contrato de ambientes para suportar Demo primeiro e Real depois sem duplicar a integracao.
**UI hint**: yes

### Phase 3: Trading Workstation Chart-First
**Goal**: Usuario abre a home e encontra uma trading workstation simples, chart-first, com ouro/forex ao vivo, painel lateral de decisao, niveis operacionais claros e orquestracao visivel sem confundir referencia real com execucao demo.
**Depends on**: Phase 2
**Requirements**: GOLD-01, GOLD-02, GOLD-03, WORK-01, WORK-02, WORK-03, WORK-04
**Success Criteria** (what must be TRUE):
  1. Usuario ve uma area de grafico dominante, estilo exchange, ocupando a maior parte da home.
  2. Um painel lateral resume analise em tempo real, vies/opiniao de entrada e confianca para ouro/forex.
  3. Entrada, stop, alvo e invalidacao aparecem na mesma superficie da decisao.
  4. O contexto DEMO/REAL e o saldo demo continuam visiveis na home sem competir com o grafico.
  5. A home mostra o estado dos modulos market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager.
**Plans**: 3 plans

Plans:
- [ ] 03-01: Simplificar a home em uma workstation chart-first com layout exchange e grafico dominante.
- [ ] 03-02: Concentrar analise em tempo real, opiniao de entrada e niveis de risco no painel lateral de decisao.
- [ ] 03-03: Expor a orquestracao GSD da home conectando market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager.
**UI hint**: yes

### Phase 4: Orquestracao & GSD Agents
**Goal**: O projeto ganha uma espinha dorsal de orquestracao para market data, comite, risco, execucao e engenharia de prompts, com artefatos GSD suficientes para futuras fases serem pesquisadas, planejadas e executadas com seguranca.
**Depends on**: Phase 3
**Requirements**: ORCH-01, ORCH-02, ORCH-03
**Success Criteria** (what must be TRUE):
  1. Sistema possui fronteiras claras entre market data, comite, risco e execucao para futuras automacoes.
  2. Projeto possui base GSD utilizavel com roadmap e estado atual suficientes para orientar trabalho futuro.
  3. Agentes futuros conseguem identificar ambiente padrao, restricoes de risco e ordem recomendada das proximas entregas antes de alterar fluxos operacionais.
  4. Um agente local `Prompt Master` define como agentes Codex/GSD devem receber contexto, risco, criterio de validacao e regras de seguranca antes de qualquer delegacao.
**Plans**: 3 plans

Plans:
- [ ] 04-01: Definir contratos e pontos de acoplamento entre market data, comite, risco, execucao e auditoria.
- [ ] 04-02: Fechar camada operacional GSD para que pesquisa, planejamento e execucao futura partam de contexto consistente.
- [ ] 04-03: Criar Prompt Master local para padronizar delegacao, contexto operacional e guardrails dos agentes.

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Plataforma Core & Safety UX | 0/3 | Not started | - |
| 2. Binance Spot Demo & Connectors | 0/3 | Not started | - |
| 3. Trading Workstation Chart-First | 0/3 | Not started | - |
| 4. Orquestracao & GSD Agents | 0/3 | Not started | - |
