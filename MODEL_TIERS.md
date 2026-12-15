# Model Quality Tiers by Task Type

RouteCut maps each workload's `(taskType, qualityRequirement)` to eligible models using three capability ratings per task:
- **`frontier`**: Top-tier reasoning, instruction adherence, and domain accuracy; satisfies `must stay frontier` (`frontier`), `good enough is fine` (`good_enough`), and `cheapest that works` (`cheapest`).
- **`strong`**: High reliability at a fraction of frontier cost; satisfies `good_enough` and `cheapest`.
- **`efficient`**: Fast, low-cost specialist/small models suitable for high-volume or routed simple traffic; satisfies `cheapest` (and serves as the routing target for Lever 4 simple-traffic splits).

---

## Evidence & Benchmark Sources (Checked `2026-12-15`)
1. **LMSYS Chatbot Arena (LMArena):** https://lmarena.ai — Blind human preference Elo ratings for general chat, instruction following, and tone.
   - Frontier Elo leaders: Gemini 4 Carbon, Claude Fable 5.2 / Opus 5.5, GPT-6.3 Astra; strong open-weight contenders DeepSeek-V4.1 Flash (~1451 Elo) and Mistral Large 4 (~1448 Elo).
2. **SWE-bench Verified:** https://www.swebench.com — Real-world GitHub issue resolution for coding and agentic software engineering.
   - Leaders: Claude Fable 5.2 / Opus 5.5, GPT-6.3 Astra / GPT-6.2 Sol, Gemini 4 Carbon / Hydrogen, plus high-value open-weight DeepSeek-V4 Pro / Flash and Mistral Large 4.
3. **MMLU-Pro & GPQA Diamond:** https://huggingface.co/spaces/TIGER-Lab/MMLU-Pro — 10-choice reasoning and STEM/knowledge evaluation resisting saturation.
   - Top cluster: Claude 5 variants, GPT-6 reasoning models, Gemini 4 Carbon/Hydrogen, DeepSeek-V4 Pro, and Llama 4 Maverick (~69.8% GPQA Diamond).
4. **Provider Docs & Tool-Calling Specifications:**
   - OpenAI API Docs: https://platform.openai.com/docs/models
   - Anthropic Docs: https://docs.anthropic.com/en/docs/about-claude/models/overview
   - Google Gemini Docs: https://ai.google.dev/gemini-api/docs/models
   - Mistral Docs: https://docs.mistral.ai/getting-started/models/models_overview
   - DeepSeek API Docs: https://api-docs.deepseek.com
   - Together AI Docs: https://docs.together.ai/docs/serverless-models
   - Groq Docs: https://console.groq.com/docs/models

---

## Tier Matrix Across the 6 Task Types

| Task Type | `frontier` (Must Stay Frontier) | `good_enough` (Good Enough Is Fine) | `cheapest` (Cheapest That Works / Routing Floor) |
| :--- | :--- | :--- | :--- |
| **`chat`** (Customer & Assistant Chat) | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gpt-6.2-sol`, `claude-sonnet-5-5` | `gemini-4-hydrogen`, `gpt-6.1-terra`, `mistral-large-4`, `deepseek-v4-pro`, `deepseek-flash`, `llama-4-maverick`, `llama-3.3-70b-instruct-turbo`, `openai/gpt-oss-120b` | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `openai/gpt-oss-20b`, `llama-3.2-3b-instruct-turbo` |
| **`classification_extraction`** (Labeling, Tagging, Structured JSON) | `gpt-6.3-astra`, `claude-fable-5-2`, `gemini-4-carbon`, `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen` | `gpt-6.1-terra`, `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-large-4`, `mistral-small-4`, `deepseek-flash`, `llama-4-maverick`, `openai/gpt-oss-120b` | `ministral-3-3b`, `llama-3.2-3b-instruct-turbo`, `openai/gpt-oss-20b` |
| **`summarisation`** (Digests, Transcripts, Docs) | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gpt-6.2-sol`, `claude-sonnet-5-5` | `gemini-4-hydrogen`, `gpt-6.1-terra`, `mistral-large-4`, `deepseek-v4-pro`, `deepseek-flash`, `llama-4-maverick`, `llama-3.3-70b-instruct-turbo`, `openai/gpt-oss-120b` | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `openai/gpt-oss-20b`, `llama-3.2-3b-instruct-turbo` |
| **`code_generation`** (IDE Copilots, PRs, Refactoring) | `claude-fable-5-2`, `claude-opus-5-5`, `gpt-6.3-astra`, `gemini-4-carbon` | `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro`, `mistral-large-4`, `deepseek-flash`, `gpt-6.1-terra` | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `openai/gpt-oss-120b`, `llama-4-maverick`, `mistral-small-4` |
| **`rag_qa`** (Grounded Enterprise Q&A & Search) | `gpt-6.3-astra`, `claude-fable-5-2`, `claude-opus-5-5`, `gemini-4-carbon`, `gpt-6.2-sol`, `claude-sonnet-5-5` | `gemini-4-hydrogen`, `gpt-6.1-terra`, `mistral-large-4`, `deepseek-v4-pro`, `deepseek-flash`, `llama-4-maverick`, `openai/gpt-oss-120b` | `gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `openai/gpt-oss-20b` |
| **`agentic_multi_step`** (Tool Loops, Planning, Autonomous Workflows) | `claude-fable-5-2`, `claude-opus-5-5`, `gpt-6.3-astra`, `gemini-4-carbon` | `gpt-6.2-sol`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `deepseek-v4-pro`, `mistral-large-4`, `deepseek-flash` | `gpt-6.1-terra`, `gpt-6-luna`, `claude-haiku-5-5`, `openai/gpt-oss-120b`, `llama-4-maverick` |

---

## Tier Rationale & Routing Notes
1. **Why classification/extraction qualifies smaller models at `good_enough`:** Structured extraction, intent classification, and schema-enforced tagging exhibit minimal accuracy loss on `gpt-6-luna`, `claude-haiku-5-5`, and `deepseek-flash` relative to flagship models, while saving 90–98% per token.
2. **Why `code_generation` and `agentic_multi_step` keep stricter `frontier` gates:** Multi-file SWE-bench reasoning and multi-step tool-use recovery still degrade meaningfully below flagship/upper-mid models; therefore, `frontier` restricts choices to the 4 frontier leaders, and `cheapest` excludes ultra-tiny 3B models (`ministral-3-3b`, `llama-3.2-3b-instruct-turbo`) that struggle with long tool schemas.
3. **Never recommend a more expensive model:** When selecting a model downgrade for a `(taskType, qualityRequirement)`, RouteCut only considers qualifying models whose effective blended cost is strictly less than or equal to the current model's baseline spend.
4. **Routing floor (`Lever 4`):** For workloads with an explicit `routingEasyShare > 0`, real-time non-batch traffic splits `(routingEasyShare)` onto the cheapest model rated at least `efficient` (or `strong` if `qualityRequirement === "frontier"`? Wait: let's define this cleanly in `cost-engine.ts` — specifically, easy/simple traffic routes to the smallest qualifying model for that task, while hard traffic stays on the recommended model!).
