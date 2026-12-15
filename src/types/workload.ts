export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "together"
  | "groq";

export type ModelTierLevel = "flagship" | "mid" | "smallest";

export type CapabilityRating = "frontier" | "strong" | "efficient";

export interface CachePricingRule {
  supported: boolean;
  /** USD per 1M tokens written/refreshed into prompt cache */
  writePer1M: number;
  /** USD per 1M tokens read from prompt cache */
  readPer1M: number;
  minTokens?: number;
  note: string;
}

export interface BatchPricingRule {
  supported: boolean;
  /** Fractional discount (e.g. 0.50 means 50% off standard token prices) */
  discountRate: number;
  /** Whether batch discount stacks with prompt caching discounts */
  stacksWithCache: boolean;
  note: string;
}

export interface ModelPricing {
  id: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  tier: ModelTierLevel;
  contextWindow: number;
  /** USD per 1M input tokens */
  inputPricePer1M: number;
  /** USD per 1M output tokens */
  outputPricePer1M: number;
  cache: CachePricingRule;
  batch: BatchPricingRule;
  sourceUrl: string;
  verifiedDate: string;
}

export interface WorkloadLineInput {
  id: string;
  name: string;
  currentModelId: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  /** Fraction (0..1) of input tokens forming a repeated prefix eligible for caching */
  repeatedPrefixShare: number;
  /** Fraction (0..1) of requests tolerant of <=24h async batch processing */
  batchTolerantShare: number;
  /** Fraction (0..1) of remaining real-time traffic that is simple enough to route to a smaller model */
  routingEasyShare: number;
  /** Field names inferred by the plain-English parser so the UI can mark them */
  inferredFields?: string[];
}

export interface LeverSavingsBreakdown {
  modelDowngrade: number;
  promptCaching: number;
  batchPricing: number;
  trafficRouting: number;
  /** Separate 20% Meterline committed-capacity discount on top of list-optimized spend */
  committedCapacity: number;
}

export interface ModelComparisonOption {
  modelId: string;
  modelName: string;
  providerLabel: string;
  tier: ModelTierLevel;
  capabilityRating: CapabilityRating;
  estimatedMonthlySpend: number;
  monthlySavingsVsCurrent: number;
  tradeoffNote: string;
}

export interface WorkloadLineResult {
  lineId: string;
  lineName: string;
  currentModel: ModelPricing;
  recommendedModel: ModelPricing;
  routedModel: ModelPricing | null;
  baselineMonthlySpend: number;
  afterDowngradeSpend: number;
  afterCachingSpend: number;
  afterBatchSpend: number;
  /** Optimized monthly spend at published provider list rates (before Meterline 20% discount) */
  optimizedListMonthlySpend: number;
  /** Final monthly spend after Meterline's 20% committed-capacity tier */
  afterCommittedMonthlySpend: number;
  listMonthlySavings: number;
  totalMonthlySavings: number;
  savingsPercent: number;
  levers: LeverSavingsBreakdown;
  reason: string;
  alreadyOptimal: boolean;
  topOptions: ModelComparisonOption[];
}

export interface PortfolioOptimizationResult {
  lines: WorkloadLineResult[];
  baselineMonthlySpend: number;
  optimizedListMonthlySpend: number;
  afterCommittedMonthlySpend: number;
  listMonthlySavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  savingsPercent: number;
  levers: LeverSavingsBreakdown;
}
