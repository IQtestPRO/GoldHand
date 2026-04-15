# Technology Stack

**Project:** Gold Hand
**Researched:** 2026-04-13

## Recommended Stack

The recommendation is intentionally conservative: keep the current monorepo direction, remove local Python dependency from the critical path, and harden the Node/Next path first.

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Next.js App Router | 15.x (repo is on 15.2.0) | UI shell, local BFF, operational control plane | Official docs support Route Handlers, BFF pattern, server-only boundaries, and startup instrumentation; this directly solves the local fallback constraint |
| React | 19.x | UI runtime | Already aligned with repo and current Next generation |
| TypeScript | 5.7+ | Shared typing across UI, routes, and domain modules | Needed for environment envelopes, audit events, and connector contracts |
| Tailwind CSS | 3.4.x | Premium UI system | Already present; enough for the current product surface |
| Node.js | 22 LTS | Local runtime for protected server logic | Best fit for local Next fallback and Binance/Twelve Data integrations |

### Market and Execution Integrations

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Binance Spot Testnet REST API | current official testnet endpoints | Demo account reads, signed requests, order placement, exchange metadata | Officially supported for `/api` endpoints on testnet; good for protected demo flows |
| Binance Spot WebSocket Streams | current official streams | Market stream intake, exchange event intake | Official docs cover reconnect, ping/pong, stream limits, and testnet stream endpoints |
| Binance User Data Stream via WebSocket API | current official flow | Real-time account and order updates | Current docs prefer API-key subscription over older mental models built around listenKey-first flows |
| Twelve Data XAU/USD | current official API | Gold reference pricing and candles | Official docs expose `XAU/USD` commodity data directly; this fits the gold-first UX better than pretending Binance Spot is a gold venue |

### Durable State

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| PostgreSQL | 16+ | Source of truth for audit, environment events, connector state, orders, and balances | Best fit for append-only operational history, manual review, and later analytics. Confidence is MEDIUM because this is a design recommendation, not a repo dependency yet |
| Redis Streams | 7.x | Real-time event fan-out between workers | Official docs describe Streams as an append-only log with consumer groups, which is useful for market/event distribution |
| BullMQ | current stable | Retries, worker orchestration, delayed jobs, queue-backed agent tasks | Official docs position BullMQ as a robust Redis-backed job system with retries and parallel workers |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `server-only` | current stable | Prevent secret-bearing modules from leaking into client bundles | Always use for Binance signing, environment manager, and data-access modules |
| `bullmq` | current stable | Queue-backed orchestration | Use once market ingestion, audit fan-out, or AI/risk tasks stop fitting into synchronous request flow |
| Redis client of choice | current stable | Redis transport access | Use only behind infrastructure adapters, never directly from UI code |
| Postgres client / query layer of choice | current stable | Durable writes and reads | Keep behind repositories; explicit SQL shape matters more than ORM branding for this domain |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Local backend path | Next Route Handlers + Node runtime | FastAPI first | The machine currently lacks Python in PATH and the product is blocked on local functionality now |
| Gold market source | Dedicated XAU/USD provider | Reuse Binance Spot market data as if it were gold | This collapses the difference between reference market and execution venue |
| Operational truth | Postgres | Redis-only | Redis is strong for transport and fan-out, weak as the only canonical audit store for this product |
| Startup orchestration | `instrumentation.ts` for local single-instance bootstrap | Custom Next server | Next docs explicitly say a custom server is usually unnecessary and removes built-in optimizations |

## Installation Sketch

This is not a lockfile prescription. It is the minimum delta implied by the research direction.

```bash
# protect secret-bearing server modules
pnpm add server-only

# add durable state and async orchestration when those phases start
pnpm add bullmq
```

## Sources

- Next.js Route Handlers: https://nextjs.org/docs/15/app/api-reference/file-conventions/route
- Next.js Backend for Frontend guide: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js Instrumentation: https://nextjs.org/docs/app/guides/instrumentation
- Next.js Data Security: https://nextjs.org/docs/app/guides/data-security
- Next.js Environment Variables: https://nextjs.org/docs/15/app/guides/environment-variables
- Next.js Custom Server guide: https://nextjs.org/docs/pages/guides/custom-server
- Binance Spot Testnet FAQ: https://developers.binance.com/docs/binance-spot-api-docs/faqs/testnet
- Binance General API Information: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/general-api-information
- Binance Request Security: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/request-security
- Binance Account Endpoints: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/account-endpoints
- Binance WebSocket Streams: https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams
- Binance User Data Stream: https://developers.binance.com/docs/binance-spot-api-docs/user-data-stream
- Twelve Data commodities overview: https://twelvedata.com/commodities
- Twelve Data commodities page with XAU/USD examples: https://twelvedata.com/commodities
- Twelve Data streaming support article: https://support.twelvedata.com/en/articles/5620516-how-to-stream-the-data
- Twelve Data plan details: https://support.twelvedata.com/en/articles/5335783-trial
- Redis Streams docs: https://redis.io/docs/latest/develop/data-types/streams/
- BullMQ docs: https://docs.bullmq.io/
