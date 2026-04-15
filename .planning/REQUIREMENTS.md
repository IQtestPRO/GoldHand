# Requirements: Gold Hand

**Defined:** 2026-04-13
**Core Value:** Operar ouro com confianca visual e operacional, deixando impossivel confundir dinheiro demo com dinheiro real.

## v1 Requirements

### Plataforma

- [ ] **PLAT-01**: Usuario ve a plataforma inteira em pt-BR com UX premium e leitura rapida
- [ ] **PLAT-02**: Usuario navega entre Dashboard, Comite, Trades, Risk, Connectors, Settings e Audit sem mudar de linguagem visual
- [ ] **PLAT-03**: Usuario entende imediatamente se esta em DEMO ou REAL pelo topo global

### Ambiente

- [ ] **ENV-01**: Plataforma inicia sempre em DEMO por padrao
- [ ] **ENV-02**: Usuario alterna de DEMO para REAL apenas via modal premium com confirmacao explicita
- [ ] **ENV-03**: Usuario volta de REAL para DEMO imediatamente
- [ ] **ENV-04**: Kill switch global bloqueia novas execucoes e fica visivel na interface

### Binance Spot Demo

- [ ] **BNB-01**: Usuario testa a conexao da Binance Spot Demo a partir da tela Connectors
- [ ] **BNB-02**: Sistema mostra status da conexao, endpoint, trecho da API key e ultimo heartbeat por ambiente
- [ ] **BNB-03**: Sistema consulta horario do servidor Binance e informacoes basicas da conta demo
- [ ] **BNB-04**: Sistema suporta Spot Demo e estrutura pronta para Spot Real

### Ouro Ao Vivo

- [ ] **GOLD-01**: Usuario ve na home uma area de grafico dominante, estilo exchange, com referencia principal de ouro ao vivo
- [ ] **GOLD-02**: O grafico principal deixa claro que a referencia e ouro/forex real enquanto a execucao continua em dinheiro demo
- [ ] **GOLD-03**: O dashboard mostra saldo DEMO inicial de 10 mil USD

### Trading Workstation

- [ ] **WORK-01**: Usuario abre a home e encontra uma workstation simples, chart-first, com layout inspirado em exchange
- [ ] **WORK-02**: Painel lateral mostra analise em tempo real e uma opiniao de entrada objetiva para ouro/forex
- [ ] **WORK-03**: A mesma leitura operacional explicita entrada, stop, alvo e invalidacao sem obrigar navegacao extra
- [ ] **WORK-04**: A home mostra como market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager se conectam a decisao atual

### Orquestracao

- [ ] **ORCH-01**: Sistema possui um agente/orquestrador para market data, comite, risco e execucao
- [ ] **ORCH-02**: Projeto possui base GSD com docs de projeto, requirements e roadmap
- [ ] **ORCH-03**: Projeto fica preparado para agentes GSD pesquisarem, planejarem e evoluirem fases futuras
- [ ] **ORCH-04**: Projeto possui um Prompt Master local para padronizar delegacao, risco, ambiente e validacao de agentes Codex/GSD

## v2 Requirements

### Execucao Real

- **LIVE-01**: Usuario autentica Binance Spot Real com politicas adicionais de aprovacao
- **LIVE-02**: Sistema envia ordens reais com dupla confirmacao e trilha completa de auditoria

### Dados Ao Vivo

- **DATA-01**: Sistema consome WebSocket Binance para market data em tempo real e user stream
- **DATA-02**: Sistema persiste eventos, ordens e sinais em PostgreSQL/Redis

## Out of Scope

| Feature | Reason |
|---------|--------|
| Execucao automatica em REAL sem gate manual | Risco elevado para esta etapa |
| Exposicao de API key/secret na UI | Violaria seguranca basica |
| Dependencia exclusiva de FastAPI para rodar localmente | Runtime Python ausente na maquina atual |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| PLAT-01 | Phase 1 | Pending |
| PLAT-02 | Phase 1 | Pending |
| PLAT-03 | Phase 1 | Pending |
| ENV-01 | Phase 1 | Pending |
| ENV-02 | Phase 1 | Pending |
| ENV-03 | Phase 1 | Pending |
| ENV-04 | Phase 1 | Pending |
| BNB-01 | Phase 2 | Pending |
| BNB-02 | Phase 2 | Pending |
| BNB-03 | Phase 2 | Pending |
| BNB-04 | Phase 2 | Pending |
| GOLD-01 | Phase 3 | Pending |
| GOLD-02 | Phase 3 | Pending |
| GOLD-03 | Phase 3 | Pending |
| WORK-01 | Phase 3 | Pending |
| WORK-02 | Phase 3 | Pending |
| WORK-03 | Phase 3 | Pending |
| WORK-04 | Phase 3 | Pending |
| ORCH-01 | Phase 4 | Pending |
| ORCH-02 | Phase 4 | Pending |
| ORCH-03 | Phase 4 | Pending |
| ORCH-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 22 total
- Mapped to phases: 22
- Unmapped: 0 ?

---
*Requirements defined: 2026-04-13*
*Last updated: 2026-04-13 after local runtime fallback and GSD bootstrap*
