# RouteCut — Architecture

## System Overview

RouteCut separates **deterministic pricing math** from **LLM-assisted input parsing**. Every cost figure, model recommendation, lever saving, and shareable report total is computed purely by unit-tested TypeScript functions (`src/lib/cost-engine.ts`). The only LLM call in the entire system converts plain-English workload descriptions into structured JSON for human review.

```mermaid
flowchart LR
  User["Browser (React 19 + localStorage)"] --> Intake["IntakeBox.tsx"]
  Intake --> ParseAPI["POST /api/parse-workload"]
  ParseAPI --> RL["rate-limit.ts (10/hr/IP + $5/day cap)"]
  RL --> OpenAI["OpenAI Chat Completions (gpt-6-luna)"]
  OpenAI --> Zod["intake-schema.ts (Zod validation)"]
  Zod --> Review["WorkloadForm.tsx ('Inferred' badges)"]
  Review --> Engine["cost-engine.ts (pure TS, client + server)"]
  Engine --> Dashboard["ResultsDashboard + LeverChart + ModelComparisonTable"]
  Dashboard --> Modal["LeadCaptureModal.tsx"]
  Modal --> ReportsAPI["POST /api/reports (10/hr/IP)"]
  ReportsAPI --> EngineServer["cost-engine.ts (server recompute)"]
  EngineServer --> DB["db.ts (Supabase PostgREST / memory fallback)"]
  EngineServer --> Email["email.ts (Resend REST API)"]
  DB --> PublicPage["/r/[id] (PII stripped, PPR)"]
  DB --> OG["/r/[id]/opengraph-image (1200x630 PNG)"]
```

## Core Data Flow
1. **Plain-English Intake (Optional):** `IntakeBox` posts up to `1,500` characters to `/api/parse-workload`. Server checks per-IP limit (`10/hr`) and UTC daily LLM spend (`$5.00/day` hard cap), calls `gpt-6-luna` at `temperature: 0`, records token spend, and validates output with Zod. Any error, timeout, cap hit, or missing key returns `fallbackToManual: true`.
2. **Human Review:** Extracted workloads populate `WorkloadForm` with `"Inferred"` tags on guessed fields and persist to `localStorage` (`useSyncExternalStore` to avoid React 19 hydration issues).
3. **Deterministic Calculation:** Clicking **Calculate savings** runs `calculatePortfolioOptimization(workloads)` through five sequential, non-double-counting stages: Baseline → Model Downgrade → Prompt Caching (target model's rates + `minTokens` guard) → Batch Pricing (`stacksWithCache` respected) → Traffic Routing (only on remaining `1 - batchShare` real-time traffic) → Meterline 20% Committed Capacity.
4. **Lead Capture & Shareable Report:** `POST /api/reports` validates email and workload bounds, **recomputes savings server-side** so figures cannot be spoofed, stores the record via Supabase PostgREST (`supabase/schema.sql`), sends a transactional link via Resend, and returns `/r/[id]`.
5. **Public Share & OG Card:** `/r/[id]` uses Next.js 16 Partial Prerendering (`<Suspense>`) and calls `getPublicReportById(id)`, which selects only non-PII columns (`id`, `created_at`, `workloads`, `result`). `/r/[id]/opengraph-image.tsx` renders a dynamic `1200×630` PNG card via `ImageResponse`.

## Stack Choice Rationale
- **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4:** Single deployable full-stack repo on Vercel with built-in server routes, metadata API, and `next/og` image generation.
- **Vitest (`^3.2.4`) + Zod:** Fast deterministic unit tests covering math invariants, schema rejection, rate limits, and PII stripping. (Pinned to `3.x` after `vitest@5`'s `rolldown` native binding failed on Windows.)
- **Direct REST (`fetch`) for OpenAI, Supabase & Resend:** Zero heavy SDK bloat, tiny serverless bundle, explicit `AbortSignal.timeout(...)` on every external call, and easy local/CI mocking.
- **Warm-stone ledger UI (`Geist` + `tabular-nums`):** Built using the Taste Skill design guidelines for clear financial scannability and mobile Lighthouse readiness.

## Scaling to 10,000 Audits / Day
At `10,000` audits/day (~`7` audits/min average, ~`70/min` peak):
1. **Cost engine:** Runs client-side on the browser (~`0.05 ms` per audit) — zero server compute cost at 10k/day.
2. **Rate limiter & daily `$5/day` cap:** In-memory `Map` works for single-instance/dev. At 10k/day on multi-region serverless, move `ipRateStore` and `dailySpendState` to **Upstash Redis** (atomic `INCR` + `INCRBYFLOAT` with TTL) so limits hold globally across all isolates.
3. **LLM intake budget:** `10,000` parses/day on `gpt-6-luna` (~`$0.00018/parse`) = **`$1.80/day`**, comfortably under the `$5.00/day` cap.
4. **Database & OG images:** Add an index on `reports(created_at desc)` in Supabase, enable CDN caching headers on immutable `/r/[id]/opengraph-image` responses (`Cache-Control: public, max-age=86400, immutable`), and keep Row Level Security enabled (`supabase/schema.sql`).
