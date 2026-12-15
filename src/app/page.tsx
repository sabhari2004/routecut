"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { IntakeBox } from "@/components/IntakeBox";
import {
  DEFAULT_WORKLOAD_LINE,
  WORKLOAD_STORAGE_KEY,
  WorkloadForm,
} from "@/components/WorkloadForm";
import { calculatePortfolioOptimization } from "@/lib/cost-engine";
import type {
  PortfolioOptimizationResult,
  WorkloadLineInput,
} from "@/types/workload";

const STORAGE_EVENT = "routecut:workloads-changed";
const DEFAULT_WORKLOADS: WorkloadLineInput[] = [DEFAULT_WORKLOAD_LINE];

function subscribeWorkloads(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getWorkloadsSnapshot(): string | null {
  try {
    return window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getWorkloadsServerSnapshot(): string | null {
  return null;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

export default function Home() {
  const rawStored = useSyncExternalStore(
    subscribeWorkloads,
    getWorkloadsSnapshot,
    getWorkloadsServerSnapshot
  );

  const workloads = useMemo<WorkloadLineInput[]>(() => {
    if (!rawStored) return DEFAULT_WORKLOADS;
    try {
      const parsed = JSON.parse(rawStored) as WorkloadLineInput[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // Ignore malformed localStorage state and keep default line
    }
    return DEFAULT_WORKLOADS;
  }, [rawStored]);

  const [needsReview, setNeedsReview] = useState(false);
  const [result, setResult] = useState<PortfolioOptimizationResult | null>(
    null
  );

  function persistWorkloads(next: WorkloadLineInput[]) {
    try {
      window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage quota errors
    }
  }

  function handleParsedWorkloads(extracted: WorkloadLineInput[]) {
    persistWorkloads(extracted);
    setNeedsReview(true);
    setResult(null);
    document
      .getElementById("workload-review-section")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  function handleFallbackToManual() {
    document
      .getElementById("workload-review-section")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  function handleCalculate() {
    setNeedsReview(false);
    setResult(calculatePortfolioOptimization(workloads));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
              RC
            </span>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                RouteCut
              </span>
              <span className="ml-2 text-xs font-medium text-slate-500">
                by Meterline
              </span>
            </div>
          </div>
          <span className="text-xs font-medium text-slate-600">
            Deterministic LLM Cost Optimizer
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <section className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Cut your LLM bill without guessing.
          </h1>
          <p className="max-w-2xl text-base text-slate-600">
            Describe your workloads in plain English or enter them directly.
            Review every inferred assumption, then see exact monthly savings
            across model downgrades, caching, batching, routing, and committed
            capacity.
          </p>
        </section>

        <IntakeBox
          onParsedWorkloads={handleParsedWorkloads}
          onFallbackToManual={handleFallbackToManual}
        />

        <WorkloadForm
          workloads={workloads}
          onChangeWorkloads={persistWorkloads}
          onCalculate={handleCalculate}
          needsReview={needsReview}
        />

        {result && (
          <section
            aria-label="Optimization summary preview"
            className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              3. Deterministic Cost Breakdown Preview
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-600">
                  Current Monthly Spend
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatUsd(result.baselineMonthlySpend)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-600">
                  Optimized Monthly Spend
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {formatUsd(result.afterCommittedMonthlySpend)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs font-medium text-emerald-900">
                  Total Annual Savings ({result.savingsPercent}%)
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {formatUsd(result.totalAnnualSavings)}
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
