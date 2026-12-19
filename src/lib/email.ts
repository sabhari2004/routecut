import type { PublicReport, ReportIntent } from "@/lib/report-schema";

export interface EmailSendOutcome {
  sent: boolean;
  skippedReason?: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount >= 100 ? 0 : 2,
  }).format(amount);
}

function buildSubject(report: PublicReport, intent: ReportIntent): string {
  const annual = formatUsd(report.result.totalAnnualSavings);
  if (intent === "price_alert") {
    return `RouteCut price-drop alert & report (${annual}/yr potential)`;
  }
  if (intent === "committed_call") {
    return `Your RouteCut savings report (${annual}/yr) + Meterline review`;
  }
  return `Your RouteCut LLM savings report: ${annual}/yr`;
}

export async function sendReportEmail(params: {
  toEmail: string;
  shareUrl: string;
  report: PublicReport;
  intent: ReportIntent;
}): Promise<EmailSendOutcome> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, skippedReason: "RESEND_API_KEY not configured" };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "reports@routecut.dev";

  const { report, shareUrl, toEmail, intent } = params;
  const baseline = formatUsd(report.result.baselineMonthlySpend);
  const optimized = formatUsd(report.result.afterCommittedMonthlySpend);
  const monthlySaved = formatUsd(report.result.totalMonthlySavings);
  const annualSaved = formatUsd(report.result.totalAnnualSavings);

  const linesSummary = report.result.lines
    .map(
      (line) =>
        `<li><strong>${line.lineName}:</strong> ${line.currentModel.name} -> ${
          line.recommendedModel.name
        } (save ${formatUsd(line.totalMonthlySavings)}/mo)</li>`
    )
    .join("");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #14171a; max-width: 560px; margin: 0 auto; padding: 24px;">
      <h1 style="font-size: 20px; margin: 0 0 12px;">Your RouteCut LLM Savings Report</h1>
      <p style="font-size: 14px; color: #3b4046; line-height: 1.5;">
        Current spend: <strong>${baseline}/mo</strong><br />
        Optimized spend (with Meterline 20% committed tier): <strong>${optimized}/mo</strong><br />
        Projected savings: <strong>${monthlySaved}/mo (${annualSaved}/yr)</strong>
      </p>
      <ul style="font-size: 14px; color: #3b4046; padding-left: 18px;">
        ${linesSummary}
      </ul>
      <p style="margin: 24px 0;">
        <a href="${shareUrl}" style="display: inline-block; background: #0e6f52; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 600; font-size: 14px;">
          Open shareable report
        </a>
      </p>
      <p style="font-size: 12px; color: #555b62;">
        Public report links strip your email and company name automatically.
      </p>
    </div>
  `;

  const text = [
    "Your RouteCut LLM Savings Report",
    `Current spend: ${baseline}/mo`,
    `Optimized spend (with Meterline 20% committed tier): ${optimized}/mo`,
    `Projected savings: ${monthlySaved}/mo (${annualSaved}/yr)`,
    `View shareable report: ${shareUrl}`,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: buildSubject(report, intent),
        html,
        text,
      }),
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      return {
        sent: false,
        skippedReason: `Resend returned status ${response.status}`,
      };
    }

    return { sent: true };
  } catch {
    return { sent: false, skippedReason: "Resend request failed" };
  }
}
