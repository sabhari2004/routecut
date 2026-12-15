# Meterline — LLM Cost Optimizer: Step-by-Step Plan, Structure & `SKILL.md`

**Deadline:** December 21, 2026, 11:59 PM IST  
**Recommended Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (or Firebase) + Resend + Vercel  
**Non-Negotiable Rule:** Automated checks reject missing files, wrong filenames, or commits on fewer than 5 distinct calendar days.

---

## Part 1: Exact Folder & File Structure

Keep all 13 required Markdown deliverables at the **repository root** with exact names, and organize application code cleanly under `src/`.

```text
meterline-cost-optimizer/
├── .agent/
│   └── skills/
│       └── meterline-builder/
│           └── SKILL.md                  # AI coding agent guardrails & rules
├── .github/
│   └── workflows/
│       └── ci.yml                        # GitHub Actions: lint + type-check + tests on push
├── public/
│   └── screenshots/                      # 3+ product screenshots for README.md
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── parse-workload/
│   │   │   │   └── route.ts              # Server-only LLM plain-English parser + $5/day cap
│   │   │   └── reports/
│   │   │       └── route.ts              # Lead capture + DB save + Resend email trigger
│   │   ├── r/
│   │   │   └── [id]/
│   │   │       ├── page.tsx              # Public shareable report (PII stripped)
│   │   │       └── opengraph-image.tsx   # Dynamic OG & Twitter card savings image
│   │   ├── globals.css
│   │   ├── layout.tsx                    # Root layout, metadata, accessibility landmarks
│   │   └── page.tsx                      # Main landing + intake + workload builder + results
│   ├── components/
│   │   ├── IntakeBox.tsx                 # Plain-English text box + fallback notice
│   │   ├── WorkloadForm.tsx              # Multi-line editor + "Inferred" badges + localStorage sync
│   │   ├── ResultsDashboard.tsx          # Headline savings, per-line cards, conditional CTAs
│   │   ├── LeverChart.tsx                # Visual breakdown of downgrade/cache/batch/routing/20%
│   │   ├── ModelComparisonTable.tsx      # Top 3 model options per workload line
│   │   └── LeadCaptureModal.tsx          # Post-result email + company/role/spend capture
│   ├── data/
│   │   ├── models.ts                     # Verified prices & cache rates across 6+ providers
│   │   └── tiers.ts                      # Task-to-quality-tier mappings from MODEL_TIERS.md
│   ├── lib/
│   │   ├── __tests__/
│   │   │   ├── cost-engine.test.ts       # 6+ unit tests (math, levers, no double-counting)
│   │   │   └── intake-schema.test.ts     # 3+ unit tests (Zod validation & fallback behavior)
│   │   ├── cost-engine.ts                # Pure deterministic cost & lever calculator
│   │   ├── intake-schema.ts              # Shared Zod schema for LLM structured output
│   │   ├── rate-limit.ts                 # Per-IP limiter + daily $5.00 LLM spend tracker
│   │   ├── db.ts                         # Supabase / Postgres client (server-only)
│   │   └── email.ts                      # Resend transactional email helper (server-only)
│   └── types/
│       └── workload.ts                   # Core TypeScript interfaces
├── .env.example                          # Documented required env vars (no real secrets)
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
├── vitest.config.ts
│
├── README.md                             # Summary, screenshots, demo link, quick start, 5 decisions
├── ARCHITECTURE.md                       # System diagram, data flow, stack choice, 10k/day scale
├── BUILD_LOG.md                          # Daily log (Day 1 to Day 6, exact required format)
├── RETRO.md                              # 5 reflection questions (150-400 words each)
├── TESTS.md                              # Index of 8+ tests, what they test, how to run them
├── PRICING_SOURCES.md                    # Every price + official URL + date checked
├── MODEL_TIERS.md                        # Quality tiers per task type + benchmark/doc sources
├── PROMPTS.md                            # Full LLM prompts, schema, rationale, failed attempts
├── GTM.md                                # Go-to-market plan (300-700 words)
├── UNIT ECONOMICS.md                     # LTV, CAC, conversion funnel, $1M ARR math (300-700 words)
├── CUSTOMER CONVERSATIONS.md             # 3 real interviews (150-300 words each)
├── LANDING COPY.md                       # Headline (<=10w), subhead (<=25w), CTA, proof, 5 FAQs
└── METRICS.md                            # North Star, 3 input metrics, instrumentation, pivot trigger
```

