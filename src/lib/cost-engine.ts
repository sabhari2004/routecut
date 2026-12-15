import {
  getModelById,
  METERLINE_COMMITTED_DISCOUNT_RATE,
  STEADY_STATE_CACHE_HIT_RATIO,
} from "@/data/models";
import {
  getAllTaskCapableModels,
  getCapabilityRating,
  getQualifyingModels,
  TASK_TYPE_LABELS,
} from "@/data/tiers";
import type {
  LeverSavingsBreakdown,
  ModelComparisonOption,
  ModelPricing,
  PortfolioOptimizationResult,
  WorkloadLineInput,
  WorkloadLineResult,
} from "@/types/workload";

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeBaseMonthlySpend(
  model: ModelPricing,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const safeRequests = Math.max(0, monthlyRequests);
  const inputM = (safeRequests * Math.max(0, avgInputTokens)) / 1_000_000;
  const outputM = (safeRequests * Math.max(0, avgOutputTokens)) / 1_000_000;

  return inputM * model.inputPricePer1M + outputM * model.outputPricePer1M;
}

function cacheAppliesForLine(
  model: ModelPricing,
  avgInputTokens: number,
  prefixShare: number
): boolean {
  if (!model.cache.supported || prefixShare <= 0) {
    return false;
  }
  const repeatedPrefixTokens = Math.max(0, avgInputTokens) * prefixShare;
  const minTokens = model.cache.minTokens ?? 0;
  return repeatedPrefixTokens >= minTokens;
}

export function computeRealtimeSpendWithCaching(
  model: ModelPricing,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixShare: number
): number {
  const baseSpend = computeBaseMonthlySpend(
    model,
    monthlyRequests,
    avgInputTokens,
    avgOutputTokens
  );
  const prefixShare = clamp01(repeatedPrefixShare);

  if (!cacheAppliesForLine(model, avgInputTokens, prefixShare)) {
    return baseSpend;
  }

  const safeRequests = Math.max(0, monthlyRequests);
  const inputM = (safeRequests * Math.max(0, avgInputTokens)) / 1_000_000;
  const outputM = (safeRequests * Math.max(0, avgOutputTokens)) / 1_000_000;

  const uncachedInputM = inputM * (1 - prefixShare);
  const cachedInputM = inputM * prefixShare;

  const hitRatio = STEADY_STATE_CACHE_HIT_RATIO;
  const cachedInputCost =
    cachedInputM *
    (hitRatio * model.cache.readPer1M + (1 - hitRatio) * model.cache.writePer1M);

  const totalWithCaching =
    uncachedInputM * model.inputPricePer1M +
    cachedInputCost +
    outputM * model.outputPricePer1M;

  return Math.min(baseSpend, totalWithCaching);
}

function applyBatchDiscount(
  model: ModelPricing,
  baseSpend: number,
  cachedSpend: number,
  batchTolerantShare: number
): number {
  const batchShare = clamp01(batchTolerantShare);
  if (!model.batch.supported || batchShare <= 0 || model.batch.discountRate <= 0) {
    return cachedSpend;
  }

  const realtimePart = cachedSpend * (1 - batchShare);

  if (model.batch.stacksWithCache) {
    const batchPart = cachedSpend * batchShare * (1 - model.batch.discountRate);
    return realtimePart + batchPart;
  }

  // Non-stacking providers (e.g. Groq): batch discount applies to standard uncached rates,
  // and we never choose a worse rate than caching alone on that slice.
  const batchOnStandard = baseSpend * batchShare * (1 - model.batch.discountRate);
  const batchOnCachedOnly = cachedSpend * batchShare;
  return realtimePart + Math.min(batchOnStandard, batchOnCachedOnly);
}

