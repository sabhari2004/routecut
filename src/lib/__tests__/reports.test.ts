import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/reports/route";
import { getPublicReportById, resetReportStoreForTests } from "@/lib/db";
import { resetRateLimitStoreForTests } from "@/lib/rate-limit";

const SAMPLE_WORKLOAD = {
  name: "Support Bot",
  currentModelId: "gpt-6.3-astra",
  taskType: "chat" as const,
  qualityRequirement: "good_enough" as const,
  monthlyRequests: 200_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 400,
  repeatedPrefixShare: 0.6,
  batchTolerantShare: 0.2,
  routingEasyShare: 0.7,
  inferredFields: [],
};

describe("reports API, PII stripping & email integration", () => {
  afterEach(() => {
    resetReportStoreForTests();
    resetRateLimitStoreForTests();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("rejects invalid email addresses with 400", async () => {
    const request = new Request("http://localhost:3000/api/reports", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.1.1",
      },
      body: JSON.stringify({
        email: "not-an-email",
        workloads: [SAMPLE_WORKLOAD],
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("saves report, strips PII from public lookup, and sends Resend email when key is set", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));

    const secretEmail = "cto@secret-startup.example";
    const secretCompany = "Secret Startup Inc";

    const request = new Request("http://localhost:3000/api/reports", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.1.2",
      },
      body: JSON.stringify({
        email: secretEmail,
        companyName: secretCompany,
        role: "CTO",
        monthlySpendBand: "2500_10000",
        intent: "committed_call",
        workloads: [SAMPLE_WORKLOAD],
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(201);
    const json = (await response.json()) as {
      id: string;
      sharePath: string;
      emailSent: boolean;
    };

    expect(json.sharePath).toBe(`/r/${json.id}`);
    expect(json.emailSent).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Public report lookup MUST NOT contain any PII
    const publicReport = await getPublicReportById(json.id);
    expect(publicReport).not.toBeNull();
    const serialized = JSON.stringify(publicReport);
    expect(serialized).not.toContain(secretEmail);
    expect(serialized).not.toContain(secretCompany);
    expect(Object.keys(publicReport!).sort()).toEqual([
      "createdAt",
      "id",
      "result",
      "workloads",
    ]);
    expect(publicReport!.result.totalAnnualSavings).toBeGreaterThan(0);
  });

  it("rate-limits /api/reports submissions per IP after 10 requests", async () => {
    for (let i = 0; i < 10; i++) {
      const req = new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "10.0.1.3",
        },
        body: JSON.stringify({
          email: "user@example.com",
          workloads: [SAMPLE_WORKLOAD],
        }),
      });
      const res = await POST(req);
      expect(res.status).toBe(201);
    }

    const blockedReq = new Request("http://localhost:3000/api/reports", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "10.0.1.3",
      },
      body: JSON.stringify({
        email: "user@example.com",
        workloads: [SAMPLE_WORKLOAD],
      }),
    });
    const blockedRes = await POST(blockedReq);
    expect(blockedRes.status).toBe(429);
  });
});
