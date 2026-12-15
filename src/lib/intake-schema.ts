import { z } from "zod";
import { MODEL_CATALOG, MODELS_BY_ID } from "@/data/models";
import type { WorkloadLineInput } from "@/types/workload";

export const MAX_INTAKE_CHARS = 1500;

export const TaskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
]);

export const QualityRequirementSchema = z.enum([
  "frontier",
  "good_enough",
  "cheapest",
]);

const CATALOG_MODEL_IDS = MODEL_CATALOG.map((m) => m.id) as [
  string,
  ...string[],
];

export const ModelIdSchema = z
  .string()
  .refine((val) => val in MODELS_BY_ID, {
    message: `Model must be one of: ${CATALOG_MODEL_IDS.join(", ")}`,
  });

export const ParsedWorkloadLineSchema = z.object({
  name: z.string().trim().min(1).max(80),
  currentModelId: ModelIdSchema,
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  monthlyRequests: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  repeatedPrefixShare: z.number().finite().min(0).max(1),
  batchTolerantShare: z.number().finite().min(0).max(1),
  routingEasyShare: z.number().finite().min(0).max(1),
  inferredFields: z.array(z.string()).default([]),
});

export const ParsedWorkloadResponseSchema = z.object({
  workloads: z.array(ParsedWorkloadLineSchema).min(1).max(10),
});

export const IntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe at least one workload (10+ characters).")
    .max(
      MAX_INTAKE_CHARS,
      `Description must be ${MAX_INTAKE_CHARS} characters or fewer.`
    ),
});

export type ParsedWorkloadResponse = z.infer<typeof ParsedWorkloadResponseSchema>;

export type IntakeParseOutcome =
  | {
      ok: true;
      workloads: WorkloadLineInput[];
    }
  | {
      ok: false;
      fallbackToManual: true;
      error: string;
    };

function stripMarkdownFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

export function parseIntakeResponseWithFallback(
  rawText: string
): IntakeParseOutcome {
  if (!rawText || !rawText.trim()) {
    return {
      ok: false,
      fallbackToManual: true,
      error: "Empty response from workload parser. Switched to manual entry.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripMarkdownFences(rawText));
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      error:
        "Parser returned invalid JSON. Switched to manual workload entry.",
    };
  }

  const validated = ParsedWorkloadResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      fallbackToManual: true,
      error:
        "Parsed workload fields failed schema validation. Switched to manual entry.",
    };
  }

  const workloads: WorkloadLineInput[] = validated.data.workloads.map(
    (item, index) => ({
      id: `line-${index + 1}`,
      name: item.name,
      currentModelId: item.currentModelId,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      monthlyRequests: Math.round(item.monthlyRequests),
      avgInputTokens: Math.round(item.avgInputTokens),
      avgOutputTokens: Math.round(item.avgOutputTokens),
      repeatedPrefixShare: item.repeatedPrefixShare,
      batchTolerantShare: item.batchTolerantShare,
      routingEasyShare: item.routingEasyShare,
      inferredFields: item.inferredFields,
    })
  );

  return { ok: true, workloads };
}