function selectRecommendedModel(
  currentModel: ModelPricing,
  baselineSpend: number,
  line: WorkloadLineInput
): { recommendedModel: ModelPricing; afterDowngradeSpend: number } {
  const qualifying = getQualifyingModels(line.taskType, line.qualityRequirement);

  let bestModel = currentModel;
  let bestSpend = baselineSpend;

  for (const candidate of qualifying) {
    const candidateSpend = computeBaseMonthlySpend(
      candidate,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens
    );

    // Strictly prevent recommending a more expensive model than current baseline.
    if (candidateSpend < bestSpend - 1e-9) {
      bestModel = candidate;
      bestSpend = candidateSpend;
    }
  }

  return {
    recommendedModel: bestModel,
    afterDowngradeSpend: bestSpend,
  };
}

function selectRoutedModel(
  recommendedModel: ModelPricing,
  recommendedRealtimeSpend: number,
  line: WorkloadLineInput
): { routedModel: ModelPricing | null; routedRealtimeSpend: number } {
  const capable = getAllTaskCapableModels(line.taskType);

  let bestModel: ModelPricing | null = null;
  let bestSpend = recommendedRealtimeSpend;

  for (const candidate of capable) {
    if (candidate.id === recommendedModel.id) continue;

    const candidateRealtimeSpend = computeRealtimeSpendWithCaching(
      candidate,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
      line.repeatedPrefixShare
    );

    if (candidateRealtimeSpend < bestSpend - 1e-9) {
      bestModel = candidate;
      bestSpend = candidateRealtimeSpend;
    }
  }

  return {
    routedModel: bestModel,
    routedRealtimeSpend: bestSpend,
  };
}

function buildTradeoffNote(
  model: ModelPricing,
  rating: string,
  line: WorkloadLineInput
): string {
  const notes: string[] = [`${rating} tier`];
  if (model.cache.supported) {
    notes.push("prompt caching");
  }
  if (model.batch.supported && line.batchTolerantShare > 0) {
    notes.push(`${Math.round(model.batch.discountRate * 100)}% batch API`);
  }
  notes.push(`${Math.round(model.contextWindow / 1000)}k ctx`);
  return notes.join(" · ");
}

function buildReasonSentence(
  currentModel: ModelPricing,
  recommendedModel: ModelPricing,
  routedModel: ModelPricing | null,
  line: WorkloadLineInput,
  levers: LeverSavingsBreakdown
): string {
  const taskLabel = TASK_TYPE_LABELS[line.taskType].toLowerCase();
  const parts: string[] = [];

  if (recommendedModel.id !== currentModel.id) {
    parts.push(
      `Switch ${taskLabel} from ${currentModel.name} to ${recommendedModel.name} while meeting your quality bar`
    );
  } else {
    parts.push(`Keep ${currentModel.name} as the base model for ${taskLabel}`);
  }

  if (levers.promptCaching > 0.01) {
    parts.push(
      `apply ${recommendedModel.name} prompt caching on the ${Math.round(
        clamp01(line.repeatedPrefixShare) * 100
      )}% repeated prefix`
    );
  }
  if (levers.batchPricing > 0.01) {
    parts.push(
      `shift ${Math.round(clamp01(line.batchTolerantShare) * 100)}% async volume to ${
        recommendedModel.providerLabel
      } Batch`
    );
  }
  if (routedModel && levers.trafficRouting > 0.01) {
    parts.push(
      `route ${Math.round(
        clamp01(line.routingEasyShare) * 100
      )}% of real-time simple requests to ${routedModel.name}`
    );
  }

  if (parts.length === 1 && recommendedModel.id === currentModel.id) {
    return `${currentModel.name} is already the lowest-cost qualifying option at published list rates for this workload.`;
  }

  return `${parts.join(", ")}.`;
}

