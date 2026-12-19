"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { IntakeBox } from "@/components/IntakeBox";
import { LeadCaptureModal } from "@/components/LeadCaptureModal";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import {
  DEFAULT_WORKLOAD_LINE,
  WORKLOAD_STORAGE_KEY,
  WorkloadForm,
} from "@/components/WorkloadForm";
import { calculatePortfolioOptimization } from "@/lib/cost-engine";
import type { ReportIntent } from "@/lib/report-schema";
import type { WorkloadLineInput } from "@/types/workload";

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
  const [hasCalculated, setHasCalculated] = useState(true);
  const [modalIntent, setModalIntent] = useState<ReportIntent | null>(null);

  const result = useMemo(
    () => (hasCalculated ? calculatePortfolioOptimization(workloads) : null),
    [hasCalculated, workloads]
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
    setHasCalculated(false);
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
    setHasCalculated(true);
    requestAnimationFrame(() => {
      document
        .getElementById("results-section")
        ?.scrollIntoView({ behavior: "smooth" });
    });
  }

  return (
    <div className="min-h-screen bg-[#f6f4ef] text-[#14171a]">
      <header className="border-b border-[#dcd7ca] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold tracking-tight text-[#14171a]">
              RouteCut
            </span>
            <span className="text-xs text-[#555b62]">by Meterline</span>
          </div>
          <nav
            aria-label="Primary sections"
            className="flex items-center gap-4 text-sm text-[#3b4046]"
          >
            <a
              href="#workload-review-section"
              className="hover:text-[#14171a] hover:underline"
            >
              Workloads
            </a>
            <a
              href="#results-section"
              className="hover:text-[#14171a] hover:underline"
            >
              Savings
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <section className="space-y-2 border-b border-[#dcd7ca] pb-6">
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-[#14171a] sm:text-4xl">
            Cut your LLM bill with deterministic math.
          </h1>
          <p className="max-w-2xl text-base text-[#555b62]">
            Compare published token rates across 7 providers, model downgrades,
            prompt caching, batching, and traffic routing with no login
            required.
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
          <ResultsDashboard
            result={result}
            onRequestReportAction={(intent) => setModalIntent(intent)}
          />
        )}
      </main>

      {result && modalIntent && (
        <LeadCaptureModal
          open={true}
          intent={modalIntent}
          workloads={workloads}
          totalAnnualSavings={result.totalAnnualSavings}
          onClose={() => setModalIntent(null)}
        />
      )}
    </div>
  );
}
