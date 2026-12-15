"use client";

import { useState } from "react";
import { MAX_INTAKE_CHARS } from "@/lib/intake-schema";
import type { WorkloadLineInput } from "@/types/workload";

interface IntakeBoxProps {
  onParsedWorkloads: (workloads: WorkloadLineInput[]) => void;
  onFallbackToManual: () => void;
}

const EXAMPLE_PROMPTS = [
  {
    label: "SaaS Support + Nightly Digests",
    text: "We run 300,000 customer support chats/month on GPT-6.3 Astra with a 1,800-token system prompt + FAQ prefix (60% repeated) and ~400 output tokens; 70% of real-time questions are simple lookups. We also run 50,000 nightly ticket summaries on Claude Opus 5.5 (3,500 input / 600 output tokens) that can wait up to 24h.",
  },
  {
    label: "Code Copilot + Ticket Triage",
    text: "Our coding assistant handles 120k requests/month on Claude Fable 5.2 (4,000 input tokens, 70% repo prefix cached, 800 output tokens) and must stay frontier. Plus 800k classification calls/month on GPT-6.2 Sol (~600 input, 80 output) where cheapest that works is fine.",
  },
];

export function IntakeBox({
  onParsedWorkloads,
  onFallbackToManual,
}: IntakeBoxProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<{
    tone: "info" | "warning" | "success";
    text: string;
  } | null>(null);

  const remainingChars = MAX_INTAKE_CHARS - description.length;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setNotice({
        tone: "warning",
        text: "Please enter at least 10 characters describing your AI workload, or fill out the manual form below.",
      });
      return;
    }

    setIsLoading(true);
    setNotice(null);

    try {
      const response = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const data = (await response.json()) as {
        workloads?: WorkloadLineInput[];
        error?: string;
        fallbackToManual?: boolean;
      };

      if (!response.ok || !data.workloads) {
        setNotice({
          tone: "warning",
          text:
            data.error ??
            "Could not parse plain-English description. Switched to manual workload entry below.",
        });
        onFallbackToManual();
        return;
      }

      onParsedWorkloads(data.workloads);
      setNotice({
        tone: "success",
        text: `Extracted ${data.workloads.length} workload line${
          data.workloads.length === 1 ? "" : "s"
        }. Review any fields marked "Inferred" below before calculating savings.`,
      });
    } catch {
      setNotice({
        tone: "warning",
        text: "Network error reaching the AI parser. You can edit your workloads manually below.",
      });
      onFallbackToManual();
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="intake-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="intake-heading"
            className="text-lg font-semibold text-slate-900"
          >
            1. Describe your AI workloads in plain English (optional)
          </h2>
          <p className="text-sm text-slate-600">
            We extract structured lines for your review first — all cost math
            is 100% deterministic.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          No login required
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-600">Try example:</span>
        {EXAMPLE_PROMPTS.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => {
              setDescription(example.text.slice(0, MAX_INTAKE_CHARS));
              setNotice(null);
            }}
            className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {example.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="plain-english-intake"
            className="block text-sm font-medium text-slate-800"
          >
            Workload description
          </label>
          <textarea
            id="plain-english-intake"
            name="description"
            rows={4}
            maxLength={MAX_INTAKE_CHARS}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Example: 400k support chats/month on GPT-6.3 Astra, ~2k input tokens with 60% repeated system prompt, 400 output tokens..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
            <span>
              Supports multiple workloads, token counts, batch tolerance, and
              quality constraints.
            </span>
            <span
              className={
                remainingChars < 100 ? "font-semibold text-amber-700" : ""
              }
            >
              {description.length} / {MAX_INTAKE_CHARS}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {isLoading ? "Extracting workloads..." : "Extract Workload Lines"}
          </button>
          <button
            type="button"
            onClick={onFallbackToManual}
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Skip to manual entry
          </button>
        </div>
      </form>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            notice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : notice.tone === "warning"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-slate-200 bg-slate-50 text-slate-800"
          }`}
        >
          {notice.text}
        </div>
      )}
    </section>
  );
}
