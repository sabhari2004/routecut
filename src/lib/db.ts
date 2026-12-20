import { randomBytes } from "node:crypto";
import { calculatePortfolioOptimization } from "@/lib/cost-engine";
import type {
  CreateReportRequest,
  PublicReport,
  SavedReportRecord,
} from "@/lib/report-schema";
import type { WorkloadLineInput } from "@/types/workload";

/**
 * Supabase table DDL (also stored in supabase/schema.sql):
 * create table if not exists public.reports (
 *   id text primary key,
 *   created_at timestamptz not null default now(),
 *   email text not null,
 *   company_name text not null default '',
 *   role text not null default '',
 *   monthly_spend_band text,
 *   intent text not null default 'share',
 *   workloads jsonb not null,
 *   result jsonb not null
 * );
 */

const REPORT_ID_ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789";

declare global {
  var __routecutMemoryReports: Map<string, SavedReportRecord> | undefined;
}

function getMemoryStore(): Map<string, SavedReportRecord> {
  if (!globalThis.__routecutMemoryReports) {
    globalThis.__routecutMemoryReports = new Map<string, SavedReportRecord>();
  }
  return globalThis.__routecutMemoryReports;
}

function generateReportId(length: number = 10): string {
  const bytes = randomBytes(length);
  let id = "";
  for (let i = 0; i < length; i++) {
    id += REPORT_ID_ALPHABET[bytes[i] % REPORT_ID_ALPHABET.length];
  }
  return id;
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function toPublicReport(record: SavedReportRecord): PublicReport {
  return {
    id: record.id,
    createdAt: record.createdAt,
    workloads: record.workloads,
    result: record.result,
  };
}

export async function saveReport(
  input: CreateReportRequest
): Promise<{ report: PublicReport; storageMode: "supabase" | "memory" }> {
  const normalizedWorkloads: WorkloadLineInput[] = input.workloads.map(
    (item, idx) => ({
      id: `line-${idx + 1}`,
      name: item.name,
      currentModelId: item.currentModelId,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      monthlyRequests: Math.round(item.monthlyRequests),
      avgInputTokens: Math.round(item.avgInputTokens),
      avgOutputTokens: Math.round(item.avgOutputTokens),
      repeatedPrefixShare: item.repeatedPrefixShare,
      batchTolerantShare: item.batchTolerantShare,
      routingEasyShare: item.routingEasyShare,
      inferredFields: item.inferredFields,
    })
  );

  // Re-compute deterministically on the server so savings figures cannot be spoofed.
  const result = calculatePortfolioOptimization(normalizedWorkloads);

  const record: SavedReportRecord = {
    id: generateReportId(10),
    createdAt: new Date().toISOString(),
    email: input.email,
    companyName: input.companyName ?? "",
    role: input.role ?? "",
    monthlySpendBand: input.monthlySpendBand ?? null,
    intent: input.intent ?? "share",
    workloads: normalizedWorkloads,
    result,
  };

  const supabase = getSupabaseConfig();
  if (!supabase) {
    getMemoryStore().set(record.id, record);
    return { report: toPublicReport(record), storageMode: "memory" };
  }

  const response = await fetch(`${supabase.url}/rest/v1/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: supabase.serviceKey,
      Authorization: `Bearer ${supabase.serviceKey}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      id: record.id,
      created_at: record.createdAt,
      email: record.email,
      company_name: record.companyName,
      role: record.role,
      monthly_spend_band: record.monthlySpendBand,
      intent: record.intent,
      workloads: record.workloads,
      result: record.result,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `Supabase insert failed (${response.status}): ${errorBody.slice(0, 200)}`
    );
  }

  return { report: toPublicReport(record), storageMode: "supabase" };
}

interface SupabaseReportRow {
  id: string;
  created_at: string;
  workloads: WorkloadLineInput[];
  result: SavedReportRecord["result"];
}

export async function getPublicReportById(
  id: string
): Promise<PublicReport | null> {
  const cleanId = id.trim();
  if (!/^[a-z0-9]{6,32}$/i.test(cleanId)) {
    return null;
  }

  const supabase = getSupabaseConfig();
  if (!supabase) {
    const localRecord = getMemoryStore().get(cleanId);
    return localRecord ? toPublicReport(localRecord) : null;
  }

  // Select ONLY non-PII columns from Supabase
  const query = new URLSearchParams({
    id: `eq.${cleanId}`,
    select: "id,created_at,workloads,result",
    limit: "1",
  });

  try {
    const response = await fetch(`${supabase.url}/rest/v1/reports?${query}`, {
      method: "GET",
      headers: {
        apikey: supabase.serviceKey,
        Authorization: `Bearer ${supabase.serviceKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      return null;
    }

    const rows = (await response.json()) as SupabaseReportRow[];
    const row = rows[0];
    if (!row) return null;

    return {
      id: row.id,
      createdAt: row.created_at,
      workloads: row.workloads,
      result: row.result,
    };
  } catch {
    return null;
  }
}

export function resetReportStoreForTests(): void {
  getMemoryStore().clear();
}