---

## Part 2: One-by-One Execution Plan

### Step 1 — Repo Setup, Name & GitHub CI (Day 1: Dec 15)
1. **Pick a clean product name** for Meterline's free tool (e.g., *TokenTrim*, *MeterCheck*, or *PromptLedger*).
2. **Initialize a public GitHub repository** with Next.js + TypeScript + Tailwind CSS + Vitest + Zod using the folder tree above.
3. **Create `.github/workflows/ci.yml`** immediately so every push to `main` runs `lint`, `type-check`, and `test`.
4. **Create all 13 required root Markdown files** with initial headers so filenames are locked in early.
5. **Commit on Day 1** using Conventional Commits (e.g., `chore: scaffold nextjs app, ci workflow, and required docs`).

### Step 2 — Verified Pricing & Model Tiers Data (Day 1–2: Dec 15–16)
1. **Collect official pricing** (input, output, prompt cache write/read, and batch discount rules) for **at least 6 providers**, each with **flagship, mid-tier, and smallest** models:
   * OpenAI
   * Anthropic
   * Google (Gemini)
   * Mistral
   * DeepSeek
   * Hosted open-weight provider (e.g., Llama models on Groq or Together)
2. **Record every price in `PRICING_SOURCES.md`** with exact official URLs and the date checked (`YYYY-MM-DD`).
3. **Define task-based quality tiers in `MODEL_TIERS.md`** across all 6 task types (`chat`, `classification/extraction`, `summarisation`, `code generation`, `RAG/Q&A`, `agentic/multi-step`), citing public leaderboards, benchmarks, or provider docs.
4. **Encode the verified catalog in `src/data/models.ts` and `src/data/tiers.ts`** so zero numbers are hardcoded inside UI components.

