# Build Log

## Day 1 — 2026-12-15
- Selected product name **RouteCut** for Meterline's free LLM Cost Optimizer.
- Scaffolded Next.js (App Router) + TypeScript + Tailwind CSS + Vitest + Zod repository structure.
- Added `.agent/skills/meterline-builder/SKILL.md`, `.github/workflows/ci.yml`, `.env.example`, and all 13 required root Markdown deliverables.
- Collected and verified live official pricing across 7 providers (OpenAI, Anthropic, Google, Mistral AI, DeepSeek, Together AI, Groq) in `PRICING_SOURCES.md` and task-based quality tiers in `MODEL_TIERS.md`.
- Implemented core workload types (`src/types/workload.ts`), catalog data (`src/data/models.ts`), task tier mappings (`src/data/tiers.ts`), and catalog integrity tests (`src/lib/__tests__/catalog.test.ts`).
- Built pure deterministic 5-lever cost engine (`src/lib/cost-engine.ts`) with strict sequential ordering (downgrade -> caching -> batch -> real-time routing -> Meterline 20% committed tier) and Zod intake schema (`src/lib/intake-schema.ts`).
- Added 11 new unit tests across `src/lib/__tests__/cost-engine.test.ts` and `src/lib/__tests__/intake-schema.test.ts` (14 total tests) and documented the full suite in `TESTS.md`.
- Implemented plain-English LLM intake guardrails: `src/lib/rate-limit.ts` (10 req/hr per-IP limiter + `$5.00/day` hard cap), `src/lib/intake-prompt.ts`, and `src/app/api/parse-workload/route.ts`.
- Built `src/components/IntakeBox.tsx` and `src/components/WorkloadForm.tsx` (with `"Inferred"` badges, `localStorage` persistence, and explicit pre-calculation review step), documented prompts/iterations in `PROMPTS.md`, and added 4 rate-limit/API tests (18 total tests).

## Day 2 — 2026-12-16
- _Pending_

## Day 3 — 2026-12-17
- _Pending_

## Day 4 — 2026-12-18
- _Pending_

## Day 5 — 2026-12-19
- _Pending_

## Day 6 — 2026-12-20 / 2026-12-21
- _Pending_
