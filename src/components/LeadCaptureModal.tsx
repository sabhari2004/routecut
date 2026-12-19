"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  MONTHLY_SPEND_BAND_LABELS,
  type MonthlySpendBand,
  type ReportIntent,
} from "@/lib/report-schema";
import type { WorkloadLineInput } from "@/types/workload";

interface LeadCaptureModalProps {
  open: boolean;
  intent: ReportIntent;
  workloads: WorkloadLineInput[];
  totalAnnualSavings: number;
  onClose: () => void;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

const INTENT_HEADINGS: Record<ReportIntent, { title: string; subtitle: string; submit: string }> = {
  share: {
    title: "Save & email your savings report",
    subtitle:
      "Get a shareable link for your team. Email and company name are never shown on public links.",
    submit: "Create report link",
  },
  committed_call: {
    title: "Book a Meterline committed-capacity review",
    subtitle:
      "Save your workload snapshot and email it to yourself so our team can review your 20% committed tier.",
    submit: "Save & request review",
  },
  price_alert: {
    title: "Get notified when model prices drop",
    subtitle:
      "Save this workload baseline and we will email your snapshot plus alerts when qualifying rates fall.",
    submit: "Save & subscribe",
  },
};

export function LeadCaptureModal({
  open,
  intent,
  workloads,
  totalAnnualSavings,
  onClose,
}: LeadCaptureModalProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<MonthlySpendBand | "">("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    sharePath: string;
    shareUrl: string;
    emailSent: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const copy = INTENT_HEADINGS[intent];

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          monthlySpendBand: monthlySpendBand || undefined,
          intent,
          workloads,
        }),
      });

      const data = (await response.json()) as {
        sharePath?: string;
        shareUrl?: string;
        emailSent?: boolean;
        error?: string;
      };

      if (!response.ok || !data.sharePath || !data.shareUrl) {
        setError(data.error ?? "Could not save report. Please check your email.");
        return;
      }

      setSavedResult({
        sharePath: data.sharePath,
        shareUrl: data.shareUrl,
        emailSent: Boolean(data.emailSent),
      });
    } catch {
      setError("Network error while saving your report. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!savedResult) return;
    try {
      await navigator.clipboard.writeText(savedResult.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171a]/50 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#dcd7ca] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#ece8de] pb-4">
          <div>
            <h2
              id="lead-modal-title"
              className="text-lg font-semibold text-[#14171a]"
            >
              {copy.title}
            </h2>
            <p className="mt-1 text-sm text-[#555b62]">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md px-2 py-1 text-sm font-medium text-[#555b62] hover:bg-[#f6f4ef] hover:text-[#14171a]"
          >
            Close
          </button>
        </div>

        {savedResult ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-[#b6dfd0] bg-[#e7f3ee] p-4 text-sm text-[#0c563f]">
              <p className="font-semibold">
                Report saved ({formatUsd(totalAnnualSavings)}/yr projected)
              </p>
              <p className="mt-1">
                {savedResult.emailSent
                  ? "We emailed a copy to you. Your public share link strips email and company name."
                  : "Public share link ready below (email delivery skipped in this environment)."}
              </p>
            </div>

            <div>
              <label
                htmlFor="shareable-report-url"
                className="block text-xs font-medium text-[#3b4046]"
              >
                Shareable public link (no PII)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="shareable-report-url"
                  type="text"
                  readOnly
                  value={savedResult.shareUrl}
                  className="w-full rounded-md border border-[#cfc9ba] bg-[#fcfbf8] px-3 py-2 text-sm text-[#14171a]"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="shrink-0 rounded-md border border-[#dcd7ca] bg-[#f6f4ef] px-3 py-2 text-sm font-medium text-[#14171a] hover:border-[#14171a]"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#dcd7ca] bg-white px-4 py-2 text-sm font-medium text-[#14171a] hover:bg-[#f6f4ef]"
              >
                Done
              </button>
              <Link
                href={savedResult.sharePath}
                className="rounded-lg bg-[#0e6f52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b5841]"
              >
                Open public report
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="lead-email"
                className="block text-xs font-medium text-[#3b4046]"
              >
                Email address *
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1 w-full rounded-md border border-[#cfc9ba] bg-white px-3 py-2 text-sm text-[#14171a] focus:border-[#14171a] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="lead-company"
                  className="block text-xs font-medium text-[#3b4046]"
                >
                  Company (optional)
                </label>
                <input
                  id="lead-company"
                  type="text"
                  maxLength={100}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Labs"
                  className="mt-1 w-full rounded-md border border-[#cfc9ba] bg-white px-3 py-2 text-sm text-[#14171a] focus:border-[#14171a] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-role"
                  className="block text-xs font-medium text-[#3b4046]"
                >
                  Role (optional)
                </label>
                <input
                  id="lead-role"
                  type="text"
                  maxLength={80}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="CTO / Staff Engineer"
                  className="mt-1 w-full rounded-md border border-[#cfc9ba] bg-white px-3 py-2 text-sm text-[#14171a] focus:border-[#14171a] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="lead-spend-band"
                className="block text-xs font-medium text-[#3b4046]"
              >
                Current monthly LLM spend band (optional)
              </label>
              <select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) =>
                  setMonthlySpendBand(e.target.value as MonthlySpendBand | "")
                }
                className="mt-1 w-full rounded-md border border-[#cfc9ba] bg-white px-3 py-2 text-sm text-[#14171a] focus:border-[#14171a] focus:outline-none"
              >
                <option value="">Prefer not to say</option>
                {(
                  Object.entries(MONTHLY_SPEND_BAND_LABELS) as [
                    MonthlySpendBand,
                    string,
                  ][]
                ).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#e3b2b2] bg-[#fdf1f1] px-3.5 py-2.5 text-sm text-[#8b1e1e]"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#ece8de] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#dcd7ca] bg-white px-4 py-2 text-sm font-medium text-[#14171a] hover:bg-[#f6f4ef]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-[#0e6f52] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0b5841] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Saving report..." : copy.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
