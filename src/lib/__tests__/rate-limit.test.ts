import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/parse-workload/route";
import {
  checkIpRateLimit,
  estimateParseCallCostUsd,
  getDailyLlmSpendStatus,
  recordLlmSpend,
  resetRateLimitStoreForTests,
} from "@/lib/rate-limit";

describe("rate limiting & $5/day LLM spend cap", () => {
  afterEach(() => {
    resetRateLimitStoreForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("enforces per-IP hourly limit and resets after window expires", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < 10; i++) {
      expect(checkIpRateLimit("parse-workload", "1.2.3.4", 10, 3600_000, t0).allowed).toBe(true);
    }
    const blocked = checkIpRateLimit("parse-workload", "1.2.3.4", 10, 3600_000, t0);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Different IP still allowed
    expect(checkIpRateLimit("parse-workload", "5.6.7.8", 10, 3600_000, t0).allowed).toBe(true);

    // Original IP resets after 1 hour
    expect(
      checkIpRateLimit("parse-workload", "1.2.3.4", 10, 3600_000, t0 + 3600_001).allowed
    ).toBe(true);
  });

  it("enforces the $5.00/day hard cap and resets on next UTC day", () => {
    const day1 = new Date("2026-12-15T12:00:00Z");
    const day2 = new Date("2026-12-16T00:00:01Z");

    expect(getDailyLlmSpendStatus(day1).allowed).toBe(true);

    recordLlmSpend(3.5, day1);
    expect(getDailyLlmSpendStatus(day1).allowed).toBe(true);
    expect(getDailyLlmSpendStatus(day1).remainingUsd).toBeCloseTo(1.5, 4);

    recordLlmSpend(1.5, day1);
    const capped = getDailyLlmSpendStatus(day1);
    expect(capped.allowed).toBe(false);
    expect(capped.remainingUsd).toBe(0);

    // Resets cleanly on UTC midnight rollover
    const nextDay = getDailyLlmSpendStatus(day2);
    expect(nextDay.allowed).toBe(true);
    expect(nextDay.dailySpentUsd).toBe(0);
  });

  it("returns 429 with fallbackToManual when daily $5/day cap is reached in /api/parse-workload", async () => {
    recordLlmSpend(5.0);

    const request = new Request("http://localhost:3000/api/parse-workload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.0.1",
      },
      body: JSON.stringify({
        description: "We run 100k support chats per month on GPT-6.3 Astra.",
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(429);
    const json = (await response.json()) as {
      fallbackToManual?: boolean;
      code?: string;
    };
    expect(json.fallbackToManual).toBe(true);
    expect(json.code).toBe("DAILY_CAP_REACHED");
  });

  it("parses valid mocked LLM response, records spend, and strips markdown fences", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key-not-real");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  workloads: [
                    {
                      name: "Support Bot",
                      currentModelId: "gpt-6.3-astra",
                      taskType: "chat",
                      qualityRequirement: "good_enough",
                      monthlyRequests: 150000,
                      avgInputTokens: 1800,
                      avgOutputTokens: 350,
                      repeatedPrefixShare: 0.5,
                      batchTolerantShare: 0,
                      routingEasyShare: 0.7,
                      inferredFields: ["avgOutputTokens"],
                    },
                  ],
                }),
              },
            },
          ],
          usage: { prompt_tokens: 800, completion_tokens: 200 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const request = new Request("http://localhost:3000/api/parse-workload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.0.2",
      },
      body: JSON.stringify({
        description: "150k support chats/month on GPT-6.3 Astra with 70% easy queries.",
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const json = (await response.json()) as {
      workloads: Array<{ currentModelId: string; inferredFields: string[] }>;
    };
    expect(json.workloads[0].currentModelId).toBe("gpt-6.3-astra");
    expect(json.workloads[0].inferredFields).toEqual(["avgOutputTokens"]);

    const expectedCost = estimateParseCallCostUsd("gpt-6-luna", 800, 200);
    expect(getDailyLlmSpendStatus().dailySpentUsd).toBeCloseTo(expectedCost, 6);
  });
});
