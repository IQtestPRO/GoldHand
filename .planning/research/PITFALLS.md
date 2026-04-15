# Domain Pitfalls

**Domain:** gold-first AI trading platform with Binance Spot Demo and protected REAL environment
**Researched:** 2026-04-13

## Critical Pitfalls

### Pitfall 1: Treating Gold Reference Price as an Executable Binance Market

**What goes wrong:** The UI shows XAU/USD as if it were the same object being traded on Binance Spot Demo.
**Why it happens:** Product language says "ouro ao vivo", but exchange integration says Binance Spot. Those are not automatically the same market.
**Consequences:** Fake fills, misleading PnL, broken trust, and a chart that implies exposure the execution layer does not actually have.
**Prevention:** Model `reference_symbol` and `execution_symbol` separately from day one.
**Detection:** UI, audit log, or order payloads contain one symbol field where two should exist.

### Pitfall 2: Trusting Binance Spot Testnet as Durable Operational History

**What goes wrong:** Orders, balances, and connector history vanish or become inconsistent after a reset.
**Why it happens:** Official Binance docs say testnet is periodically reset, including pending and executed orders, roughly once per month and without prior notice.
**Consequences:** Lost audit history, impossible reconciliations, broken demos, and false assumptions about account continuity.
**Prevention:** Persist every important event locally in Postgres and treat Binance testnet as an external simulator, not as your ledger.
**Detection:** Connector state exists in the app but disappears from Binance queries after reset.

### Pitfall 3: Secret Leakage Through Next Client Boundaries

**What goes wrong:** Binance credentials or signing code become reachable from client bundles, public env vars, or unsafe logs.
**Why it happens:** Shared modules are imported into both server and client paths, or `NEXT_PUBLIC_` is used carelessly.
**Consequences:** Credential exposure, broken security posture, and impossible trust for REAL mode.
**Prevention:** Centralize vendor access in `server-only` modules and keep `process.env` usage inside the data-access layer.
**Detection:** Any client import path reaches a connector or env module; any `NEXT_PUBLIC_` variable contains operational data.

### Pitfall 4: Missing Reconciliation After Timeout or WebSocket Disconnect

**What goes wrong:** The UI shows one order state while Binance has another.
**Why it happens:** Binance REST can return timeout/unknown status, user streams require live subscriptions, and stream connections are only valid for 24 hours.
**Consequences:** Duplicate orders, phantom fills, stale balances, and bad risk decisions.
**Prevention:** Reconcile all mutations against user data events and follow unknown-status responses with explicit status queries.
**Detection:** Orders stay in `pending` too long, or local state diverges from `/api/v3/order` and account updates.

### Pitfall 5: Letting AI Orchestration Bypass Environment and Risk Gates

**What goes wrong:** The "committee" becomes a direct execution path instead of a recommendation path.
**Why it happens:** Teams collapse agent orchestration, risk evaluation, and order execution into one service for speed.
**Consequences:** DEMO/REAL confusion, audit holes, and unsafe REAL activation.
**Prevention:** Force `ai_committee -> trade_intent -> risk_engine -> execution_engine` as separate steps with logging at each boundary.
**Detection:** There is no durable record of intent approval before an order is placed.

## Moderate Pitfalls

### Pitfall 1: Running Long-Lived Vendor Streams Inside Hosted Route Handlers

**What goes wrong:** Streaming works locally, then breaks or becomes flaky when hosted.
**Prevention:** Use `instrumentation.ts` bootstrap only for local single-instance mode; move persistent streams into a separate worker when deployment starts to matter.

### Pitfall 2: Assuming `/sapi` Works on Spot Testnet

**What goes wrong:** Connector endpoints work in mainnet mental models and fail in demo.
**Prevention:** Build testnet integrations against `/api` endpoints only and keep a capability matrix per environment.

### Pitfall 3: Ignoring Exchange Filters and Rate Limits

**What goes wrong:** Orders fail on quantity, price, or order-type validation even though the UI allowed them.
**Prevention:** Query `exchangeInfo`, cache filters, and validate locally before sending any signed request.

### Pitfall 4: Using Redis/BullMQ Without a Canonical Audit Store

**What goes wrong:** Workers are resilient, but forensic history is not.
**Prevention:** Write audit/order/environment events to Postgres first or in the same transaction boundary as command acceptance.

## Minor Pitfalls

### Pitfall 1: Forgetting WebSocket Operational Rules

**What goes wrong:** Streams silently die because ping/pong, lowercase stream names, or 24h reconnect rules were ignored.
**Prevention:** Build explicit stream supervisor logic and reconnection metrics.

### Pitfall 2: Missing Explicit Environment Tags in Events

**What goes wrong:** DEMO and REAL records look identical in logs, charts, and audit exports.
**Prevention:** Include `environment` in every event envelope, audit row, and execution summary.

### Pitfall 3: Overpromising "Real-Time Gold" on a Free Data Tier

**What goes wrong:** The product message says real-time, but the provider plan only supports limited or trial streaming.
**Prevention:** Align product copy with actual feed plan and use polling fallback until paid streaming is approved.

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Phase 1 local fallback | Shipping server logic in client paths | Use `server-only` and keep env access in DAL modules |
| Phase 2 Binance demo | Hardcoding unsupported order types or symbols | Query `exchangeInfo` and test against testnet reality, not assumptions |
| Phase 3 gold chart | Showing XAU reference as if it were Binance execution | Separate `reference_symbol` from `execution_symbol` in schema and UI copy |
| Phase 4 agents | AI placing orders directly | Require durable approval records before execution |
| Later REAL activation | Reusing DEMO shortcuts in live mode | Add auth, approvals, dual confirmation, and stronger audit controls |

## Sources

- Next.js Backend for Frontend guide: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js Data Security: https://nextjs.org/docs/app/guides/data-security
- Next.js Environment Variables: https://nextjs.org/docs/15/app/guides/environment-variables
- Binance Spot Testnet FAQ: https://developers.binance.com/docs/binance-spot-api-docs/faqs/testnet
- Binance General API Information: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/general-api-information
- Binance Request Security: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/request-security
- Binance Account Endpoints: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/account-endpoints
- Binance WebSocket Streams: https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams
- Binance User Data Stream: https://developers.binance.com/docs/binance-spot-api-docs/user-data-stream
- Twelve Data commodities page with XAU/USD examples: https://twelvedata.com/commodities
- Twelve Data streaming support article: https://support.twelvedata.com/en/articles/5620516-how-to-stream-the-data
- Twelve Data plan details: https://support.twelvedata.com/en/articles/5335783-trial
- Redis Streams docs: https://redis.io/docs/latest/develop/data-types/streams/
- BullMQ docs: https://docs.bullmq.io/
- Binance developer community discussion on testnet behavior and low liquidity (LOW confidence, community source): https://dev.binance.vision/t/testnet-usage/4459
- Binance developer community discussion on symbol/order-type reality in testnet (LOW confidence, community source): https://dev.binance.vision/t/why-is-a-normal-stop-loss-not-available-on-the-spot-testnet/6818
