import { NextResponse } from "next/server";
import { saveReport } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { checkIpRateLimit, getClientIp } from "@/lib/rate-limit";
import { CreateReportRequestSchema } from "@/lib/report-schema";

const REPORTS_RATE_LIMIT_PER_HOUR = 10;

function resolveSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  return new URL(request.url).origin;
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkIpRateLimit(
    "reports",
    ip,
    REPORTS_RATE_LIMIT_PER_HOUR
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many report submissions from this IP. Please try again later.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = CreateReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid submission.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const { report, storageMode } = await saveReport(parsed.data);
    const sharePath = `/r/${report.id}`;
    const shareUrl = `${resolveSiteUrl(request)}${sharePath}`;

    const emailOutcome = await sendReportEmail({
      toEmail: parsed.data.email,
      shareUrl,
      report,
      intent: parsed.data.intent,
    });

    return NextResponse.json(
      {
        id: report.id,
        sharePath,
        shareUrl,
        emailSent: emailOutcome.sent,
        storageMode,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to save report. Please try again." },
      { status: 500 }
    );
  }
}
