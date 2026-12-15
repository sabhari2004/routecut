import { describe, expect, it } from "vitest";
import {
  IntakeRequestSchema,
  MAX_INTAKE_CHARS,
  parseIntakeResponseWithFallback,
} from "@/lib/intake-schema";

describe("LLM intake schema validation & fallback", () => {
  it("enforces character cap and minimum description length on intake requests", () => {
    expect(
      IntakeRequestSchema.safeParse({
        description: "We run GPT-6.3 Astra on 200k support chats per month.",
      }).success
    ).toBe(true);

    expect(
      IntakeRequestSchema.safeParse({ description: "too short" }).success
    ).toBe(false);

    expect(
      IntakeRequestSchema.safeParse({
        description: "a".repeat(MAX_INTAKE_CHARS + 1),
      }).success
    ).toBe(false);
  });

  it("parses valid structured JSON (including fenced JSON) and preserves inferredFields", () => {
    const raw = `\`\`\`json
    {
      "workloads": [
        {
          "name": "Support Chatbot",
          "currentModelId": "gpt-6.3-astra",
          "taskType": "chat",
          "qualityRequirement": "good_enough",
          "monthlyRequests": 250000,
          "avgInputTokens": 1800,
          "avgOutputTokens": 450,
          "repeatedPrefixShare": 0.6,
          "batchTolerantShare": 0.1,
          "routingEasyShare": 0.7,
          "inferredFields": ["avgInputTokens", "avgOutputTokens", "routingEasyShare"]
        }
      ]
    }
    \`\`\``;

    const outcome = parseIntakeResponseWithFallback(raw);
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.workloads).toHaveLength(1);
      expect(outcome.workloads[0].id).toBe("line-1");
      expect(outcome.workloads[0].currentModelId).toBe("gpt-6.3-astra");
      expect(outcome.workloads[0].inferredFields).toEqual([
        "avgInputTokens",
        "avgOutputTokens",
        "routingEasyShare",
      ]);
    }
  });

  it("falls back cleanly to manual mode on malformed JSON or empty output", () => {
    const emptyOutcome = parseIntakeResponseWithFallback("");
    expect(emptyOutcome.ok).toBe(false);
    if (!emptyOutcome.ok) {
      expect(emptyOutcome.fallbackToManual).toBe(true);
    }

    const malformedOutcome = parseIntakeResponseWithFallback("{not valid json");
    expect(malformedOutcome.ok).toBe(false);
    if (!malformedOutcome.ok) {
      expect(malformedOutcome.fallbackToManual).toBe(true);
    }
  });

  it("falls back cleanly when parsed JSON fails Zod bounds or model catalog checks", () => {
    const invalidModel = JSON.stringify({
      workloads: [
        {
          name: "Bad Model",
          currentModelId: "non-existent-model-999",
          taskType: "chat",
          qualityRequirement: "good_enough",
          monthlyRequests: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 200,
          repeatedPrefixShare: 0.5,
          batchTolerantShare: 0,
          routingEasyShare: 0,
        },
      ],
    });

    const outcome1 = parseIntakeResponseWithFallback(invalidModel);
    expect(outcome1.ok).toBe(false);
    if (!outcome1.ok) {
      expect(outcome1.fallbackToManual).toBe(true);
    }

    const outOfRangeShare = JSON.stringify({
      workloads: [
        {
          name: "Bad Share",
          currentModelId: "gpt-6.3-astra",
          taskType: "chat",
          qualityRequirement: "good_enough",
          monthlyRequests: -50,
          avgInputTokens: 500,
          avgOutputTokens: 200,
          repeatedPrefixShare: 1.5,
          batchTolerantShare: 0,
          routingEasyShare: 0,
        },
      ],
    });

    const outcome2 = parseIntakeResponseWithFallback(outOfRangeShare);
    expect(outcome2.ok).toBe(false);
    if (!outcome2.ok) {
      expect(outcome2.fallbackToManual).toBe(true);
    }
  });
});
