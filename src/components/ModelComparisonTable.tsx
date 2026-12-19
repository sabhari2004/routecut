import type { ModelComparisonOption } from "@/types/workload";

interface ModelComparisonTableProps {
  options: ModelComparisonOption[];
  recommendedModelId: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export function ModelComparisonTable({
  options,
  recommendedModelId,
}: ModelComparisonTableProps) {
  if (options.length === 0) return null;

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-[#dcd7ca] bg-white">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[#dcd7ca] bg-[#f6f4ef] text-xs font-medium text-[#3b4046]">
            <th className="px-3.5 py-2.5">Qualifying model</th>
            <th className="px-3.5 py-2.5">Provider</th>
            <th className="px-3.5 py-2.5">Tier</th>
            <th className="px-3.5 py-2.5 text-right">Est. list spend</th>
            <th className="px-3.5 py-2.5 text-right">Monthly savings</th>
            <th className="px-3.5 py-2.5">Trade-offs</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#ece8de]">
          {options.map((opt) => {
            const isRecommended = opt.modelId === recommendedModelId;
            return (
              <tr
                key={opt.modelId}
                className={isRecommended ? "bg-[#e7f3ee]/45" : "bg-white"}
              >
                <td className="px-3.5 py-2.5 font-medium text-[#14171a]">
                  <span>{opt.modelName}</span>
                  {isRecommended && (
                    <span className="ml-2 inline-block rounded bg-[#0e6f52] px-1.5 py-0.5 text-[11px] font-medium text-white">
                      Recommended
                    </span>
                  )}
                </td>
                <td className="px-3.5 py-2.5 text-[#3b4046]">
                  {opt.providerLabel}
                </td>
                <td className="px-3.5 py-2.5 capitalize text-[#3b4046]">
                  {opt.capabilityRating}
                </td>
                <td className="px-3.5 py-2.5 text-right font-medium text-[#14171a] tabular-nums">
                  {formatUsd(opt.estimatedMonthlySpend)}/mo
                </td>
                <td className="px-3.5 py-2.5 text-right font-medium text-[#0e6f52] tabular-nums">
                  {formatUsd(opt.monthlySavingsVsCurrent)}/mo
                </td>
                <td className="px-3.5 py-2.5 text-xs text-[#555b62]">
                  {opt.tradeoffNote}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
