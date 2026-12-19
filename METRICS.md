# Metrics & Instrumentation

## North Star Metric
**Monthly Completed Audits with Verified Savings > $1,000/mo**
*(Why this metric?)* Raw pageviews and even anonymous button clicks can be gamed by curiosity traffic. Tracking completed audits where the deterministic engine identifies >$1,000/mo in real savings measures both **product engagement** and **actual pipeline value** for Meterline's committed-capacity tier.

## 3 Input Metrics
1. **Audit Completion Rate (`audits_calculated / unique_visitors`):** Measures how effectively the plain-English intake (`IntakeBox`) and pre-filled editor get visitors to a real calculation. Target: **≥ 35%**.
2. **Report Save & Share Rate (`reports_saved / audits_calculated`):** Measures trust in the deterministic numbers and willingness to share `/r/[id]` links internally with CTOs or finance leads. Target: **≥ 12%**.
3. **High-Intent CTA Conversion (`committed_call_submitted / high_savings_audits`):** Measures whether teams saving >$1,000/mo trust Meterline enough to request a committed-capacity review. Target: **≥ 10%**.

## Instrumentation Plan
Keep analytics lightweight to protect mobile Lighthouse performance (no heavy third-party session recorders):
- **Server-side events (authoritative, zero ad-blocker loss):**
  - `intake_parse_succeeded` / `intake_parse_fallback` (with `code`: `RATE_LIMITED`, `DAILY_CAP_REACHED`, `API_KEY_MISSING`, `SCHEMA_MISMATCH`, `TIMEOUT`) logged inside `/api/parse-workload`.
  - `report_saved` (with `intent`: `share` | `committed_call` | `price_alert`, `savings_bucket`, `workload_count`, `email_sent`) logged inside `/api/reports` and persisted in the Supabase `reports` table.
- **Privacy-friendly client events (PostHog / Plausible lightweight snippet):**
  - `page_view`, `example_prompt_clicked`, `workload_line_added`, `audit_calculated` (with non-PII `savings_bucket` and `total_monthly_spend_bucket`), `share_link_copied`, `public_report_viewed`.
- **Guardrail metrics:** Daily LLM intake spend vs. `$5.00/day` cap, `/api/parse-workload` p95 latency, and mobile Lighthouse scores (`Perf ≥ 85`, `A11y ≥ 90`, `BP ≥ 90`).

## Pivot Trigger
If, after **500 unique developer visitors** from relevant channels (e.g., HN, Reddit, direct outreach):
- **Audit Completion Rate < 15%**, simplify the intake to a single-line default ("Model + Monthly Spend") and remove optional share sliders from the initial fold.
- **Report Save Rate < 3%** despite >25% completion, the calculator output isn't compelling enough to share—add direct CSV/Markdown export for Slack/Notion and interview 5 drop-off users before investing further in paid acquisition.
