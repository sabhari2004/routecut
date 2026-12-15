"use client";

import { MODEL_CATALOG, PROVIDER_LABELS } from "@/data/models";
import {
  QUALITY_REQUIREMENT_DESCRIPTIONS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/data/tiers";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLineInput,
} from "@/types/workload";

export const WORKLOAD_STORAGE_KEY = "routecut:workloads:v1";

export const DEFAULT_WORKLOAD_LINE: WorkloadLineInput = {
  id: "line-1",
  name: "Customer Support Chat",
  currentModelId: "gpt-6.3-astra",
  taskType: "chat",
  qualityRequirement: "good_enough",
  monthlyRequests: 250_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 450,
  repeatedPrefixShare: 0.6,
  batchTolerantShare: 0.2,
  routingEasyShare: 0.7,
  inferredFields: [],
};

interface WorkloadFormProps {
  workloads: WorkloadLineInput[];
  onChangeWorkloads: (next: WorkloadLineInput[]) => void;
  onCalculate: () => void;
  needsReview: boolean;
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">
      Inferred
    </span>
  );
}

export function WorkloadForm({
  workloads,
  onChangeWorkloads,
  onCalculate,
  needsReview,
}: WorkloadFormProps) {
  function updateField<K extends keyof WorkloadLineInput>(
    index: number,
    field: K,
    value: WorkloadLineInput[K]
  ) {
    const next = workloads.map((line, i) => {
      if (i !== index) return line;
      const remainingInferred = (line.inferredFields ?? []).filter(
        (item) => item !== field
      );
      return {
        ...line,
        [field]: value,
        inferredFields: remainingInferred,
      };
    });
    onChangeWorkloads(next);
  }

  function addWorkloadLine() {
    const nextIndex = workloads.length + 1;
    onChangeWorkloads([
      ...workloads,
      {
        ...DEFAULT_WORKLOAD_LINE,
        id: `line-${Date.now()}-${nextIndex}`,
        name: `Workload #${nextIndex}`,
        inferredFields: [],
      },
    ]);
  }

  function removeWorkloadLine(index: number) {
    if (workloads.length <= 1) return;
    onChangeWorkloads(workloads.filter((_, i) => i !== index));
  }

  function isInferred(line: WorkloadLineInput, field: string): boolean {
    return Boolean(line.inferredFields?.includes(field));
  }

  const groupedModels = MODEL_CATALOG.reduce<Record<string, typeof MODEL_CATALOG>>(
    (acc, model) => {
      const label = PROVIDER_LABELS[model.provider];
      acc[label] = acc[label] ?? [];
      acc[label].push(model);
      return acc;
    },
    {}
  );

  const taskOptions = Object.entries(TASK_TYPE_LABELS) as [TaskType, string][];
  const qualityOptions = Object.entries(QUALITY_REQUIREMENT_LABELS) as [
    QualityRequirement,
    string,
  ][];

  return (
    <section
      id="workload-review-section"
      aria-labelledby="workload-form-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="workload-form-heading"
            className="text-lg font-semibold text-slate-900"
          >
            2. Review &amp; edit workload lines
          </h2>
          <p className="text-sm text-slate-600">
            Verify volumes, model choices, and shares before running the
            deterministic calculator. Changes auto-save locally.
          </p>
        </div>
        <button
          type="button"
          onClick={addWorkloadLine}
          className="inline-flex w-fit items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          + Add workload line
        </button>
      </div>

      {needsReview && (
        <div
          role="note"
          className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          Review fields tagged <strong>Inferred</strong> below, adjust any
          estimates, then click <strong>Calculate Savings</strong>.
        </div>
      )}

      <div className="mt-5 space-y-5">
        {workloads.map((line, index) => (
          <fieldset
            key={line.id}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <legend className="text-sm font-semibold text-slate-900">
                Workload Line {index + 1}
              </legend>
              {workloads.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeWorkloadLine(index)}
                  className="text-xs font-medium text-rose-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                >
                  Remove line
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor={`name-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Workload name
                  <InferredBadge show={isInferred(line, "name")} />
                </label>
                <input
                  id={`name-${line.id}`}
                  type="text"
                  maxLength={80}
                  value={line.name}
                  onChange={(e) => updateField(index, "name", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`model-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Current model
                  <InferredBadge show={isInferred(line, "currentModelId")} />
                </label>
                <select
                  id={`model-${line.id}`}
                  value={line.currentModelId}
                  onChange={(e) =>
                    updateField(index, "currentModelId", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {Object.entries(groupedModels).map(([provider, models]) => (
                    <optgroup key={provider} label={provider}>
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPricePer1M}/${m.outputPricePer1M} per
                          1M)
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`task-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Task type
                  <InferredBadge show={isInferred(line, "taskType")} />
                </label>
                <select
                  id={`task-${line.id}`}
                  value={line.taskType}
                  onChange={(e) =>
                    updateField(index, "taskType", e.target.value as TaskType)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {taskOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`quality-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Quality requirement
                  <InferredBadge
                    show={isInferred(line, "qualityRequirement")}
                  />
                </label>
                <select
                  id={`quality-${line.id}`}
                  value={line.qualityRequirement}
                  onChange={(e) =>
                    updateField(
                      index,
                      "qualityRequirement",
                      e.target.value as QualityRequirement
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {qualityOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-600">
                  {QUALITY_REQUIREMENT_DESCRIPTIONS[line.qualityRequirement]}
                </p>
              </div>

              <div>
                <label
                  htmlFor={`reqs-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Monthly requests
                  <InferredBadge show={isInferred(line, "monthlyRequests")} />
                </label>
                <input
                  id={`reqs-${line.id}`}
                  type="number"
                  min={1}
                  step={1000}
                  value={line.monthlyRequests}
                  onChange={(e) =>
                    updateField(
                      index,
                      "monthlyRequests",
                      Math.max(1, Number(e.target.value) || 0)
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor={`in-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Avg input tok
                    <InferredBadge show={isInferred(line, "avgInputTokens")} />
                  </label>
                  <input
                    id={`in-${line.id}`}
                    type="number"
                    min={1}
                    step={50}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateField(
                        index,
                        "avgInputTokens",
                        Math.max(1, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`out-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Avg output tok
                    <InferredBadge show={isInferred(line, "avgOutputTokens")} />
                  </label>
                  <input
                    id={`out-${line.id}`}
                    type="number"
                    min={1}
                    step={50}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateField(
                        index,
                        "avgOutputTokens",
                        Math.max(1, Number(e.target.value) || 0)
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`prefix-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Repeated prefix share (%)
                  <InferredBadge
                    show={isInferred(line, "repeatedPrefixShare")}
                  />
                </label>
                <input
                  id={`prefix-${line.id}`}
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(line.repeatedPrefixShare * 100)}
                  onChange={(e) =>
                    updateField(
                      index,
                      "repeatedPrefixShare",
                      Math.min(1, Math.max(0, (Number(e.target.value) || 0) / 100))
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`batch-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Batch-tolerant ≤24h (%)
                  <InferredBadge
                    show={isInferred(line, "batchTolerantShare")}
                  />
                </label>
                <input
                  id={`batch-${line.id}`}
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(line.batchTolerantShare * 100)}
                  onChange={(e) =>
                    updateField(
                      index,
                      "batchTolerantShare",
                      Math.min(1, Math.max(0, (Number(e.target.value) || 0) / 100))
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={`route-${line.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Easy real-time traffic (%)
                  <InferredBadge show={isInferred(line, "routingEasyShare")} />
                </label>
                <input
                  id={`route-${line.id}`}
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(line.routingEasyShare * 100)}
                  onChange={(e) =>
                    updateField(
                      index,
                      "routingEasyShare",
                      Math.min(1, Math.max(0, (Number(e.target.value) || 0) / 100))
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          </fieldset>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <p className="text-xs text-slate-600">
          {workloads.length} workload line{workloads.length === 1 ? "" : "s"}{" "}
          ready · Verified pricing as of Dec 15, 2026
        </p>
        <button
          type="button"
          onClick={onCalculate}
          className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          Calculate Savings
        </button>
      </div>
    </section>
  );
}
