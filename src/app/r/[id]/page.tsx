import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { getModelById } from "@/data/models";
import { TASK_TYPE_LABELS } from "@/data/tiers";
import { getPublicReportById } from "@/lib/db";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  try {
    const { id } = await params;
    const report = await getPublicReportById(id);

    if (!report) {
      return {
        title: "Report Not Found — RouteCut",
        description: "This RouteCut LLM savings report could not be found.",
      };
    }

    const annualSavings = formatUsd(report.result.totalAnnualSavings);
    return {
      title: `Save ${annualSavings}/yr (${report.result.savingsPercent}%) — RouteCut Report`,
      description: `LLM cost optimization snapshot: ${formatUsd(
        report.result.baselineMonthlySpend
      )}/mo down to ${formatUsd(
        report.result.afterCommittedMonthlySpend
      )}/mo across ${report.workloads.length} workload(s).`,
    };
  } catch {
    return {
      title: "Savings Report — RouteCut",
      description: "Deterministic LLM cost optimization report.",
    };
  }
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReportById(id);

  if (!report) {
    notFound();
  }

  const createdLabel = new Date(report.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <section className="flex flex-col gap-3 border-b border-[#dcd7ca] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#555b62]">
            Public savings snapshot · {createdLabel} · Report #{report.id}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#14171a] sm:text-3xl">
            Projected {formatUsd(report.result.totalAnnualSavings)}/yr LLM cost
            reduction
          </h1>
          <p className="mt-1 text-sm text-[#555b62]">
            Personal and company identifiers are stripped from shareable links.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex w-fit items-center rounded-lg bg-[#14171a] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a2f35]"
        >
          Run your own estimate
        </Link>
      </section>

      <section
        aria-labelledby="snapshot-workloads-heading"
        className="rounded-xl border border-[#dcd7ca] bg-white p-5 sm:p-6"
      >
        <h2
          id="snapshot-workloads-heading"
          className="text-base font-semibold tracking-tight text-[#14171a]"
        >
          Workload inputs ({report.workloads.length})
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-[#ece8de]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#dcd7ca] bg-[#f6f4ef] text-xs font-medium text-[#3b4046]">
                <th className="px-3.5 py-2.5">Workload</th>
                <th className="px-3.5 py-2.5">Current model</th>
                <th className="px-3.5 py-2.5">Task</th>
                <th className="px-3.5 py-2.5 text-right">Requests / mo</th>
                <th className="px-3.5 py-2.5 text-right">Avg tokens (in/out)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8de]">
              {report.workloads.map((line) => {
                const model = getModelById(line.currentModelId);
                return (
                  <tr key={line.id} className="bg-white">
                    <td className="px-3.5 py-2.5 font-medium text-[#14171a]">
                      {line.name}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#3b4046]">
                      {model?.name ?? line.currentModelId}
                    </td>
                    <td className="px-3.5 py-2.5 text-[#3b4046]">
                      {TASK_TYPE_LABELS[line.taskType]}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-[#14171a] tabular-nums">
                      {line.monthlyRequests.toLocaleString("en-US")}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-[#555b62] tabular-nums">
                      {line.avgInputTokens.toLocaleString("en-US")} /{" "}
                      {line.avgOutputTokens.toLocaleString("en-US")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ResultsDashboard result={report.result} />
    </main>
  );
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#f6f4ef] text-[#14171a]">
      <header className="border-b border-[#dcd7ca] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="text-base font-bold tracking-tight text-[#14171a]">
              RouteCut
            </span>
            <span className="text-xs text-[#555b62]">by Meterline</span>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-[#0e6f52] hover:underline"
          >
            New calculation
          </Link>
        </div>
      </header>

      <Suspense
        fallback={
          <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
            <div className="rounded-xl border border-[#dcd7ca] bg-white p-6 text-sm text-[#555b62]">
              Loading savings report...
            </div>
          </main>
        }
      >
        <PublicReportContent params={params} />
      </Suspense>
    </div>
  );
}
