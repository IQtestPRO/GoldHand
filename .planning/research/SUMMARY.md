# Research Summary: Gold Hand

**Domain:** premium AI trading platform focused on gold, Binance Spot Demo, local Next fallback, protected REAL environment
**Researched:** 2026-04-13
**Overall confidence:** MEDIUM

## Executive Summary

Gold Hand should stay Node-first for the local MVP. The current monorepo already has the right control-plane base: Next.js 15, React 19, TypeScript, Tailwind, pnpm workspace, and a clear DEMO-first product shape. The practical move is not "finish FastAPI first". The practical move is to treat Next as the local backend-for-frontend and operational control plane, keep Binance secrets in server-only modules, and move all protected actions behind Route Handlers running in the Node runtime.

Binance Spot Test Network is viable for connector testing, account reads, signed requests, and protected demo order flows, but it is not a durable environment. Official docs confirm separate testnet REST/WSS endpoints, `/api`-only coverage, periodic resets, 24h WebSocket disconnects, ping/pong requirements, and timing-sensitive signed requests. That means Gold Hand must persist its own audit and operational state instead of trusting Binance testnet as history storage.

Gold data must be treated as a separate concern from execution venue. I did not find an official Binance Spot doc exposing native XAU/USD spot trading in the research set. Twelve Data officially exposes `XAU/USD` commodity data through REST and WebSocket, so the clean architecture is: use XAU/USD as the reference market feed, while demo execution remains on Binance Spot Testnet or an internal paper ledger. This is the single biggest modeling decision because it affects charts, signals, execution semantics, and user messaging.

For architecture, the recommended split is: Next UI + Route Handlers as control plane, a server-only domain layer for secrets/risk/environment, Postgres as durable source of truth for audit/order state, and Redis Streams/BullMQ only for transient job delivery and fan-out. For local single-instance development, a Next `instrumentation.ts` bootstrap can start a lightweight market supervisor. For hosted or multi-instance environments, long-lived streams should move to a separate worker process.

## Key Findings

**Stack:** Keep Next.js 15/React 19 as the primary app shell and local BFF; do not block progress on FastAPI.
**Architecture:** Separate control plane, market-data ingestion, execution approval, and append-only audit storage.
**Critical pitfall:** Mixing XAU/USD reference pricing with Binance executable symbols and assuming testnet data is durable.

## Implications for Roadmap

Based on research, suggested phase structure:

1. **Phase 1 - Local Control Plane Hardening** - lock the product around Next server-only modules, DEMO-first environment manager, kill switch, and audit envelope.
   - Addresses: `PLAT-01`, `PLAT-02`, `PLAT-03`, `ENV-01`, `ENV-02`, `ENV-03`, `ENV-04`
   - Avoids: secret leakage through client code, environment confusion, accidental REAL exposure

2. **Phase 2 - Binance Demo Connector and Ledger** - implement signed REST access, account sync, heartbeat, order validation, and durable local ledger for connector state and demo execution history.
   - Addresses: `BNB-01`, `BNB-02`, `BNB-03`, `BNB-04`
   - Avoids: trusting testnet as source of truth, missing exchange filters, unsigned or stale-timestamp failures

3. **Phase 3 - Gold Reference Data Plane** - add XAU/USD feed, chart labeling, fallback polling, and explicit messaging that market reference is gold while execution remains demo/protected.
   - Addresses: `GOLD-01`, `GOLD-02`, `GOLD-03`
   - Avoids: venue/reference confusion, misleading fills, fake "real gold" semantics

4. **Phase 4 - Orchestration and Governance** - add market_data, ai_committee, risk_engine, execution_engine, audit_log, and environment_manager as bounded modules with queue-backed workflows.
   - Addresses: `ORCH-01`, `ORCH-02`, `ORCH-03`
   - Avoids: AI agents placing orders directly, missing review gates, missing auditability

5. **Later milestone - REAL Activation Hardening** - leave live trading for a later milestone after audit, approvals, auth, and manual confirmation flows are production-grade.
   - Addresses later: `LIVE-01`, `LIVE-02`
   - Avoids: shipping live execution before governance exists

**Phase ordering rationale:**
- Phase 1 must come first because every later connector and agent depends on protected environment boundaries.
- Phase 2 must precede Phase 3 because the platform needs a trustworthy demo execution and connector state model before mixing in gold reference data.
- Phase 3 should precede Phase 4 because agent orchestration without a clear reference market model creates garbage signals and confused UX.
- REAL should be a later milestone, not a v1 shortcut.

**Research flags for phases:**
- Phase 2: deeper research needed on which Binance Spot Demo symbol set is actually available on testnet for gold-adjacent execution; do not assume `PAXGUSDT` exists without querying `exchangeInfo`.
- Phase 3: deeper research needed on data vendor cost/licensing if true streaming XAU/USD is required in production.
- Phase 4: deeper research needed on model/provider choice and agent governance, because "AI committee" is a product primitive, not just an infra task.
- Phase 1: standard patterns; low research risk.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Next/Binance/XAU data direction is well-supported; exact durable-storage library choices are still opinionated engineering decisions |
| Features | MEDIUM | Derived mostly from local requirements, not full competitor research |
| Architecture | MEDIUM | Control-plane split is strong; hosted deployment shape still depends on future infra choice |
| Pitfalls | HIGH | Major risks are directly supported by official Next and Binance docs plus repo constraints |

## Gaps to Address

- Decide whether v1 demo execution is true Binance demo order routing only, or a mixed model with internal paper fills against XAU/USD.
- Query Binance testnet `exchangeInfo` during implementation before hardcoding any gold-adjacent symbol assumptions.
- Decide whether local-only single-instance mode is enough for the first shipped milestone, or whether worker separation is required immediately.
- Validate the commercial and latency fit of Twelve Data for production-grade commodity streaming before Phase 3 is finalized.
