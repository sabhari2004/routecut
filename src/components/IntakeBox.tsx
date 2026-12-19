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
    label: "Support chat + nightly summaries",
    text: "We run 300,000 customer support chats/month on GPT-6.3 Astra with a 1,800-token system prompt + FAQ prefix (60% repeated) and ~400 output tokens; 70% of real-time questions are simple lookups. We also run 50,000 nightly ticket summaries on Claude Opus 5.5 (3,500 input / 600 output tokens) that can wait up to 24h.",
  },
  {
    label: "Code copilot + ticket triage",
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
    tone: "warning" | "success";
    text: string;
  } | null>(null);

  const remainingChars = MAX_INTAKE_CHARS - description.length;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setNotice({
        tone: "warning",
        text: "Enter at least 10 characters describing a workload, or edit the table below.",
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
      };

      if (!response.ok || !data.workloads) {
        setNotice({
          tone: "warning",
          text:
            data.error ??
            "Could not parse the description. Use the workload editor below instead.",
        });
        onFallbackToManual();
        return;
      }

      onParsedWorkloads(data.workloads);
      setNotice({
        tone: "success",
        text: `Extracted ${data.workloads.length} workload line${
          data.workloads.length === 1 ? "" : "s"
        }. Check fields marked Inferred before calculating savings.`,
      });
    } catch {
      setNotice({
        tone: "warning",
        text: "Could not reach the parser. Edit your workloads directly in the editor below.",
      });
      onFallbackToManual();
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="intake-heading"
      className="rounded-xl border border-[#dcd7ca] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2
            id="intake-heading"
            className="text-base font-semibold tracking-tight text-[#14171a]"
          >
            Describe your workloads in plain English
          </h2>
          <p className="mt-0.5 text-sm text-[#555b62]">
            Optional AI extraction populates the editor below for review before
            any pricing math runs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#555b62]">Examples:</span>
          {EXAMPLE_PROMPTS.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => {
                setDescription(example.text.slice(0, MAX_INTAKE_CHARS));
                setNotice(null);
              }}
              className="rounded-md border border-[#dcd7ca] bg-[#f6f4ef] px-2.5 py-1 text-xs font-medium text-[#14171a] transition hover:border-[#14171a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171a]"
            >
              {example.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="plain-english-intake" className="sr-only">
            Plain-English workload description
          </label>
          <textarea
            id="plain-english-intake"
            name="description"
            rows={3}
            maxLength={MAX_INTAKE_CHARS}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. 400k support chats/month on GPT-6.3 Astra, 2k input tokens with 60% repeated system prompt, 400 output tokens, and 70% simple lookups."
            className="w-full rounded-lg border border-[#dcd7ca] bg-[#fcfbf8] px-3.5 py-2.5 text-sm text-[#14171a] placeholder:text-[#7a8087] focus:border-[#14171a] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center justify-center rounded-lg bg-[#14171a] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2a2f35] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171a]"
            >
              {isLoading ? "Extracting workloads..." : "Extract workloads"}
            </button>
            <button
              type="button"
              onClick={onFallbackToManual}
              className="inline-flex items-center justify-center rounded-lg border border-[#dcd7ca] bg-white px-3.5 py-2 text-sm font-medium text-[#14171a] transition hover:bg-[#f6f4ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171a]"
            >
              Edit manually
            </button>
          </div>
          <span
            className={`text-xs tabular-nums ${
              remainingChars < 100
                ? "font-semibold text-[#8a4b08]"
                : "text-[#555b62]"
            }`}
          >
            {description.length} / {MAX_INTAKE_CHARS} characters
          </span>
        </div>
      </form>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3.5 rounded-lg border px-3.5 py-2.5 text-sm ${
            notice.tone === "success"
              ? "border-[#b6dfd0] bg-[#e7f3ee] text-[#0c563f]"
              : "border-[#e7cf9e] bg-[#fdf7ea] text-[#6d3b06]"
          }`}
        >
          {notice.text}
        </div>
      )}
    </section>
  );
}
