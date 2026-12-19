# Tests Index

## Running Tests

Run the full automated test suite locally or in CI:

```bash
npm test
```

Run lint and type-check alongside tests (matching `.github/workflows/ci.yml`):

```bash
npm run lint && npm run type-check && npm test
```

---

## Test Suite Inventory (21 Unit Tests across 6 Files)

### 1. Deterministic Cost Engine — `src/lib/__tests__/cost-engine.test.ts` (7 tests)
1. **Baseline monthly spend math:** Verifies `monthlyRequests * ((avgInput / 1e6) * inputPrice + (avgOutput / 1e6) * outputPrice)` against published rates (`gpt-6.3-astra` at 1M requests).
2. **Quality-gated downgrade & upgrade prevention:** Verifies `frontier`, `good_enough`, and `cheapest` return only qualifying models for `code_generation`, and confirms an already-cheap model (`gpt-6-luna`) is never "downgraded" to a costlier frontier model.
3. **Non-double-counting proof (Downgrade + Prompt Caching):** Proves Lever 2 applies prompt caching strictly using the *recommended* model's cache write/read rates (never the discarded model's higher rates) and verifies exact lever additivity (`lever1 + lever2 + lever3 + lever4 === listMonthlySavings`).
4. **Prompt cache `minTokens` guard:** Verifies models with a minimum cached prefix threshold (`minTokens: 1024`) yield `$0` caching savings when `avgInputTokens * repeatedPrefixShare < 1024`.
5. **Batch + Traffic Routing on real-time residual (`1 - batchShare`):** Proves Lever 3 discounts only `batchTolerantShare`, and Lever 4 routes `routingEasyShare` strictly against the remaining `(1 - batchTolerantShare)` real-time traffic without double-discounting batch requests.
6. **Non-stacking batch behavior (Groq):** Verifies providers where batch does not stack with prompt caching (`stacksWithCache: false`) remain consistent and non-negative.
7. **Already-optimal edge cases & portfolio rollups:** Verifies `alreadyOptimal: true` and `$0` list savings when already on `llama-3.2-3b-instruct-turbo`, verifies Meterline's separate 20% committed-capacity calculation, zero-request handling, and multi-line portfolio annual savings (`12 * totalMonthlySavings`).

### 2. LLM Intake Schema & Fallback — `src/lib/__tests__/intake-schema.test.ts` (4 tests)
8. **Input character & length limits:** Verifies `IntakeRequestSchema` rejects descriptions under 10 chars or over `1,500` chars (`MAX_INTAKE_CHARS`).
9. **Valid & fenced JSON parsing:** Verifies `parseIntakeResponseWithFallback` strips markdown code fences, validates structured workload lines, assigns line IDs, and preserves `inferredFields`.
10. **Malformed JSON / empty response fallback:** Verifies empty strings or invalid JSON return `{ ok: false, fallbackToManual: true }` without throwing.
11. **Zod bounds & catalog ID rejection:** Verifies unknown model IDs, negative request counts, and out-of-range `[0, 1]` shares safely trigger `{ ok: false, fallbackToManual: true }`.

### 3. Catalog & Tier Integrity — `src/lib/__tests__/catalog.test.ts` (2 tests)
12. **Provider coverage & pricing invariants:** Confirms ≥ 6 providers in `MODEL_CATALOG`, positive token rates, valid `[0, 1]` batch discounts, and `https://` official pricing URLs.
13. **Task-tier completeness:** Confirms every model ID in `TASK_MODEL_RATINGS` exists in `MODELS_BY_ID` and every `(taskType, qualityRequirement)` combination has ≥ 1 qualifying model.

### 4. Scaffold Smoke Check — `src/lib/__tests__/smoke.test.ts` (1 test)
14. **Zod runtime smoke test:** Basic runtime verification of `zod` schema parsing under Vitest.

### 5. Rate Limiting, $5/Day Cap & Parse API — `src/lib/__tests__/rate-limit.test.ts` (4 tests)
15. **Per-IP rate limiter window:** Verifies 10 req/hr limit per IP, isolation across distinct IPs, and reset after window expiry.
16. **Daily $5.00 USD spend cap & UTC rollover:** Verifies cumulative spend tracking blocks at `$5.00` and resets at UTC midnight.
17. **HTTP 429 cap fallback in `/api/parse-workload`:** Verifies reaching the `$5.00` daily ceiling returns HTTP `429` with `fallbackToManual: true` and `code: "DAILY_CAP_REACHED"`.
18. **Mocked LLM intake happy path:** Verifies valid structured JSON extraction, token spend recording, and `inferredFields` propagation.

### 6. Reports API, PII Stripping & Email — `src/lib/__tests__/reports.test.ts` (3 tests)
19. **Email validation on `/api/reports`:** Verifies malformed email submissions fail with HTTP `400`.
20. **Report persistence, Resend trigger & PII stripping:** Verifies server-side deterministic calculation, Resend email invocation when configured, and strict omission of `email` and `companyName` from `getPublicReportById`.
21. **Per-IP rate limit on `/api/reports`:** Verifies 11th submission from the same IP within an hour returns HTTP `429`.
