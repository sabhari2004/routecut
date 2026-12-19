# Unit Economics (RouteCut -> Meterline)

RouteCut is a free acquisition wedge designed to convert teams spending heavily on LLM APIs into **Meterline committed-capacity customers**. All figures below are planning assumptions clearly separated from verified provider token rates.

## Product Pricing Model (Meterline)
- **RouteCut (Free):** Unlimited deterministic audits, plain-English intake (capped at `$5.00/day` global LLM spend), and shareable `/r/[id]` reports.
- **Meterline Committed Capacity (Paid):** Teams commit to a monthly spend floor (e.g., **$5,000/month** average baseline optimized spend) for a **20% discount** off published list rates. Meterline captures a **10% net margin** on committed throughput (via volume agreements and routing efficiency), yielding **$500/month gross profit per customer** ($6,000/year gross profit; **$60,000/year gross revenue** on pass-through spend, or **$12,000/year platform fee equivalent** if priced at a flat $1,000/mo SaaS/management tier).

To stay conservative, the $1M ARR model below uses **net recognized ARR of $1,000/month ($12,000/year) per paying customer** (SaaS + committed-tier management margin).

## Per-Audit Variable Cost (RouteCut)
- **Plain-English LLM intake (`gpt-6-luna`):** ~800 input tokens ($0.00008) + ~200 output tokens ($0.00010) = **$0.00018 per parse**. Hard-capped at `$5.00/day` (~$150/month max global ceiling).
- **Hosting, DB & email:** Vercel Hobby/Pro + Supabase + Resend stay under **$0.01 per saved report** at early scale.
- **Marginal cost per anonymous audit:** **<$0.001** (deterministic engine runs client-side with zero API cost).

## Conversion Funnel (Per 1,000 Monthly Visitors)
| Stage | Rate | Count |
| :--- | ---: | ---: |
| Unique visitors | 100% | 1,000 |
| Complete an audit (`Calculate savings`) | 35% | 350 |
| Save/email report or book call (`POST /api/reports`) | 12% of audits | 42 |
| Qualified high-savings leads (`>$1,000/mo` savings) | 35% of leads | 14.7 |
| Convert to paying Meterline customer | 10% of qualified | **1.47 customers** |

Effective **visitor-to-paid conversion rate:** `0.147%` (roughly **1 paying customer per 680 visitors**).

## CAC, LTV & Payback
- **Blended CAC (organic + content + light paid):** Assume **$1.50/visitor** blended acquisition cost across content/SEO/community (low) and targeted search ads (higher):
  - `680 visitors × $1.50 = $1,020` **CAC** (plus ~$200 founder/AE call time = **~$1,220 fully loaded CAC**).
- **Gross Margin:** ~80% on software/management revenue -> **$800/month gross profit** per customer.
- **Average Customer Lifespan:** Conservative 24 months (monthly churn ~4.2%) -> **LTV = $19,200** (`$800 × 24`).
- **LTV : CAC Ratio:** `$19,200 / $1,220 ≈ 15.7 : 1`.
- **CAC Payback Period:** `$1,220 / $800 ≈ 1.5 months`.

## Path to $1M ARR
- **Required paying customers:** `$1,000,000 / $12,000 ARR = 84 paying customers` (~7 new net customers/month over 12 months).
- **Required monthly funnel volume (at 1.47 customers / 1,000 visitors):**
  - `~4,800 visitors/month` -> `~1,680 completed audits/month` -> `~202 saved reports/month` -> `~71 qualified >$1,000/mo leads/month` -> **`~7 new customers/month`**.
- **Annual tool operating cost at this scale:** `<$2,500/year` (AI intake capped at $150/mo + modest infra), making RouteCut a highly capital-efficient growth engine.
