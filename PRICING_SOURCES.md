# Pricing Sources

All prices below are in **USD per 1,000,000 (1M) tokens** for standard short-context synchronous usage unless noted otherwise. Verified on **2026-12-15**.

---

## 1. OpenAI
- **Official Pricing URL:** https://openai.com/api/pricing
- **Date Checked:** `2026-12-15`
- **Caching Rules:** Automatic / TTL prompt caching on prefixes > 1,024 tokens. Cache write (30-min default TTL) is **1.25x** standard input; cache write (12-hr extended TTL) is **2.5x** standard input; cache read is **0.05x–0.10x** standard input depending on model.
- **Batch API Rules:** **50% discount** on standard input, output, and cached-input rates for asynchronous jobs completed within 24 hours.
- **Notes:** Long-context requests (> 272K input tokens) incur higher tier multipliers (~2x input/cache).

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write 30m ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `gpt-6.3-astra` | Flagship | 1,000,000 | $8.00 | $40.00 | $10.00 | $0.40 | 50% |
| `gpt-6.2-sol` | Mid-tier | 1,000,000 | $2.00 | $10.00 | $2.50 | $0.10 | 50% |
| `gpt-6.1-terra` | Mid-tier (Workhorse) | 1,000,000 | $1.00 | $5.00 | $1.25 | $0.05 | 50% |
| `gpt-6-luna` | Smallest | 1,000,000 | $0.10 | $0.50 | $0.125 | $0.01 | 50% |

---

## 2. Anthropic (Claude)
- **Official Pricing URL:** https://claude.com/pricing (also https://www.anthropic.com/pricing)
- **Date Checked:** `2026-12-15`
- **Caching Rules:** Explicit prompt caching via `cache_control`. Default 5-min TTL cache write is **1.25x** base input (1-hour TTL is **2.0x**). Cache read is **0.10x** base input (90% off), with frontier Fable offering **0.025x** read pricing ($0.20/1M on $8.00 base).
- **Batch API Rules:** Message Batches API applies a **50% discount** across input and output tokens; caching multipliers stack on top of batch pricing.
- **Notes:** Claude Haiku 5.5 shifts from $0.10/$0.50 to $0.50/$2.50 above 100K input tokens; catalog models standard ≤100K base rates.

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write 5m ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `claude-fable-5-2` | Flagship | 200,000 | $8.00 | $40.00 | $10.00 | $0.20 | 50% |
| `claude-opus-5-5` | Flagship (Reasoning) | 200,000 | $4.00 | $20.00 | $5.00 | $0.20 | 50% |
| `claude-sonnet-5-5` | Mid-tier | 200,000 | $2.00 | $10.00 | $2.50 | $0.10 | 50% |
| `claude-haiku-5-5` | Smallest | 200,000 | $0.10 | $0.50 | $0.125 | $0.01 | 50% |

---

## 3. Google (Gemini API)
- **Official Pricing URL:** https://ai.google.dev/gemini-api/docs/pricing
- **Date Checked:** `2026-12-15`
- **Caching Rules:** Supports implicit automatic prefix caching (no write surcharge, no hourly storage fee) and explicit context caching (storage fee applies per hour, e.g., $1.00–$4.50/1M tokens/hr). Gemini 4 models receive a **95% cache-read discount** (0.05x input); Gemini 3.x models receive a **90% cache-read discount** (0.10x input). RouteCut models implicit caching write cost at standard input rate (`1.0x`, no surcharge).
- **Batch API Rules:** Batch / Flex API provides a **50% discount** on standard input and output token rates for async jobs within 24 hours.
- **Notes:** Output token pricing includes internal thinking/reasoning tokens. Gemini 4 Carbon introductory pricing ($2/$10) expired 2026-11-30; standard $4/$20 rate is used.

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `gemini-4-carbon` | Flagship | 1,000,000 | $4.00 | $20.00 | $4.00 | $0.20 | 50% |
| `gemini-4-hydrogen` | Mid-tier | 1,000,000 | $1.50 | $7.50 | $1.50 | $0.075 | 50% |
| `gemini-3.1-flash-lite` | Smallest | 1,000,000 | $0.25 | $1.50 | $0.25 | $0.025 | 50% |

---

