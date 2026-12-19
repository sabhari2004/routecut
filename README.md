# RouteCut — Meterline LLM Cost Optimizer

RouteCut is Meterline's free, no-login LLM Cost Optimizer. Describe your AI workloads in plain English or enter them directly to get a deterministic, auditable breakdown of savings across model downgrades, prompt caching, batch pricing, traffic routing, and Meterline committed capacity.

## Live Demo

- **Production URL:** _To be added after Vercel deployment_
- **Repository:** https://github.com/sabhari2004/routecut

## Screenshots

_Add 3+ screenshots in `public/screenshots/` after deploying (intake, workload editor, results + lever chart, public `/r/[id]` report)._

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without API keys, the manual editor, deterministic cost engine, local in-memory shareable `/r/[id]` reports, and dynamic OG images all work out of the box; adding keys enables live AI parsing, Supabase persistence, and Resend email delivery.

### Environment Variables (`.env.local`)
- `OPENAI_API_KEY` — server-only key for `/api/parse-workload`
- `OPENAI_PARSE_MODEL` — defaults to `gpt-6-luna`
- `DAILY_LLM_SPEND_CAP_USD` — defaults to `5.00`
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — server-only persistence (apply [supabase/schema.sql](supabase/schema.sql))
- `RESEND_API_KEY` / `RESEND_FROM_EMAIL` — server-only transactional email
- `NEXT_PUBLIC_SITE_URL` — canonical URL for share links & OG metadata

### Verification Commands (mirrors `.github/workflows/ci.yml`)

```bash
npm run lint
npm run type-check
npm test
npm run build
```

## 5 Key Architectural Decisions

1. **Deterministic math only (`src/lib/cost-engine.ts`):** Zero LLM calls inside the calculator. Every lever runs sequentially (`downgrade → cache → batch → real-time routing → 20% committed tier`) so overlapping discounts are never double-counted.
2. **Single guarded LLM touchpoint (`/api/parse-workload`):** Plain-English extraction enforces a `1,500`-char cap, `10 req/hr/IP` rate limit, `$5.00/day` hard ceiling, `12s` timeout, strict Zod validation, and `"Inferred"` review badges before calculating.
3. **Server-side recomputation & PII stripping (`/api/reports` + `/r/[id]`):** Saved reports recompute costs on the server so clients cannot spoof totals. Public share pages and OG images explicitly omit `email`, `companyName`, `role`, `monthlySpendBand`, and `intent`.
4. **Zero-SDK external integrations:** Direct `fetch` calls to OpenAI, Supabase PostgREST, and Resend keep the bundle small, enforce explicit timeouts, and simplify Vitest mocking.
5. **Verified catalog separated from UI (`src/data/models.ts`, `src/data/tiers.ts`):** 22 models across 7 providers documented with official URLs and check dates in `PRICING_SOURCES.md` and `MODEL_TIERS.md`. Zero pricing constants are hardcoded in React components.

## Required Deliverables Index
`README.md` · `ARCHITECTURE.md` · `BUILD_LOG.md` · `RETRO.md` · `TESTS.md` · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `PROMPTS.md` · `GTM.md` · `UNIT ECONOMICS.md` · `CUSTOMER CONVERSATIONS.md` · `LANDING COPY.md` · `METRICS.md`
