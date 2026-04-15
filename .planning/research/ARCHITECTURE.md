# Architecture Patterns

**Domain:** premium AI trading platform for gold reference data plus Binance Spot Demo execution
**Researched:** 2026-04-13

## Recommended Architecture

Use a split architecture, not a monolith blob:

```text
Browser UI (Next app)
  -> Route Handlers / BFF (Node runtime, public HTTP surface)
    -> server-only domain modules
      -> environment_manager
      -> binance_connector
      -> risk_engine
      -> execution_engine
      -> audit_service
      -> market_supervisor facade
    -> Postgres (durable truth)
    -> Redis Streams / BullMQ (fan-out, retries, workers)

market_supervisor
  -> Binance market streams
  -> Binance user data stream
  -> XAU/USD reference provider
  -> writes normalized events to Postgres + Redis
```

The key design rule is simple: **the browser never talks to Binance or the gold provider directly**. The browser talks only to Gold Hand's own server endpoints.

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `apps/web` UI | Premium pt-BR interface, dashboards, charts, environment switch UX | Route Handlers only |
| Route Handlers | Public BFF endpoints, auth boundary, validation boundary, response shaping | UI, server-only domain modules |
| `environment_manager` | DEMO/REAL state, confirmation gating, kill switch, active account context | execution_engine, audit_service, UI |
| `binance_connector` | Signed REST calls, user data subscriptions, exchange metadata, heartbeat | Binance REST/WSS, execution_engine |
| `market_supervisor` | Owns live subscriptions, normalizes XAU and Binance events | Binance streams, XAU provider, Redis, Postgres |
| `risk_engine` | Validates intent before execution, rejects when kill switch or policy blocks | execution_engine, audit_service |
| `execution_engine` | Converts approved intent into exchange command or paper fill | binance_connector, environment_manager, audit_service |
| `audit_service` | Append-only operational trail | Postgres, optional Redis fan-out |
| `ai_committee` | Produces recommendations and trade intents only | market_supervisor, risk_engine, audit_service |

### Data Flow

1. Market supervisor ingests XAU/USD and Binance events.
2. Events are normalized into a common envelope with `environment`, `source`, `symbol`, `event_type`, and `occurred_at`.
3. Durable copies are written to Postgres. Redis/BullMQ can be used for fan-out and downstream processing, but not as the only truth.
4. UI reads current state from Gold Hand endpoints, not from raw vendors.
5. User action or AI committee output creates a `trade_intent`.
6. `risk_engine` evaluates the intent against current environment, kill switch, connector health, and policy.
7. Only an approved intent reaches `execution_engine`.
8. Execution result is reconciled against Binance user data events and written to audit.

## Patterns to Follow

### Pattern 1: Backend for Frontend

**What:** Use Next Route Handlers as the only public API surface for the web app.
**When:** Always, for this project.
**Why:** Official Next docs now explicitly document the BFF pattern. It matches the local fallback requirement and keeps the UI from knowing vendor credentials or exchange specifics.

### Pattern 2: Server-Only Secret Modules

**What:** Put all code that touches `process.env`, signing keys, risk policies, or exchange credentials in modules marked with `import 'server-only'`.
**When:** For Binance signing, environment manager, vendor adapters, and repositories.
**Why:** Next docs explicitly warn about environment poisoning and accidental client imports.

### Pattern 3: Reference Market vs Execution Venue Split

**What:** Keep XAU/USD market data as a reference feed and keep Binance Spot Demo execution as a separate bounded capability.
**When:** Immediately.
**Why:** Gold Hand's product promise is "gold-first", but Binance Spot Demo is not the same thing as a native XAU venue in the research set.

**Example:**
```typescript
type MarketReference = {
  source: 'twelve_data'
  symbol: 'XAU/USD'
  last: number
  asOf: string
}

type ExecutionIntent = {
  environment: 'demo' | 'real'
  venue: 'binance_spot'
  symbol: string
  side: 'buy' | 'sell'
  quantity: string
  referenceSymbol: 'XAU/USD'
}
```

### Pattern 4: Append-Only Operational Events

**What:** Every switch, order, balance change, connector heartbeat, and risk rejection becomes an immutable event first.
**When:** From Phase 1 onward.
**Why:** Binance testnet resets. Route handlers can fail. WebSockets disconnect every 24h. Audit has to survive all of that.

### Pattern 5: Queue the Long-Running Work

**What:** Use BullMQ/Redis workers for ingestion, retries, delayed tasks, and AI/risk workflows that should not live inside a request-response cycle.
**When:** As soon as live stream processing or agent workflows grow beyond trivial local development.
**Why:** Next docs explicitly caution that hosted Route Handlers may be short-lived and are a bad fit for persistent sockets.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Direct Browser Access to Vendors

**What:** Client components calling Binance or XAU providers directly.
**Why bad:** Leaks architecture, weakens security boundaries, complicates audit, and risks accidental credential exposure.
**Instead:** Always proxy through Gold Hand server endpoints.

### Anti-Pattern 2: Long-Lived Market Sockets Inside Route Handlers

**What:** Opening persistent vendor sockets from a request handler and hoping the deployment keeps them alive.
**Why bad:** Official Next docs warn that some hosts terminate long-running handlers and WebSockets may not work in that shape.
**Instead:** Use a startup bootstrap only for local single-instance mode; move to a worker process for anything hosted or scaled.

### Anti-Pattern 3: Redis as the Only Truth

**What:** Treating queue/stream state as the canonical order and audit ledger.
**Why bad:** Great for transport, weak for forensic review and operational history.
**Instead:** Persist canonical events and execution state to Postgres.

### Anti-Pattern 4: AI Direct-to-Execution

**What:** Letting `ai_committee` place orders without human-grade policy gates.
**Why bad:** Violates the repo's DEMO-first and protected-REAL requirements.
**Instead:** AI emits recommendations or intents; risk and environment layers decide if execution is allowed.

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|--------------|--------------|-------------|
| Market ingestion | Single local supervisor is enough | Separate market worker service | Dedicated ingestion tier per feed/vendor |
| Audit volume | Single Postgres instance is enough | Partition audit/events tables | Add archival pipeline and warehouse/export path |
| UI freshness | Poll curated endpoints | Add Redis-backed fan-out / SSE | Dedicated streaming gateway |
| Agent workflows | Inline or single queue worker | BullMQ workers by domain | Isolated model/risk services with quotas and backpressure |
| REAL protection | Manual confirmation in app | Add auth, roles, approvals | Add policy engine, dual control, and stronger compliance boundaries |

## Sources

- Next.js Route Handlers: https://nextjs.org/docs/15/app/api-reference/file-conventions/route
- Next.js Backend for Frontend guide: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js Instrumentation: https://nextjs.org/docs/app/guides/instrumentation
- Next.js Data Security: https://nextjs.org/docs/app/guides/data-security
- Binance Spot Testnet FAQ: https://developers.binance.com/docs/binance-spot-api-docs/faqs/testnet
- Binance Request Security: https://developers.binance.com/docs/binance-spot-api-docs/rest-api/request-security
- Binance WebSocket Streams: https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams
- Binance User Data Stream: https://developers.binance.com/docs/binance-spot-api-docs/user-data-stream
- Redis Streams docs: https://redis.io/docs/latest/develop/data-types/streams/
- BullMQ docs: https://docs.bullmq.io/
