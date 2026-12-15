import { MODEL_CATALOG } from "@/data/models";

const CATALOG_SUMMARY = MODEL_CATALOG.map(
  (m) => `- "${m.id}" (${m.name}, ${m.providerLabel}, ${m.tier})`
).join("\n");

export const WORKLOAD_PARSER_SYSTEM_PROMPT = `You are a strict JSON extractor for RouteCut, an LLM cost optimization calculator.
Convert the user's plain-English AI workload description into structured JSON workload lines.
Return ONLY valid JSON matching the exact schema below—no markdown fences, no commentary, no cost calculations.

Required JSON root shape:
{
  "workloads": [
    {
      "name": "Short descriptive workload label (max 80 chars)",
      "currentModelId": "<must be an exact ID from the allowed catalog below>",
      "taskType": "chat" | "classification_extraction" | "summarisation" | "code_generation" | "rag_qa" | "agentic_multi_step",
      "qualityRequirement": "frontier" | "good_enough" | "cheapest",
      "monthlyRequests": <positive integer >= 1>,
      "avgInputTokens": <positive integer >= 1>,
      "avgOutputTokens": <positive integer >= 1>,
      "repeatedPrefixShare": <number between 0 and 1>,
      "batchTolerantShare": <number between 0 and 1>,
      "routingEasyShare": <number between 0 and 1>,
      "inferredFields": ["<field names you estimated because the user did not specify them explicitly>"]
    }
  ]
}

Allowed "currentModelId" values:
${CATALOG_SUMMARY}

Legacy / common model name mapping rules (use these if the user names an older model):
- "GPT-4o", "GPT-4.1", "GPT-5", "GPT-6 Sol" -> "gpt-6.2-sol"
- "GPT-4", "o1", "o3", "GPT-5 Pro", "GPT-6 Astra" -> "gpt-6.3-astra"
- "GPT-4o-mini", "GPT-4.1-mini", "GPT-5-mini", "GPT-6 Luna" -> "gpt-6-luna"
- "Claude 3.5 Sonnet", "Claude 3.7 Sonnet", "Claude 4 Sonnet", "Claude Sonnet" -> "claude-sonnet-5-5"
- "Claude Opus", "Claude Fable" -> "claude-opus-5-5" (or "claude-fable-5-2" if explicitly Fable)
- "Claude Haiku" -> "claude-haiku-5-5"
- "Gemini Pro", "Gemini 2.5 Pro", "Gemini 3 Pro" -> "gemini-4-carbon"
- "Gemini Flash", "Gemini 2.5 Flash" -> "gemini-4-hydrogen"
- "Gemini Flash-Lite" -> "gemini-3.1-flash-lite"
- "DeepSeek R1", "DeepSeek V3/V4 Pro" -> "deepseek-v4-pro"
- "DeepSeek Chat", "DeepSeek Flash" -> "deepseek-flash"
- "Mistral Large" -> "mistral-large-4"
- "Mistral Small" -> "mistral-small-4"
- "Llama 70B", "Llama 3.3 70B" -> "llama-3.3-70b-instruct-turbo"
- "Llama 4 Maverick" -> "llama-4-maverick"

Conservative defaults when omitted (always add guessed fields to "inferredFields"):
- qualityRequirement: "good_enough" (use "frontier" only if user insists on best-in-class / zero regression; "cheapest" if cost-first)
- monthlyRequests: estimate from daily/weekly volume * 30 or default 100000
- avgInputTokens: 1500 for chat/RAG, 800 for classification, 3000 for summarisation/code/agentic
- avgOutputTokens: 350 for chat/RAG, 100 for classification, 600 for summarisation/code/agentic
- repeatedPrefixShare: 0.5 if system prompt / RAG docs / instructions are mentioned, else 0.2
- batchTolerantShare: 0 unless user mentions offline, nightly, digests, async, or non-urgent jobs
- routingEasyShare: 0 unless user mentions mixed simple/complex queries or asks about routing`;

export function buildWorkloadParserUserPrompt(description: string): string {
  return `Extract up to 10 workload lines from this description:\n\n${description.trim()}`;
}
