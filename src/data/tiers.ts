import type {
  CapabilityRating,
  ModelPricing,
  QualityRequirement,
  TaskType,
} from "@/types/workload";
import { MODEL_CATALOG } from "@/data/models";

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  classification_extraction: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic / Multi-step",
};

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const QUALITY_REQUIREMENT_DESCRIPTIONS: Record<
  QualityRequirement,
  string
> = {
  frontier: "Restricted to top-ranked frontier models for this task.",
  good_enough: "Allows proven high-accuracy mid-tier and open-weight models.",
  cheapest: "Unlocks fastest, lowest-cost qualifying specialist models.",
};

const RATING_ALLOWLIST: Record<QualityRequirement, CapabilityRating[]> = {
  frontier: ["frontier"],
  good_enough: ["frontier", "strong"],
  cheapest: ["frontier", "strong", "efficient"],
};

/**
 * Capability ratings per task type derived from MODEL_TIERS.md
 * (LMSYS Chatbot Arena, SWE-bench Verified, MMLU-Pro, GPQA Diamond, provider docs).
 */
export const TASK_MODEL_RATINGS: Record<
  TaskType,
  Record<string, CapabilityRating>
> = {
  chat: {
    "gpt-6.3-astra": "frontier",
    "claude-fable-5-2": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "frontier",
    "claude-sonnet-5-5": "frontier",
    "gemini-4-hydrogen": "strong",
    "gpt-6.1-terra": "strong",
    "mistral-large-4": "strong",
    "deepseek-v4-pro": "strong",
    "deepseek-flash": "strong",
    "llama-3.1-405b-instruct-turbo": "strong",
    "llama-4-maverick": "strong",
    "llama-3.3-70b-instruct-turbo": "strong",
    "openai/gpt-oss-120b": "strong",
    "gpt-6-luna": "efficient",
    "claude-haiku-5-5": "efficient",
    "gemini-3.1-flash-lite": "efficient",
    "mistral-small-4": "efficient",
    "ministral-3-3b": "efficient",
    "openai/gpt-oss-20b": "efficient",
    "llama-3.2-3b-instruct-turbo": "efficient",
  },
  classification_extraction: {
    "gpt-6.3-astra": "frontier",
    "claude-fable-5-2": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "frontier",
    "claude-sonnet-5-5": "frontier",
    "gemini-4-hydrogen": "frontier",
    "gpt-6.1-terra": "strong",
    "gpt-6-luna": "strong",
    "claude-haiku-5-5": "strong",
    "gemini-3.1-flash-lite": "strong",
    "mistral-large-4": "strong",
    "mistral-small-4": "strong",
    "deepseek-v4-pro": "strong",
    "deepseek-flash": "strong",
    "llama-4-maverick": "strong",
    "llama-3.3-70b-instruct-turbo": "strong",
    "openai/gpt-oss-120b": "strong",
    "ministral-3-3b": "efficient",
    "llama-3.2-3b-instruct-turbo": "efficient",
    "openai/gpt-oss-20b": "efficient",
  },
  summarisation: {
    "gpt-6.3-astra": "frontier",
    "claude-fable-5-2": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "frontier",
    "claude-sonnet-5-5": "frontier",
    "gemini-4-hydrogen": "strong",
    "gpt-6.1-terra": "strong",
    "mistral-large-4": "strong",
    "deepseek-v4-pro": "strong",
    "deepseek-flash": "strong",
    "llama-3.1-405b-instruct-turbo": "strong",
    "llama-4-maverick": "strong",
    "llama-3.3-70b-instruct-turbo": "strong",
    "openai/gpt-oss-120b": "strong",
    "gpt-6-luna": "efficient",
    "claude-haiku-5-5": "efficient",
    "gemini-3.1-flash-lite": "efficient",
    "mistral-small-4": "efficient",
    "ministral-3-3b": "efficient",
    "openai/gpt-oss-20b": "efficient",
    "llama-3.2-3b-instruct-turbo": "efficient",
  },
  code_generation: {
    "claude-fable-5-2": "frontier",
    "claude-opus-5-5": "frontier",
    "gpt-6.3-astra": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "strong",
    "claude-sonnet-5-5": "strong",
    "gemini-4-hydrogen": "strong",
    "deepseek-v4-pro": "strong",
    "mistral-large-4": "strong",
    "deepseek-flash": "strong",
    "gpt-6.1-terra": "strong",
    "llama-3.1-405b-instruct-turbo": "strong",
    "gpt-6-luna": "efficient",
    "claude-haiku-5-5": "efficient",
    "gemini-3.1-flash-lite": "efficient",
    "openai/gpt-oss-120b": "efficient",
    "llama-4-maverick": "efficient",
    "mistral-small-4": "efficient",
  },
  rag_qa: {
    "gpt-6.3-astra": "frontier",
    "claude-fable-5-2": "frontier",
    "claude-opus-5-5": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "frontier",
    "claude-sonnet-5-5": "frontier",
    "gemini-4-hydrogen": "strong",
    "gpt-6.1-terra": "strong",
    "mistral-large-4": "strong",
    "deepseek-v4-pro": "strong",
    "deepseek-flash": "strong",
    "llama-3.1-405b-instruct-turbo": "strong",
    "llama-4-maverick": "strong",
    "llama-3.3-70b-instruct-turbo": "strong",
    "openai/gpt-oss-120b": "strong",
    "gpt-6-luna": "efficient",
    "claude-haiku-5-5": "efficient",
    "gemini-3.1-flash-lite": "efficient",
    "mistral-small-4": "efficient",
    "openai/gpt-oss-20b": "efficient",
  },
  agentic_multi_step: {
    "claude-fable-5-2": "frontier",
    "claude-opus-5-5": "frontier",
    "gpt-6.3-astra": "frontier",
    "gemini-4-carbon": "frontier",
    "gpt-6.2-sol": "strong",
    "claude-sonnet-5-5": "strong",
    "gemini-4-hydrogen": "strong",
    "deepseek-v4-pro": "strong",
    "mistral-large-4": "strong",
    "deepseek-flash": "strong",
    "llama-3.1-405b-instruct-turbo": "strong",
    "gpt-6.1-terra": "efficient",
    "gpt-6-luna": "efficient",
    "claude-haiku-5-5": "efficient",
    "openai/gpt-oss-120b": "efficient",
    "llama-4-maverick": "efficient",
  },
};

export function getCapabilityRating(
  taskType: TaskType,
  modelId: string
): CapabilityRating | undefined {
  return TASK_MODEL_RATINGS[taskType][modelId];
}

export function getQualifyingModels(
  taskType: TaskType,
  qualityRequirement: QualityRequirement
): ModelPricing[] {
  const allowedRatings = RATING_ALLOWLIST[qualityRequirement];
  const ratings = TASK_MODEL_RATINGS[taskType];

  return MODEL_CATALOG.filter((model) => {
    const rating = ratings[model.id];
    return rating !== undefined && allowedRatings.includes(rating);
  });
}

/**
 * Returns all models rated at least "efficient" for a task (used for routing floor options).
 */
export function getAllTaskCapableModels(taskType: TaskType): ModelPricing[] {
  const ratings = TASK_MODEL_RATINGS[taskType];
  return MODEL_CATALOG.filter((model) => ratings[model.id] !== undefined);
}
