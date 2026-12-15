---
name: meterline-llm-cost-optimizer
description: Enforces architecture, cost-engine determinism, security guardrails, git hygiene, and exact deliverable rules for the Meterline LLM Cost Optimizer assignment.
---

# Meterline Builder Skill

## 1. Core Architectural Boundaries
- **Deterministic Math Only:** Never call an LLM to calculate token costs, choose models, or estimate savings. All pricing and recommendation logic must live in pure, unit-tested TypeScript functions (`src/lib/cost-engine.ts`).
- **Single LLM Touchpoint:** Use an LLM strictly for converting plain-English workload descriptions into structured JSON workload lines (`src/app/api/parse-workload/route.ts`).
- **Schema + Human-in-the-Loop:** Validate every LLM response with Zod (`src/lib/intake-schema.ts`). Always render extracted fields for user review with `"Inferred"` badges before running cost calculations. On timeout, invalid JSON, or API error, fall back gracefully to the manual form with a clear user-facing notice.
- **Zero Client Secrets:** All LLM, database, and email API calls must execute in server routes/actions. Never expose keys via `NEXT_PUBLIC_*`.

## 2. Cost Engine & Non-Double-Counting Rules
Apply optimization levers in a strict, sequential pipeline where each step operates on the output state of the previous step:
1. **Baseline Spend:** `monthly_requests * ((avg_input / 1e6) * input_price + (avg_output / 1e6) * output_price)`.
2. **Model Downgrade:** Select the lowest-cost model whose benchmark tier satisfies `(task_type, quality_requirement)`. Re-anchor base token rates to this recommended model.
3. **Prompt Caching:** Apply the *recommended* model's cache write/read rates only to `repeated_prefix_share` of input tokens. Never apply caching discounts from a discarded model.
4. **Batch Discount:** Apply the *recommended* model's batch discount only to `batch_share` of requests.
5. **Traffic Routing:** Split remaining real-time traffic (`1 - batch_share`) using the documented routing ratio (e.g., 70% routed to the smallest qualifying model for that task, 30% on the recommended model), documenting the assumption clearly.
6. **Meterline Committed Capacity:** Apply a flat `20%` discount on the optimized spend and display it separately as Meterline's committed-use tier.

## 3. Abuse Protection & $5/Day Hard Cap
- Enforce max input length (1,500 characters) on plain-English intake.
- Enforce per-IP rate limiting on both `/api/parse-workload` and `/api/reports`.
- Track cumulative daily LLM token spend server-side; reject LLM requests with HTTP `429` + automatic fallback to manual entry once daily spend reaches `$5.00 USD`.

## 4. UI, Privacy & Lighthouse Standards
- Persist multi-line workload inputs in `localStorage` across page reloads.
- Never require login or email before showing full cost optimization results.
- Strip `email` and `company_name` from public shareable report routes (`/r/[id]`) and dynamic Open Graph images.
- Maintain mobile Lighthouse scores on production: Performance >= 85, Accessibility >= 90, Best Practices >= 90.

## 5. Repository & Deliverable Compliance
- Keep exact root filenames: `README.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT ECONOMICS.md`, `CUSTOMER CONVERSATIONS.md`, `LANDING COPY.md`, `METRICS.md`.
- Maintain `.github/workflows/ci.yml` running lint, type-check, and tests on every push to `main`.
- Commit meaningful Conventional Commit messages across at least 5 distinct calendar days.
