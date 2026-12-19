# Go-To-Market Plan (RouteCut by Meterline)

## Target Customer (ICP)
RouteCut is built for seed-to-Series B startups, dev-tool teams, and engineering leads spending **$2,000–$50,000/month** on LLM APIs (OpenAI, Anthropic, Google, Mistral, DeepSeek, Together AI, or Groq) who suspect they are overpaying for frontier models on routine traffic but do not want to spend a week building internal spreadsheets to prove it.

## Core Acquisition Loop
Rather than gating a calculator behind a sales call, RouteCut gives away the full deterministic savings audit **with zero login required**. Every completed audit generates a natural sharing loop:
1. **Engineer runs an audit** (via plain-English intake or manual multi-line editor) and immediately sees dollar-by-dollar savings across model downgrades, prompt caching, batching, traffic routing, and Meterline's 20% committed-capacity tier.
2. **Shareable, PII-stripped report links (`/r/[id]`):** Engineers send the link to their CTO or finance lead to justify a migration sprint. Each link carries a dynamic Open Graph card showing headline annual savings (e.g., *"Save $42,000/yr"*) with zero company or email PII, turning Slack and X/LinkedIn shares into qualified inbound traffic.
3. **High-intent conversion split:** Teams saving **>$1,000/month** see a direct CTA to book a Meterline committed-capacity review. Teams saving **<$50/month** or already on optimal models get an honest *"don't switch yet"* recommendation and a price-drop alert signup—building trust that pays off when new models launch.

## Distribution Channels (First 90 Days)
1. **Developer communities & technical posts (Weeks 1–4):** Publish verifiable cost teardowns (e.g., *"Why your support bot pays 8x too much: a deterministic model-tier comparison across 7 providers"*), linking directly to live `/r/[id]` examples with no gate. Post on Hacker News (Show HN), relevant subreddits (`r/LocalLLaMA`, `r/SaaS`, `r/LangChain`), and engineering newsletters.
2. **Programmatic SEO pages (Weeks 3–8):** Ship lightweight comparison pages generated from `src/data/models.ts` and `src/data/tiers.ts` (e.g., *"GPT-6.3 Astra vs. Gemini 4 Carbon cost calculator"*, *"Prompt caching ROI calculator"*), all pointing into the interactive optimizer.
3. **Open pricing transparency & partner referrals (Weeks 6–12):** Keep `PRICING_SOURCES.md` publicly updated after every major provider price change and partner with fractional CTOs, AI consultancies, and FinOps newsletters who can embed or link RouteCut during client audits.

## Messaging Angle
Lead with **verifiable math, not hype**: *"Cut your LLM bill with deterministic math."* Most competing calculators hide behind "book a demo" forms or use opaque LLM guesses. RouteCut proves its numbers down to the token with published URLs, sequential non-double-counting levers, and open unit tests.

## 90-Day Milestones
- **Days 1–30:** Launch free tool, publish 3 technical teardowns, collect first 500 completed audits and 60 email report captures.
- **Days 31–60:** Ship 15 programmatic model-comparison landing pages; convert first 5 committed-capacity design partners.
- **Days 61–90:** Reach 2,000 monthly completed audits, 200+ shareable `/r/[id]` links created, and $15K+ MRR in committed-capacity contracts.
