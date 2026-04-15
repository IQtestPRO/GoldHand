# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-13)

**Core value:** Operar ouro com confianca visual e operacional, deixando impossivel confundir dinheiro demo com dinheiro real.
**Current focus:** Phase 4 - Orquestracao & GSD Agents, com Prompt Master local para orientar delegacao segura

## Current Position

Phase: 1 of 4 (Plataforma Core & Safety UX)
Plan: 0 of 3 in current phase
Status: Scaffolding orchestration
Last activity: 2026-04-14 - Fase 4 ganhou Prompt Master local, lane de orquestracao dedicada e base GSD reforcada para agentes Codex/GSD
Next phases: Phase 2 - Binance Spot Demo & Connectors; Phase 3 - Ouro Ao Vivo & Graficos; Phase 4 - Orquestracao & GSD Agents

Progress: [..........] 0%

## Performance Metrics

**Velocity:**
- Total plans completed: 0
- Average duration: -
- Total execution time: 0.0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 1-4 | 0 | 0m | - |

**Recent Trend:**
- Last 5 plans: none
- Trend: Stable

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Phase 1 baseline: DEMO segue como ambiente inicial com saldo fixo de 10 mil USD.
- Phase 2 baseline: Credenciais Binance ficam somente em `.env` e a UI nunca expoe segredo.
- Phase 3 baseline: Ouro ao vivo usa referencia XAU/USD com copy clara separando mercado real de execucao demo.
- Novo foco aprovado: a home vira uma trading workstation simples, chart-first, inspirada em exchange, com painel lateral de decisao.
- Novo reforco aprovado: o bot passa a guardar memoria persistente em disco, reavaliar setups antigos e usar esse historico para ajustar a confianca das proximas entradas.
- Direcao visual revisada: a leitura primaria deve soar como parceiro de mesa em pt-BR, a faixa textual do topo deve sair do first fold e comite/memoria devem ir para uma camada secundaria da decisao.
- Refinamento executado: a voz do bot foi humanizada, o topo perdeu a faixa textual persistente e o grafico passou a combinar embed oficial de XAU/USD com fallback local.
- Phase 4 baseline: Fallback local em Node/Next destrava a plataforma enquanto Python estiver ausente no PATH.
- Nova baseline da engine: sinal, memoria, risco e monitoramento passam a ser camadas separadas, seguindo o melhor de Freqtrade, OctoBot e AI-Trader sem importar a complexidade inteira deles.
- Nova baseline de memoria: estudos antigos nao ficam crescendo sem controle; observacoes velhas sao compactadas em padroes agregados e a memoria nunca aprova execucao sozinha.
- Nova baseline de agentes: toda delegacao relevante deve passar por um Prompt Master local que explicita ambiente, risco, resultado esperado e validacao antes de envolver outros agentes.

### Pending Todos

- Evoluir de fallback local para feed nativo proprio de XAU/USD quando o provedor de candles estiver definido.
- Construir backtester reaproveitando exatamente o mesmo pipeline `feature -> signal -> risk`.
- Conectar a fase 4 aos proximos trabalhos de Binance para que Prompt Master e lanes do orquestrador orientem a execucao.

### Blockers/Concerns

- Runtime local atual nao conta com Python no PATH; integracoes operacionais precisam de fallback em Node/Next.
- Fluxos Binance devem preservar Demo como padrao e Real como ambiente protegido por confirmacao forte.

## Session Continuity

Last session: 2026-04-14 00:00
Stopped at: Integracao dos melhores padroes dos 3 bots externos na engine local da workstation
Resume file: .planning/phases/3/SUMMARY.md