## 4. Mistral AI (La Plateforme)
- **Official Pricing URL:** https://mistral.ai/pricing
- **Date Checked:** `2026-12-15`
- **Caching Rules:** Automatic prefix caching (64-token blocks; `prompt_cache_key` recommended) provides a **90% discount** (0.10x input) on Mistral Large 4 and Codestral, with no extra cache write surcharge (`1.0x` standard input). Mistral Small 4 and Ministral 3 3B do not currently publish cache-read discounts.
- **Batch API Rules:** Asynchronous Batch API provides a **50% discount** for 24-hour completion windows.

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `mistral-large-4` | Flagship | 1,000,000 | $0.70 | $2.10 | $0.70 | $0.07 | 50% |
| `mistral-small-4` | Mid-tier | 256,000 | $0.15 | $0.60 | $0.15 | $0.15 | 50% (no cache) |
| `ministral-3-3b` | Smallest | 256,000 | $0.10 | $0.10 | $0.10 | $0.10 | 50% (no cache) |

---

## 5. DeepSeek
- **Official Pricing URL:** https://api-docs.deepseek.com/quick_start/pricing
- **Date Checked:** `2026-12-15`
- **Caching Rules:** Automatic context caching with no separate write surcharge (`1.0x` input on miss) and deep cache-hit discounts: `$0.044` / `$0.022` on `deepseek-v4-pro` (~96.7% off) and `$0.006` / `$0.003` on `deepseek-flash` (~98% off).
- **Batch API Rules:** DeepSeek does **not** offer a separate 24-hour async Batch API (`0%` batch discount). Instead, it uses time-of-day **Peak** (01:00–04:00 & 06:00–10:00 UTC Mon–Fri) vs. **Off-Peak** (50% lower) billing. Catalog models use conservative standard Peak rates (`deepseek-v4-pro`: `$1.32 / $3.96`, `deepseek-flash`: `$0.30 / $1.20`) so savings are never overstated; Off-Peak halves these rates (`$0.66 / $1.98` and `$0.15 / $0.60`).
- **Notes:** DeepSeek retired `deepseek-chat` and `deepseek-reasoner` in mid-2026, consolidating active API tiers into `deepseek-v4-pro` (flagship) and `deepseek-flash` (mid/efficient).

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `deepseek-v4-pro` | Flagship | 1,000,000 | $1.32 | $3.96 | $1.32 | $0.044 | 0% (Peak/Off-Peak only) |
| `deepseek-flash` | Mid-tier / Smallest | 1,000,000 | $0.30 | $1.20 | $0.30 | $0.006 | 0% (Peak/Off-Peak only) |

---

## 6. Hosted Open-Weight — Together AI (Meta Llama)
- **Official Pricing URL:** https://www.together.ai/pricing
- **Date Checked:** `2026-12-15`
- **Caching Rules:** No native serverless prefix-caching discount published for standard Llama endpoints (`cache.supported = false`).
- **Batch API Rules:** Together Batch API (24-hour async JSONL) provides **up to 50% off** standard serverless rates on supported Turbo models (e.g., `Llama-3.3-70B-Instruct-Turbo`).

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `llama-3.1-405b-instruct-turbo` | Flagship | 131,072 | $3.50 | $3.50 | $3.50 | $3.50 | 50% |
| `llama-3.3-70b-instruct-turbo` | Mid-tier | 131,072 | $0.88 | $0.88 | $0.88 | $0.88 | 50% |
| `llama-4-maverick` | Mid-tier (MoE) | 1,000,000 | $0.27 | $0.85 | $0.27 | $0.27 | 0% |
| `llama-3.2-3b-instruct-turbo` | Smallest | 131,072 | $0.06 | $0.06 | $0.06 | $0.06 | 0% |

---

## 7. Hosted Open-Weight — Groq (Open-Weight LPU Inference)
- **Official Pricing URL:** https://groq.com/pricing
- **Date Checked:** `2026-12-15`
- **Caching Rules:** Automatic prompt caching on GPT-OSS models gives a **50% discount** on cached input tokens (`0.5x` input; no write surcharge).
- **Batch API Rules:** Groq Batch API (24-hour window) gives a **50% discount**, but **cannot stack** with prompt caching.

| Model ID | Tier | Context | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `openai/gpt-oss-120b` | Mid-tier (Open-Weight) | 131,072 | $0.33 | $0.71 | $0.33 | $0.165 | 50% (non-stacking) |
| `openai/gpt-oss-20b` | Smallest (Open-Weight) | 131,072 | $0.17 | $0.36 | $0.17 | $0.085 | 50% (non-stacking) |
