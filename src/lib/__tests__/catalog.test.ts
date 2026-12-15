import { describe, expect, it } from "vitest";
import { MODEL_CATALOG, MODELS_BY_ID } from "@/data/models";
import {
  getQualifyingModels,
  TASK_MODEL_RATINGS,
  TASK_TYPE_LABELS,
  QUALITY_REQUIREMENT_LABELS,
} from "@/data/tiers";
import type { QualityRequirement, TaskType } from "@/types/workload";

describe("verified pricing catalog & task tiers", () => {
  it("covers at least 6 providers with non-negative pricing and valid URLs", () => {
    const providers = new Set(MODEL_CATALOG.map((m) => m.provider));
    expect(providers.size).toBeGreaterThanOrEqual(6);

    for (const model of MODEL_CATALOG) {
      expect(model.inputPricePer1M).toBeGreaterThan(0);
      expect(model.outputPricePer1M).toBeGreaterThan(0);
      expect(model.cache.writePer1M).toBeGreaterThanOrEqual(0);
      expect(model.cache.readPer1M).toBeGreaterThanOrEqual(0);
      expect(model.batch.discountRate).toBeGreaterThanOrEqual(0);
      expect(model.batch.discountRate).toBeLessThanOrEqual(1);
      expect(model.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it("maps only known catalog models in TASK_MODEL_RATINGS and covers all task/quality pairs", () => {
    const taskTypes = Object.keys(TASK_TYPE_LABELS) as TaskType[];
    const qualityLevels = Object.keys(
      QUALITY_REQUIREMENT_LABELS
    ) as QualityRequirement[];

    for (const task of taskTypes) {
      const ratings = TASK_MODEL_RATINGS[task];
      for (const modelId of Object.keys(ratings)) {
        expect(MODELS_BY_ID[modelId]).toBeDefined();
      }
      for (const quality of qualityLevels) {
        expect(getQualifyingModels(task, quality).length).toBeGreaterThan(0);
      }
    }
  });
});
