# Gold Hand

## What This Is

Gold Hand e uma trading workstation web premium, simples e chart-first, focada primeiro em ouro e pares forex com execucao protegida em DEMO e ativacao de REAL sob guardrails fortes. O produto combina grafico dominante, painel lateral de decisao, conectores Binance, controle de risco, analise em tempo real e auditoria operacional em uma experiencia unica em pt-BR.

## Core Value

Operar ouro com confianca visual e operacional, deixando impossivel confundir dinheiro demo com dinheiro real.

## Requirements

### Validated

- ? Plataforma web premium em Next.js com UX escura, clara e interativa — base implementada
- ? Environment manager com DEMO/REAL no topo — base implementada
- ? Tela Connectors para Binance Spot Demo/Real — base implementada

### Active

- [ ] Conectar Binance Spot Demo com credenciais do `.env` sem depender de runtime Python local
- [ ] Simplificar a home para uma trading workstation chart-first inspirada em exchange
- [ ] Exibir grafico dominante de ouro/forex em tempo real mantendo execucao protegida em dinheiro demo
- [ ] Sincronizar painel lateral de decisao com analise em tempo real, opiniao de entrada e niveis operacionais claros
- [ ] Explicitar stop, alvo e invalidacao na mesma superficie da decisao
- [ ] Sincronizar estado operacional, saldo demo, kill switch e auditoria entre UI e backend/fallback local
- [ ] Preparar camada de orquestracao de agentes para market_data, ai_committee, risk_engine, execution_engine, audit_log e environment_manager
- [ ] Aplicar workflow GSD ao projeto com docs, roadmap e agentes dedicados

### Out of Scope

- Execucao real automatica sem confirmacao manual — excluido por risco operacional
- Hardcode de credenciais na UI ou no codigo — excluido por seguranca
- Dependencia obrigatoria de Binance REAL para validar a experiencia demo — excluido nesta etapa

## Context

- Monorepo com `apps/web`, `apps/api`, `services/engine`, `services/execution`, `services/backtester`, `packages/ui` e `packages/shared`
- Frontend principal em Next.js 15 + TypeScript + Tailwind
- Backend principal em FastAPI, mas a maquina atual esta sem Python no PATH
- O usuario ja gerou credenciais da Binance Spot Test Network e as colou em `.env`
- O foco atual e deixar a plataforma funcional localmente com ouro ao vivo, demo com 10 mil USD e base pronta para GSD agents

## Constraints

- **Seguranca**: Credenciais Binance devem ficar em `.env` — nunca expostas na UI
- **Runtime local**: Python nao esta disponivel no PATH da maquina — e preciso fallback em Node/Next para destravar a plataforma local
- **Produto**: A UI precisa permanecer premium, em pt-BR e com forte clareza visual
- **Risco**: DEMO e o ambiente padrao — REAL deve continuar protegido por confirmacao forte

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| DEMO como ambiente inicial com saldo fixo de 10 mil USD | Claridade e seguranca operacional | ? Good |
| Ouro ao vivo via referencia XAU/USD no grafico principal | Representa o ouro real em tempo real com melhor legibilidade | ? Good |
| Home vira uma workstation simples e chart-first inspirada em exchange | A tela principal precisa priorizar leitura, contexto e decisao em segundos | ? Good |
| Binance Spot Demo como camada de autenticacao e execucao protegida | Mantem alinhamento com a operacao futura em Spot | — Pending |
| Fallback local em Next API para contornar ausencia de Python | Destrava a plataforma na maquina atual | — Pending |
| Aplicar GSD ao projeto com planejamento local | Estrutura a evolucao e orquestracao de agentes | — Pending |

## Evolution

Este documento evolui nas transicoes de fase e nos marcos principais.

1. Requisitos validados migram para Validated com referencia de fase.
2. Novos requisitos emergentes entram em Active.
3. Decisoes importantes entram em Key Decisions com outcome.
4. O texto de What This Is deve ser atualizado se o produto derivar.

---
*Last updated: 2026-04-13 after Binance demo integration and local runtime fallback planning*
