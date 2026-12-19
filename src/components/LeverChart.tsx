import { METERLINE_COMMITTED_DISCOUNT_RATE } from "@/data/models";
import type { LeverSavingsBreakdown } from "@/types/workload";

interface LeverChartProps {
  levers: LeverSavingsBreakdown;
  totalMonthlySavings: number;
  baselineMonthlySpend: number;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export function LeverChart({
  levers,
  totalMonthlySavings,
  baselineMonthlySpend,
}: LeverChartProps) {
  const committedPct = Math.round(METERLINE_COMMITTED_DISCOUNT_RATE * 100);

  const items = [
    {
      key: "modelDowngrade",
      label: "Model downgrade",
      note: "Cheapest model meeting task quality bar",
      amount: levers.modelDowngrade,
      color: "bg-[#14171a]",
      swatch: "bg-[#14171a]",
    },
    {
      key: "promptCaching",
      label: "Prompt caching",
      note: "Target model cache rates on repeated prefix",
      amount: levers.promptCaching,
      color: "bg-[#0e6f52]",
      swatch: "bg-[#0e6f52]",
    },
    {
      key: "batchPricing",
      label: "Batch pricing",
      note: "Async <=24h request share discount",
      amount: levers.batchPricing,
      color: "bg-[#2e8b6d]",
      swatch: "bg-[#2e8b6d]",
    },
    {
      key: "trafficRouting",
      label: "Traffic routing",
      note: "Simple real-time traffic routed to smallest model",
      amount: levers.trafficRouting,
      color: "bg-[#65a78f]",
      swatch: "bg-[#65a78f]",
    },
    {
      key: "committedCapacity",
      label: `Meterline committed (${committedPct}%)`,
      note: "Committed-capacity tier on optimized list spend",
      amount: levers.committedCapacity,
      color: "bg-[#b07d2b]",
      swatch: "bg-[#b07d2b]",
    },
  ];

  const safeDenominator = totalMonthlySavings > 0 ? totalMonthlySavings : 1;

  return (
    <div className="rounded-xl border border-[#dcd7ca] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-[#14171a]">
            Monthly savings by lever
          </h3>
          <p className="mt-0.5 text-sm text-[#555b62]">
            Sequential pipeline prevents double-counting across overlapping
            discounts.
          </p>
        </div>
        <span className="text-sm font-semibold text-[#0e6f52] tabular-nums">
          {formatUsd(totalMonthlySavings)}/mo saved
        </span>
      </div>

      {/* Stacked proportion bar */}
      <div
        role="img"
        aria-label={`Monthly savings breakdown totaling ${formatUsd(
          totalMonthlySavings
        )}`}
        className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-[#efece4]"
      >
        {totalMonthlySavings > 0 &&
          items.map((item) => {
            const widthPct = (item.amount / safeDenominator) * 100;
            if (widthPct <= 0) return null;
            return (
              <div
                key={item.key}
                style={{ width: `${widthPct}%` }}
                className={`${item.color} transition-all`}
                title={`${item.label}: ${formatUsd(item.amount)}/mo`}
              />
            );
          })}
      </div>

      {/* Reconciled tabular ledger */}
      <div className="mt-4 divide-y divide-[#ece8de] border-t border-[#ece8de]">
        {items.map((item) => {
          const shareOfSavings =
            totalMonthlySavings > 0
              ? Math.round((item.amount / totalMonthlySavings) * 100)
              : 0;
          const shareOfBaseline =
            baselineMonthlySpend > 0
              ? Math.round((item.amount / baselineMonthlySpend) * 100)
              : 0;

          return (
            <div
              key={item.key}
              className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
            >
              <div className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${item.swatch}`}
                />
                <div>
                  <span className="font-medium text-[#14171a]">
                    {item.label}
                  </span>
                  <p className="text-xs text-[#555b62]">{item.note}</p>
                </div>
              </div>

              <div className="flex items-baseline gap-4 tabular-nums">
                <span className="text-xs text-[#555b62]">
                  {shareOfBaseline}% of bill · {shareOfSavings}% of savings
                </span>
                <span className="min-w-[84px] text-right font-semibold text-[#14171a]">
                  {formatUsd(item.amount)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
