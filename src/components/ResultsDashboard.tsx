"use client";

import { LeverChart } from "@/components/LeverChart";
import { ModelComparisonTable } from "@/components/ModelComparisonTable";
import { METERLINE_COMMITTED_DISCOUNT_RATE } from "@/data/models";
import type { PortfolioOptimizationResult } from "@/types/workload";

interface ResultsDashboardProps {
  result: PortfolioOptimizationResult;
  onRequestReportAction?: (intent: "committed_call" | "price_alert" | "share") => void;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export function ResultsDashboard({
  result,
  onRequestReportAction,
}: ResultsDashboardProps) {
  const highSavings = result.totalMonthlySavings > 1000;
  const lowOrOptimal =
    result.totalMonthlySavings < 50 ||
    result.lines.every((line) => line.alreadyOptimal);
  const committedPct = Math.round(METERLINE_COMMITTED_DISCOUNT_RATE * 100);

  return (
    <section
      id="results-section"
      aria-labelledby="results-heading"
      className="space-y-5"
    >
      {/* Primary Financial Ledger Summary */}
      <div className="rounded-xl border border-[#dcd7ca] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ece8de] pb-4">
          <div>
            <h2
              id="results-heading"
              className="text-base font-semibold tracking-tight text-[#14171a]"
            >
              Optimization summary
            </h2>
            <p className="mt-0.5 text-sm text-[#555b62]">
              Calculated deterministically from published provider rates without
              double-counting.
            </p>
          </div>
          {onRequestReportAction && (
            <button
              type="button"
              onClick={() => onRequestReportAction("share")}
              className="inline-flex items-center rounded-lg border border-[#dcd7ca] bg-[#f6f4ef] px-3.5 py-2 text-sm font-medium text-[#14171a] transition hover:border-[#14171a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171a]"
            >
              Save &amp; share report
            </button>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#ece8de] bg-[#fcfbf8] p-4">
            <dt className="text-xs font-medium text-[#555b62]">
              Current monthly spend
            </dt>
            <dd className="mt-1.5 text-2xl font-bold tracking-tight text-[#14171a] tabular-nums">
              {formatUsd(result.baselineMonthlySpend)}
            </dd>
          </div>

          <div className="rounded-lg border border-[#ece8de] bg-[#fcfbf8] p-4">
            <dt className="text-xs font-medium text-[#555b62]">
              Optimized list spend
            </dt>
            <dd className="mt-1.5 text-2xl font-bold tracking-tight text-[#14171a] tabular-nums">
              {formatUsd(result.optimizedListMonthlySpend)}
            </dd>
          </div>

          <div className="rounded-lg border border-[#b6dfd0] bg-[#e7f3ee]/60 p-4">
            <dt className="text-xs font-medium text-[#0c563f]">
              With Meterline ({committedPct}% committed)
            </dt>
            <dd className="mt-1.5 text-2xl font-bold tracking-tight text-[#0e6f52] tabular-nums">
              {formatUsd(result.afterCommittedMonthlySpend)}
            </dd>
          </div>

          <div className="rounded-lg border border-[#14171a] bg-[#14171a] p-4 text-white">
            <dt className="text-xs font-medium text-[#cfd4da]">
              Total annual savings ({result.savingsPercent}%)
            </dt>
            <dd className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
              {formatUsd(result.totalAnnualSavings)}
            </dd>
          </div>
        </dl>

        {/* Honest Conditional CTA */}
        <div className="mt-5 rounded-lg border border-[#dcd7ca] bg-[#f6f4ef] p-4">
          {highSavings ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#14171a]">
                  You can save {formatUsd(result.totalMonthlySavings)}/mo (
                  {formatUsd(result.totalAnnualSavings)}/yr)
                </p>
                <p className="mt-0.5 text-sm text-[#555b62]">
                  Lock in an extra {committedPct}% below optimized list rates
                  with a Meterline committed-capacity review.
                </p>
              </div>
              <a
                href="#workload-review-section"
                onClick={(e) => {
                  if (onRequestReportAction) {
                    e.preventDefault();
                    onRequestReportAction("committed_call");
                  }
                }}
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0e6f52] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b5841] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e6f52]"
              >
                Book Meterline capacity call
              </a>
            </div>
          ) : lowOrOptimal ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#14171a]">
                  Your stack is already close to optimal
                </p>
                <p className="mt-0.5 text-sm text-[#555b62]">
                  At under $50/mo in savings, switching models now likely costs
                  more engineering time than it saves. Wait for a price drop.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRequestReportAction?.("price_alert")}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#14171a] bg-white px-4 py-2 text-sm font-medium text-[#14171a] transition hover:bg-[#fcfbf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171a]"
              >
                Notify me when prices drop
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[#14171a]">
                  Projected savings: {formatUsd(result.totalMonthlySavings)}/mo
                </p>
                <p className="mt-0.5 text-sm text-[#555b62]">
                  Start with the highest-impact lever below, or save a
                  shareable snapshot for your engineering team.
                </p>
              </div>
              {onRequestReportAction && (
                <button
                  type="button"
                  onClick={() => onRequestReportAction("share")}
                  className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#14171a] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a2f35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171a]"
                >
                  Save report link
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stacked Lever Waterfall Chart */}
      <LeverChart
        levers={result.levers}
        totalMonthlySavings={result.totalMonthlySavings}
        baselineMonthlySpend={result.baselineMonthlySpend}
      />

      {/* Per-Line Evidence & Top-3 Model Comparison */}
      <div className="space-y-4">
        {result.lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-xl border border-[#dcd7ca] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col gap-2 border-b border-[#ece8de] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#14171a]">
                  {line.lineName}
                </h3>
                <p className="mt-0.5 text-sm text-[#555b62]">
                  {line.currentModel.name} ({formatUsd(line.baselineMonthlySpend)}
                  /mo) to{" "}
                  <strong className="font-semibold text-[#14171a]">
                    {line.recommendedModel.name}
                  </strong>
                  {line.routedModel
                    ? ` + ${line.routedModel.name} (easy traffic)`
                    : ""}
                </p>
              </div>
              <div className="text-left sm:text-right tabular-nums">
                <p className="text-lg font-bold text-[#0e6f52]">
                  Save {formatUsd(line.totalMonthlySavings)}/mo
                </p>
                <p className="text-xs text-[#555b62]">
                  {formatUsd(line.afterCommittedMonthlySpend)}/mo after
                  Meterline ({line.savingsPercent}% off)
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#3b4046]">
              {line.reason}
            </p>

            <ModelComparisonTable
              options={line.topOptions}
              recommendedModelId={line.recommendedModel.id}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
