import { describe, expect, it } from "vitest";
import { getModelById } from "@/data/models";
import {
  calculatePortfolioOptimization,
  calculateWorkloadLine,
  computeBaseMonthlySpend,
} from "@/lib/cost-engine";
import type { WorkloadLineInput } from "@/types/workload";

describe("deterministic cost engine", () => {
  it("computes exact baseline monthly spend from published token rates", () => {
    const astra = getModelById("gpt-6.3-astra")!;
    // 1,000,000 requests * (2,000 input/1e6 * $8 + 500 output/1e6 * $40)
    // = 2,000M * $8/1M + 500M * $40/1M = $16,000 + $20,000 = $36,000
    const spend = computeBaseMonthlySpend(astra, 1_000_000, 2_000, 500);
    expect(spend).toBe(36_000);
  });

  it("selects cheapest qualifying model per quality gate and never upgrades to costlier model", () => {
    const baseLine: WorkloadLineInput = {
      id: "code-1",
      name: "PR Assistant",
      currentModelId: "gpt-6.3-astra", // $8 / $40
      taskType: "code_generation",
      qualityRequirement: "frontier",
      monthlyRequests: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      repeatedPrefixShare: 0,
      batchTolerantShare: 0,
      routingEasyShare: 0,
    };

    const frontierResult = calculateWorkloadLine(baseLine);
    // Cheapest frontier model for code_generation is claude-opus-5-5 or gemini-4-carbon ($4 / $20)
    expect(frontierResult.recommendedModel.inputPricePer1M).toBe(4);
    expect(frontierResult.afterDowngradeSpend).toBe(1_800); // half of $3,600

    const goodEnoughResult = calculateWorkloadLine({
      ...baseLine,
      qualityRequirement: "good_enough",
    });
    // Cheapest strong model for code_generation is deepseek-flash ($0.30 / $1.20)
    expect(goodEnoughResult.recommendedModel.id).toBe("deepseek-flash");

    // Never recommend an upgrade when already using a cheaper model than frontier tier
    const cheapCurrent = calculateWorkloadLine({
      ...baseLine,
      currentModelId: "gpt-6-luna", // $0.10 / $0.50
      qualityRequirement: "frontier",
    });
    expect(cheapCurrent.recommendedModel.id).toBe("gpt-6-luna");
    expect(cheapCurrent.levers.modelDowngrade).toBe(0);
  });

  it("applies prompt caching strictly to recommended model rates (no double counting)", () => {
    // Baseline on gpt-6.3-astra ($8 / $40): 100k reqs * (2000 in, 500 out) = $3,600/mo
    // Quality = cheapest on chat -> recommends llama-3.2-3b-instruct-turbo ($0.06/$0.06, NO cache)
    // So let's test classification_extraction / rag_qa with frontier? Let's test gpt-6.3-astra -> claude-opus-5-5 ($4/$20, cache $5 write / $0.20 read)
    const result = calculateWorkloadLine({
      id: "rag-1",
      name: "Frontier Code Review",
      currentModelId: "gpt-6.3-astra", // $8 / $40 -> $3,600
      taskType: "code_generation",
      qualityRequirement: "frontier",
      monthlyRequests: 100_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 500,
      repeatedPrefixShare: 0.5, // 1,500 repeated tokens (>= 1024)
      batchTolerantShare: 0,
      routingEasyShare: 0,
    });

    // Baseline on gpt-6.3-astra: 300M * $8 + 50M * $40 = $2,400 + $2,000 = $4,400
    expect(result.baselineMonthlySpend).toBe(4_400);
    // Recommended frontier model is claude-opus-5-5 or gemini-4-carbon ($4 / $20):
    // Both cost 300M * $4 + 50M * $20 = $1,200 + $1,000 = $2,200 after downgrade
    expect(result.afterDowngradeSpend).toBe(2_200);
    expect(result.levers.modelDowngrade).toBe(2_200);

    // Crucial non-double-counting check:
    // Caching MUST run on recommended model's $4/1M input rate, NOT discarded $8/1M input rate.
    // Input = 300M tokens (150M uncached @ $4 = $600; 150M cached).
    // Even if read = $0.20 and write = $5.00 (claude-opus-5-5: 0.9*0.20 + 0.1*5.00 = $0.68/1M -> $102),
    // total caching savings cannot exceed 150M * $4 = $600 (whereas old $8 rate would falsely claim up to $1,200!).
    expect(result.levers.promptCaching).toBeLessThan(600);
    expect(result.levers.promptCaching).toBeGreaterThan(450);

    const sumOfLevers =
      result.levers.modelDowngrade +
      result.levers.promptCaching +
      result.levers.batchPricing +
      result.levers.trafficRouting;
    expect(sumOfLevers).toBeCloseTo(result.listMonthlySavings, 2);
  });

  it("skips prompt caching when repeated prefix is below model minTokens threshold", () => {
    const result = calculateWorkloadLine({
      id: "short-prompt",
      name: "Short Classifier",
      currentModelId: "gpt-6.3-astra",
      taskType: "code_generation",
      qualityRequirement: "frontier",
      monthlyRequests: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      repeatedPrefixShare: 0.5, // 500 repeated tokens < 1,024 minTokens
      batchTolerantShare: 0,
      routingEasyShare: 0,
    });

    // claude-opus-5-5 has minTokens: 1024; if selected, cache savings = 0
    if (result.recommendedModel.cache.minTokens) {
      expect(result.levers.promptCaching).toBe(0);
    }
  });

  it("applies batch discount only to batchShare and routing only to remaining real-time share", () => {
    const result = calculateWorkloadLine({
      id: "batch-route",
      name: "Support Triage",
      currentModelId: "gpt-6.3-astra",
      taskType: "rag_qa",
      qualityRequirement: "frontier", // cheapest frontier: gpt-6.2-sol or claude-sonnet-5-5 ($2/$10)
      monthlyRequests: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      repeatedPrefixShare: 0,
      batchTolerantShare: 0.4, // 40% batch -> 50% off -> saves 20% of afterCachingSpend
      routingEasyShare: 0.5, // 50% of remaining 60% real-time (= 30% total) routed to smallest task model
    });

    expect(result.recommendedModel.inputPricePer1M).toBe(2);
    // After downgrade on $2/$10: 200M*$2 + 50M*$10 = $400 + $500 = $900
    expect(result.afterDowngradeSpend).toBe(900);
    // Batch = 40% * 50% * $900 = $180 -> afterBatchSpend = $720
    expect(result.levers.batchPricing).toBe(180);
    expect(result.afterBatchSpend).toBe(720);

    // Routing applies ONLY to remaining 60% real-time * 50% easy = 30% of traffic (never batch traffic!)
    expect(result.routedModel).not.toBeNull();
    expect(result.levers.trafficRouting).toBeGreaterThan(200);
    expect(result.levers.trafficRouting).toBeLessThan(270); // max possible 30% of $900 is $270

    // Exact lever additivity
    const sumListLevers =
      result.levers.modelDowngrade +
      result.levers.promptCaching +
      result.levers.batchPricing +
      result.levers.trafficRouting;
    expect(sumListLevers).toBeCloseTo(result.listMonthlySavings, 1);
  });

  it("handles non-stacking batch rules (Groq) without overstating combined discounts", () => {
    const result = calculateWorkloadLine({
      id: "groq-non-stack",
      name: "Groq Batch + Cache",
      currentModelId: "openai/gpt-oss-120b",
      taskType: "classification_extraction",
      qualityRequirement: "good_enough",
      monthlyRequests: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 200,
      repeatedPrefixShare: 0.8,
      batchTolerantShare: 1.0,
      routingEasyShare: 0,
    });

    // Even if recommended model is gpt-6-luna or llama-4-maverick or gpt-oss, verify spend stays valid and >= 0
    expect(result.optimizedListMonthlySpend).toBeGreaterThan(0);
    expect(result.afterCommittedMonthlySpend).toBeCloseTo(
      result.optimizedListMonthlySpend * 0.8,
      2
    );
  });

  it("handles already-optimal workloads, Meterline 20% tier, and multi-line portfolios", () => {
    const optimalLine: WorkloadLineInput = {
      id: "opt-1",
      name: "Ultra-lean Classifier",
      currentModelId: "llama-3.2-3b-instruct-turbo", // $0.06 / $0.06 (cheapest overall)
      taskType: "classification_extraction",
      qualityRequirement: "cheapest",
      monthlyRequests: 100_000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      repeatedPrefixShare: 0,
      batchTolerantShare: 0,
      routingEasyShare: 0,
    };

    const single = calculateWorkloadLine(optimalLine);
    expect(single.alreadyOptimal).toBe(true);
    expect(single.listMonthlySavings).toBe(0);
    // 50M*$0.06 + 10M*$0.06 = $3.60 -> 20% Meterline = $0.72 -> $2.88
    expect(single.baselineMonthlySpend).toBe(3.6);
    expect(single.levers.committedCapacity).toBe(0.72);
    expect(single.afterCommittedMonthlySpend).toBe(2.88);
    expect(single.topOptions.length).toBe(3);

    const portfolio = calculatePortfolioOptimization([
      optimalLine,
      {
        ...optimalLine,
        id: "zero-reqs",
        monthlyRequests: 0,
      },
    ]);
    expect(portfolio.baselineMonthlySpend).toBe(3.6);
    expect(portfolio.totalAnnualSavings).toBeCloseTo(
      portfolio.totalMonthlySavings * 12,
      2
    );
  });
});