### Step 3 — Deterministic Cost Engine + Unit Tests (Day 2: Dec 16)
1. **Build `src/lib/cost-engine.ts` using pure deterministic math** (no LLM calls inside the calculator).
2. **Enforce strict lever ordering to prevent double-counting:**
   * **Baseline:** Current monthly spend from published input/output token rates.
   * **Lever 1 — Model Downgrade:** Cheapest model meeting the user's quality requirement (`must stay frontier`, `good enough is fine`, `cheapest that works`) for that task type.
   * **Lever 2 — Prompt Caching:** Apply *target* model's cache read/write rates to the repeated prefix share (never apply old model cache rates to a replaced model).
   * **Lever 3 — Batch Pricing:** Apply batch discount on the share of requests tolerant of ≤24h delay (using the target model's batch rules).
   * **Lever 4 — Routing:** Calculate savings if an explicitly stated split (e.g., 70% easy traffic routed to the smallest qualifying model, 30% kept on target model) is applied, explaining why.
   * **Lever 5 — Meterline Committed Capacity:** Apply a flat **20% discount** on the optimized list spend and label it explicitly as Meterline's committed-use tier.
3. **Write at least 8 automated tests** in `src/lib/__tests__/`:
   * 5+ cost-engine tests (baseline math, downgrade selection, caching + downgrade non-double-counting proof, batch + routing math, and edge cases like already-optimal workloads).
   * 2+ LLM intake schema validation & fallback tests.
4. **Document every test in `TESTS.md`** and verify green CI on GitHub.

### Step 4 — Plain-English LLM Intake with Guardrails (Day 2–3: Dec 16–17)
1. **Create `src/app/api/parse-workload/route.ts`**—never expose API keys to the client.
2. **Enforce strict safety & budget controls in `src/lib/rate-limit.ts`:**
   * Max input character cap (e.g., 1,500 chars).
   * Per-IP rate limiting (e.g., 10 requests/hour).
   * Hard **\$5/day spend ceiling** tracked server-side; once hit, return a clean fallback status so the manual form stays usable.
3. **Validate LLM JSON output with Zod (`src/lib/intake-schema.ts`)** before returning it to the UI.
4. **UI Review Step:** Show extracted workload lines in `WorkloadForm.tsx` *before* calculating costs, visually tagging inferred fields (`"Inferred"` badges) and falling back cleanly to the manual form on error/timeout.
5. **Save full prompts, schema, and failed prompt iterations in `PROMPTS.md`.**

### Step 5 — Multi-Line Form, Results Page, Leads & Shareable OG Links (Day 3–4: Dec 17–18)
1. **Workload Form (`WorkloadForm.tsx`):**
   * Support multiple workload lines (add/remove/edit).
   * Persist form state in `localStorage` across page reloads.
2. **Results View (`ResultsDashboard.tsx` — no login required):**
   * Headline cards: Current Monthly Spend, Optimised Monthly Spend, Total Annual Savings.
   * Per-line breakdown: Current model/cost → Recommended change → Monthly savings + one-sentence reason.
   * Top-3 model comparison table (`ModelComparisonTable.tsx`) per line (price, quality tier, trade-off).
   * Visual chart (`LeverChart.tsx`) breaking down contribution by lever.
   * Conditional CTA:
     * **Savings > \$1,000/mo:** Prominent Meterline committed-capacity call booking CTA.
     * **Savings < \$50/mo or already optimal:** Honest message saying not to switch yet + "Notify me when prices drop for my stack" signup.
3. **Lead Capture & Backend (`src/app/api/reports/route.ts`):**
   * Save email + optional company name, role, and monthly spend band via `src/lib/db.ts`.
   * Send transactional email via `src/lib/email.ts` (Resend) with the report link.
   * Rate-limit submissions per IP.
4. **Public Shareable URL (`src/app/r/[id]/page.tsx` & `opengraph-image.tsx`):**
   * Strip email and company name from public view; show models, volumes, and savings.
   * Generate dynamic Open Graph & Twitter card image displaying the headline savings figure.

### Step 6 — 3 Real Customer Conversations & Entrepreneurial Docs (Day 4–5: Dec 18–19)
1. **Conduct 3 real 10–15 minute interviews** with developers, founders, or engineering leads who actively pay for LLM APIs.
2. **Log real insights in `CUSTOMER CONVERSATIONS.md`** (150–300 words each: initials/name, role, company stage, monthly spend, 3+ direct quotes, biggest surprise, and one concrete change you made in your app because of them).
3. **Write the remaining business docs** within strict word limits:
   * `GTM.md` (300–700 words)
   * `UNIT ECONOMICS.md` (300–700 words)
   * `METRICS.md` (200–500 words)
   * `LANDING COPY.md` (headline ≤10 words, subheadline ≤25 words, CTA, labeled mocked social proof, 5 FAQs)

### Step 7 — Lighthouse Audit, Final Docs & Submission (Day 5–6: Dec 19–21)
1. **Deploy live to Vercel** and test every user flow on a real mobile viewport.
2. **Run mobile Lighthouse** on the deployed URL and fix issues until:
   * Performance ≥ 85
   * Accessibility ≥ 90
   * Best Practices ≥ 90
3. **Verify git history rule:** Confirm commits exist on **at least 5 distinct calendar days** using:
   ```bash
   git log --pretty=format:"%ad" --date=short | sort -u | wc -l
   ```
4. **Record demo video**, capture **3+ screenshots** into `public/screenshots/`, finish `README.md`, `ARCHITECTURE.md`, `RETRO.md` (150–400 words per question), and all 6 entries in `BUILD_LOG.md`.
5. **Submit the Google Form before December 21, 2026, 11:59 PM IST.**

---

## Part 3: `SKILL.md` (Save at `.agent/skills/meterline-builder/SKILL.md`)

```markdown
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
```