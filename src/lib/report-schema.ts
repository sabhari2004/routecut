import { z } from "zod";
import { ParsedWorkloadLineSchema } from "@/lib/intake-schema";
import type {
  PortfolioOptimizationResult,
  WorkloadLineInput,
} from "@/types/workload";

export const MonthlySpendBandSchema = z.enum([
  "under_500",
  "500_2500",
  "2500_10000",
  "over_10000",
]);

export type MonthlySpendBand = z.infer<typeof MonthlySpendBandSchema>;

export const MONTHLY_SPEND_BAND_LABELS: Record<MonthlySpendBand, string> = {
  under_500: "Under $500 / mo",
  "500_2500": "$500 – $2,500 / mo",
  "2500_10000": "$2,500 – $10,000 / mo",
  over_10000: "$10,000+ / mo",
};

export const ReportIntentSchema = z.enum([
  "share",
  "committed_call",
  "price_alert",
]);

export type ReportIntent = z.infer<typeof ReportIntentSchema>;

export const CreateReportRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid work or personal email address.")
    .max(200),
  companyName: z.string().trim().max(100).optional().default(""),
  role: z.string().trim().max(80).optional().default(""),
  monthlySpendBand: MonthlySpendBandSchema.optional(),
  intent: ReportIntentSchema.default("share"),
  workloads: z.array(ParsedWorkloadLineSchema).min(1).max(10),
});

export type CreateReportRequest = z.infer<typeof CreateReportRequestSchema>;

export interface SavedReportRecord {
  id: string;
  createdAt: string;
  email: string;
  companyName: string;
  role: string;
  monthlySpendBand: MonthlySpendBand | null;
  intent: ReportIntent;
  workloads: WorkloadLineInput[];
  result: PortfolioOptimizationResult;
}

/**
 * Public view intentionally strips email, companyName, role, monthlySpendBand,
 * and intent so no PII can leak onto /r/[id] or Open Graph images.
 */
export interface PublicReport {
  id: string;
  createdAt: string;
  workloads: WorkloadLineInput[];
  result: PortfolioOptimizationResult;
}
