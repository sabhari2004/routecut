# LLM Intake Prompts, Schema & Iterations

RouteCut enforces a strict **single LLM touchpoint** (`src/app/api/parse-workload/route.ts`): an LLM is used *only* to parse plain-English workload descriptions into structured JSON. All cost calculations and model recommendations run purely deterministically in `src/lib/cost-engine.ts`.

---

## 1. Production Prompts (`src/lib/intake-prompt.ts`)

### System Prompt (`WORKLOAD_PARSER_SYSTEM_PROMPT`)
- **Model:** `gpt-6-luna` (`$0.10` input / `$0.50` output per 1M tokens), configurable via `OPENAI_PARSE_MODEL`
- **Temperature:** `0`
- **Response Format:** `{ type: "json_object" }`
- **Max Output Tokens:** `900`
- **Timeout:** `12,000 ms`

Core instructions in `WORKLOAD_PARSER_SYSTEM_PROMPT`:
1. Return **only** valid JSON matching `{ "workloads": [...] }` — no markdown fences, no commentary, no cost math.
2. Map `currentModelId` strictly to one of the 22 catalog IDs in `src/data/models.ts`, using explicit legacy mapping rules (e.g., `"GPT-4o"` / `"GPT-5"` -> `"gpt-6.2-sol"`, `"Claude Sonnet"` -> `"claude-sonnet-5-5"`).
3. Apply conservative defaults when numbers are omitted (e.g., `qualityRequirement: "good_enough"`, `monthlyRequests: 100000`, `batchTolerantShare: 0`, `routingEasyShare: 0`) **and** record every guessed field name inside `inferredFields`.

### User Prompt Template (`buildWorkloadParserUserPrompt`)
```text
Extract up to 10 workload lines from this description:

<trimmed user description (max 1,500 chars)>
```

---

## 2. Shared Zod Validation Schema (`src/lib/intake-schema.ts`)

Every upstream response passes through `parseIntakeResponseWithFallback(rawText)`:
- `IntakeRequestSchema`: `description` trimmed, `10–1,500` characters.
- `ParsedWorkloadLineSchema`:
  - `name`: string (`1–80` chars)
  - `currentModelId`: verified against `MODELS_BY_ID`
  - `taskType`: `"chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multi_step"`
  - `qualityRequirement`: `"frontier" | "good_enough" | "cheapest"`
  - `monthlyRequests`: finite number in `[1, 1_000_000_000]`
  - `avgInputTokens`: finite number in `[1, 2_000_000]`
  - `avgOutputTokens`: finite number in `[1, 500_000]`
  - `repeatedPrefixShare`, `batchTolerantShare`, `routingEasyShare`: finite numbers in `[0, 1]`
  - `inferredFields`: `string[]` (default `[]`)
- `ParsedWorkloadResponseSchema`: `{ workloads: z.array(ParsedWorkloadLineSchema).min(1).max(10) }`

---

## 3. Rationale & Guardrails
1. **Why strict `currentModelId` validation?** Allowing free-text model names caused downstream lookup failures in `cost-engine.ts`. Requiring exact catalog IDs + legacy mapping rules keeps the calculator deterministic and forces invalid outputs into the manual fallback path.
2. **Why `inferredFields` + human review step?** Users frequently omit token counts or prefix-sharing percentages. Tagging guessed fields with `"Inferred"` badges in `WorkloadForm.tsx` prevents silent assumption errors before calculating savings.
3. **Why `$5.00/day` hard cap + `1,500`-char limit?** Even on `gpt-6-luna`, unbounded user prompts or abusive loops could drain API credits. Tracking spend server-side in `src/lib/rate-limit.ts` guarantees a hard ceiling with graceful HTTP `429` fallback to the manual form.

---

## 4. Failed Prompt Iterations & Fixes

### Iteration 1 — Unconstrained model names & free-form prose
- **What failed:** Prompting *"Extract the user's LLM models and volumes as JSON"* returned `"GPT-4o"` or `"Claude 3.5 Sonnet (Bedrock)"` and sometimes wrapped JSON in explanations like *"Here is your extracted JSON:"*.
- **Fix:** Added `response_format: { type: "json_object" }`, listed all 22 allowed `currentModelId` strings verbatim, added an explicit legacy-to-catalog mapping table, and added `stripMarkdownFences()` in `parseIntakeResponseWithFallback`.

### Iteration 2 — Optimistic defaults & missing `inferredFields`
- **What failed:** Without explicit fallback rules, the model guessed `batchTolerantShare: 0.5` and `routingEasyShare: 0.7` even for real-time workloads that never mentioned batching or routing, inflating projected savings, and left `inferredFields: []` empty.
- **Fix:** Locked conservative defaults (`batchTolerantShare: 0`, `routingEasyShare: 0` unless explicitly stated) and required every estimated field name to appear in `inferredFields`.

### Iteration 3 — Percentages as `0–100` instead of `0–1`
- **What failed:** Early outputs occasionally emitted `"repeatedPrefixShare": 60` instead of `0.6`, failing `z.number().min(0).max(1)`.
- **Fix:** Specified `<number between 0 and 1>` inline in the schema example and verified `[0, 1]` bounds in `intake-schema.test.ts`.
