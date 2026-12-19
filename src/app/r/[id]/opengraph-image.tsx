import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/db";

export const alt = "RouteCut LLM Cost Savings Report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#f6f4ef",
            color: "#14171a",
            padding: "64px",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 700 }}>
            RouteCut by Meterline
          </div>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.15 }}>
            Deterministic LLM Cost Optimizer
          </div>
          <div style={{ fontSize: 24, color: "#555b62" }}>
            Model downgrades · Prompt caching · Batch pricing · Traffic routing
          </div>
        </div>
      ),
      { ...size }
    );
  }

  const annualSavings = formatUsd(report.result.totalAnnualSavings);
  const monthlySavings = formatUsd(report.result.totalMonthlySavings);
  const baseline = formatUsd(report.result.baselineMonthlySpend);
  const optimized = formatUsd(report.result.afterCommittedMonthlySpend);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f6f4ef",
          color: "#14171a",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 700 }}>
            RouteCut by Meterline
          </div>
          <div
            style={{
              fontSize: 20,
              color: "#555b62",
              background: "#ffffff",
              border: "1px solid #dcd7ca",
              borderRadius: "8px",
              padding: "8px 16px",
            }}
          >
            {report.workloads.length} workload
            {report.workloads.length === 1 ? "" : "s"} audited
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: 24, color: "#0e6f52", fontWeight: 600 }}>
            Projected annual LLM savings ({report.result.savingsPercent}% off)
          </div>
          <div
            style={{
              fontSize: 88,
              fontWeight: 800,
              color: "#0e6f52",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
            }}
          >
            {annualSavings} / yr
          </div>
          <div style={{ fontSize: 28, color: "#3b4046" }}>
            {monthlySavings}/mo saved · {baseline}/mo down to {optimized}/mo
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #dcd7ca",
            paddingTop: "24px",
            fontSize: 20,
            color: "#555b62",
          }}
        >
          <div>
            Downgrade · Prompt Caching · Batch · Routing · Committed Tier
          </div>
          <div>routecut.dev</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
