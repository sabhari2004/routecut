import { getModelById } from "@/data/models";

const ONE_HOUR_MS = 60 * 60 * 1000;
const DEFAULT_DAILY_CAP_USD = 5.0;
const FALLBACK_INPUT_PRICE_PER_1M = 0.1;
const FALLBACK_OUTPUT_PRICE_PER_1M = 0.5;

interface IpWindowEntry {
  count: number;
  resetAtMs: number;
}

interface DailySpendState {
  utcDate: string;
  spentUsd: number;
}

const ipRateStore = new Map<string, IpWindowEntry>();
let dailySpendState: DailySpendState = {
  utcDate: getCurrentUtcDateString(),
  spentUsd: 0,
};

function getCurrentUtcDateString(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getDailySpendCapUsd(): number {
  const raw = process.env.DAILY_LLM_SPEND_CAP_USD;
  if (!raw) return DEFAULT_DAILY_CAP_USD;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_DAILY_CAP_USD;
  }
  return parsed;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-anonymous";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds: number;
}

export function checkIpRateLimit(
  bucket: string,
  ip: string,
  limit: number = 10,
  windowMs: number = ONE_HOUR_MS,
  nowMs: number = Date.now()
): RateLimitResult {
  const key = `${bucket}:${ip}`;
  const existing = ipRateStore.get(key);

  if (!existing || nowMs >= existing.resetAtMs) {
    ipRateStore.set(key, { count: 1, resetAtMs: nowMs + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      limit,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAtMs - nowMs) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      limit,
      retryAfterSeconds,
    };
  }

  existing.count += 1;
  ipRateStore.set(key, existing);

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    limit,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((existing.resetAtMs - nowMs) / 1000)
    ),
  };
}

function rollDailySpendWindow(now: Date = new Date()): void {
  const today = getCurrentUtcDateString(now);
  if (dailySpendState.utcDate !== today) {
    dailySpendState = { utcDate: today, spentUsd: 0 };
  }
}

export interface DailySpendStatus {
  allowed: boolean;
  dailySpentUsd: number;
  dailyCapUsd: number;
  remainingUsd: number;
  utcDate: string;
}

export function getDailyLlmSpendStatus(
  now: Date = new Date()
): DailySpendStatus {
  rollDailySpendWindow(now);
  const dailyCapUsd = getDailySpendCapUsd();
  const dailySpentUsd = Math.round(dailySpendState.spentUsd * 1_000_000) / 1_000_000;
  const remainingUsd = Math.max(0, dailyCapUsd - dailySpentUsd);

  return {
    allowed: dailySpentUsd < dailyCapUsd,
    dailySpentUsd,
    dailyCapUsd,
    remainingUsd,
    utcDate: dailySpendState.utcDate,
  };
}

export function estimateParseCallCostUsd(
  modelId: string,
  promptTokens: number,
  completionTokens: number
): number {
  const model = getModelById(modelId);
  const inputRate = model?.inputPricePer1M ?? FALLBACK_INPUT_PRICE_PER_1M;
  const outputRate = model?.outputPricePer1M ?? FALLBACK_OUTPUT_PRICE_PER_1M;

  const cost =
    (Math.max(0, promptTokens) / 1_000_000) * inputRate +
    (Math.max(0, completionTokens) / 1_000_000) * outputRate;

  return Math.max(0, cost);
}

export function recordLlmSpend(
  costUsd: number,
  now: Date = new Date()
): DailySpendStatus {
  rollDailySpendWindow(now);
  if (Number.isFinite(costUsd) && costUsd > 0) {
    dailySpendState.spentUsd += costUsd;
  }
  return getDailyLlmSpendStatus(now);
}

export function resetRateLimitStoreForTests(): void {
  ipRateStore.clear();
  dailySpendState = {
    utcDate: getCurrentUtcDateString(),
    spentUsd: 0,
  };
}