export function calculateWorkloadLine(
  line: WorkloadLineInput
): WorkloadLineResult {
  const currentModel = getModelById(line.currentModelId);
  if (!currentModel) {
    throw new Error(`Unknown model id: "${line.currentModelId}"`);
  }

  const prefixShare = clamp01(line.repeatedPrefixShare);
  const batchShare = clamp01(line.batchTolerantShare);
  const routingEasyShare = clamp01(line.routingEasyShare);

  // Step 0: Baseline Spend (published input/output rates)
  const baselineMonthlySpend = computeBaseMonthlySpend(
    currentModel,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // Lever 1: Model Downgrade (re-anchor base rates to recommended model)
  const { recommendedModel, afterDowngradeSpend } = selectRecommendedModel(
    currentModel,
    baselineMonthlySpend,
    line
  );
  const lever1Downgrade = Math.max(0, baselineMonthlySpend - afterDowngradeSpend);

  // Lever 2: Prompt Caching (strictly using recommendedModel's cache rates)
  const afterCachingSpend = computeRealtimeSpendWithCaching(
    recommendedModel,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens,
    prefixShare
  );
  const lever2Caching = Math.max(0, afterDowngradeSpend - afterCachingSpend);

  // Lever 3: Batch Pricing (strictly on batchShare using recommendedModel's batch rules)
  const afterBatchSpend = applyBatchDiscount(
    recommendedModel,
    afterDowngradeSpend,
    afterCachingSpend,
    batchShare
  );
  const lever3Batch = Math.max(0, afterCachingSpend - afterBatchSpend);

  // Lever 4: Traffic Routing (only on remaining real-time traffic = 1 - batchShare)
  const realtimeShare = 1 - batchShare;
  let routedModel: ModelPricing | null = null;
  let optimizedListMonthlySpend = afterBatchSpend;

  if (routingEasyShare > 0 && realtimeShare > 0) {
    const routingChoice = selectRoutedModel(
      recommendedModel,
      afterCachingSpend,
      line
    );

    if (routingChoice.routedModel) {
      routedModel = routingChoice.routedModel;
      const easySliceShare = realtimeShare * routingEasyShare;
      const currentEasySliceCost = afterCachingSpend * easySliceShare;
      const routedEasySliceCost =
        routingChoice.routedRealtimeSpend * easySliceShare;
      const routingSavings = Math.max(
        0,
        currentEasySliceCost - routedEasySliceCost
      );
      optimizedListMonthlySpend = Math.max(0, afterBatchSpend - routingSavings);
    }
  }
  const lever4Routing = Math.max(0, afterBatchSpend - optimizedListMonthlySpend);

  // Lever 5: Meterline Committed Capacity (flat 20% off optimized list spend)
  const lever5Committed =
    optimizedListMonthlySpend * METERLINE_COMMITTED_DISCOUNT_RATE;
  const afterCommittedMonthlySpend = optimizedListMonthlySpend - lever5Committed;

  const listMonthlySavings = Math.max(
    0,
    baselineMonthlySpend - optimizedListMonthlySpend
  );
  const totalMonthlySavings = Math.max(
    0,
    baselineMonthlySpend - afterCommittedMonthlySpend
  );
  const savingsPercent =
    baselineMonthlySpend > 0
      ? (totalMonthlySavings / baselineMonthlySpend) * 100
      : 0;

  const levers: LeverSavingsBreakdown = {
    modelDowngrade: roundCurrency(lever1Downgrade),
    promptCaching: roundCurrency(lever2Caching),
    batchPricing: roundCurrency(lever3Batch),
    trafficRouting: roundCurrency(lever4Routing),
    committedCapacity: roundCurrency(lever5Committed),
  };

  // Top 3 qualifying model comparison options (evaluated with caching + batch for that model)
  const qualifying = getQualifyingModels(line.taskType, line.qualityRequirement);
  const topOptions: ModelComparisonOption[] = qualifying
    .map((candidate) => {
      const base = computeBaseMonthlySpend(
        candidate,
        line.monthlyRequests,
        line.avgInputTokens,
        line.avgOutputTokens
      );
      const cached = computeRealtimeSpendWithCaching(
        candidate,
        line.monthlyRequests,
        line.avgInputTokens,
        line.avgOutputTokens,
        prefixShare
      );
      const withBatch = applyBatchDiscount(candidate, base, cached, batchShare);
      const rating = getCapabilityRating(line.taskType, candidate.id) ?? "strong";

      return {
        modelId: candidate.id,
        modelName: candidate.name,
        providerLabel: candidate.providerLabel,
        tier: candidate.tier,
        capabilityRating: rating,
        estimatedMonthlySpend: roundCurrency(withBatch),
        monthlySavingsVsCurrent: roundCurrency(
          Math.max(0, baselineMonthlySpend - withBatch)
        ),
        tradeoffNote: buildTradeoffNote(candidate, rating, line),
      };
    })
    .sort((a, b) => a.estimatedMonthlySpend - b.estimatedMonthlySpend)
    .slice(0, 3);

  const alreadyOptimal =
    recommendedModel.id === currentModel.id && listMonthlySavings < 0.01;

  return {
    lineId: line.id,
    lineName: line.name,
    currentModel,
    recommendedModel,
    routedModel,
    baselineMonthlySpend: roundCurrency(baselineMonthlySpend),
    afterDowngradeSpend: roundCurrency(afterDowngradeSpend),
    afterCachingSpend: roundCurrency(afterCachingSpend),
    afterBatchSpend: roundCurrency(afterBatchSpend),
    optimizedListMonthlySpend: roundCurrency(optimizedListMonthlySpend),
    afterCommittedMonthlySpend: roundCurrency(afterCommittedMonthlySpend),
    listMonthlySavings: roundCurrency(listMonthlySavings),
    totalMonthlySavings: roundCurrency(totalMonthlySavings),
    savingsPercent: Math.round(savingsPercent * 10) / 10,
    levers,
    reason: buildReasonSentence(
      currentModel,
      recommendedModel,
      routedModel,
      line,
      levers
    ),
    alreadyOptimal,
    topOptions,
  };
}

export function calculatePortfolioOptimization(
  lines: WorkloadLineInput[]
): PortfolioOptimizationResult {
  const lineResults = lines.map(calculateWorkloadLine);

  const baselineMonthlySpend = lineResults.reduce(
    (sum, item) => sum + item.baselineMonthlySpend,
    0
  );
  const optimizedListMonthlySpend = lineResults.reduce(
    (sum, item) => sum + item.optimizedListMonthlySpend,
    0
  );
  const afterCommittedMonthlySpend = lineResults.reduce(
    (sum, item) => sum + item.afterCommittedMonthlySpend,
    0
  );

  const levers: LeverSavingsBreakdown = {
    modelDowngrade: roundCurrency(
      lineResults.reduce((sum, item) => sum + item.levers.modelDowngrade, 0)
    ),
    promptCaching: roundCurrency(
      lineResults.reduce((sum, item) => sum + item.levers.promptCaching, 0)
    ),
    batchPricing: roundCurrency(
      lineResults.reduce((sum, item) => sum + item.levers.batchPricing, 0)
    ),
    trafficRouting: roundCurrency(
      lineResults.reduce((sum, item) => sum + item.levers.trafficRouting, 0)
    ),
    committedCapacity: roundCurrency(
      lineResults.reduce((sum, item) => sum + item.levers.committedCapacity, 0)
    ),
  };

  const listMonthlySavings = Math.max(
    0,
    baselineMonthlySpend - optimizedListMonthlySpend
  );
  const totalMonthlySavings = Math.max(
    0,
    baselineMonthlySpend - afterCommittedMonthlySpend
  );
  const savingsPercent =
    baselineMonthlySpend > 0
      ? (totalMonthlySavings / baselineMonthlySpend) * 100
      : 0;

  return {
    lines: lineResults,
    baselineMonthlySpend: roundCurrency(baselineMonthlySpend),
    optimizedListMonthlySpend: roundCurrency(optimizedListMonthlySpend),
    afterCommittedMonthlySpend: roundCurrency(afterCommittedMonthlySpend),
    listMonthlySavings: roundCurrency(listMonthlySavings),
    totalMonthlySavings: roundCurrency(totalMonthlySavings),
    totalAnnualSavings: roundCurrency(totalMonthlySavings * 12),
    savingsPercent: Math.round(savingsPercent * 10) / 10,
    levers,
  };
}
