# Landing Copy (RouteCut by Meterline)

## Hero Section
- **Headline (7 words, ≤10 limit):**
  Cut your LLM bill with deterministic math.
- **Subheadline (20 words, ≤25 limit):**
  Compare published token rates across 7 providers, model downgrades, prompt caching, batching, and routing with zero login required.
- **Primary CTA:**
  Calculate savings
- **Secondary CTA:**
  Extract workloads from plain English

## Social Proof *(Sample / Mocked — Labeled for Assignment)*
> *Note: The quotes below are **mocked placeholder social proof** pending real customer testimonials from Step 6 interviews.*
- *"We cut our support bot bill by 61% in one sprint after RouteCut showed our system prompt wasn't hitting cache."* — **[Sample] Engineering Lead, Seed-stage B2B SaaS**
- *"The first LLM calculator I could actually link to our CTO without explaining a black-box guess."* — **[Sample] Staff Engineer, Developer Tools Startup**

## 5 Frequently Asked Questions (FAQs)

### 1. Does RouteCut use AI to calculate my token costs?
No. All pricing math, model selection, caching, batching, routing, and committed-capacity calculations run in pure, unit-tested TypeScript functions (`src/lib/cost-engine.ts`). We only use an optional LLM call to parse plain-English descriptions into structured form fields for your review.

### 2. How do you avoid double-counting overlapping discounts?
We apply levers strictly in order: (1) downgrade to the cheapest qualifying model, (2) apply *that* model's prompt-cache rates to the repeated prefix share, (3) apply batch discounts only to the async-tolerant request share, (4) route simple traffic only from the *remaining* real-time share, and (5) show Meterline's 20% committed-capacity tier separately at the end.

### 3. Where do your model prices come from?
Every rate is pulled directly from official provider pricing pages (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, Together AI, and Groq) and logged with URLs and verification dates in `PRICING_SOURCES.md`.

### 4. Is my email or company name visible on shareable report links?
No. Public shareable links (`/r/[id]`) and dynamic Open Graph preview images strip your email, company name, role, and spend band before rendering. Only workload parameters and savings figures appear.

### 5. What if my stack is already cheap or close to optimal?
RouteCut tells you honestly not to switch yet. If projected savings are under $50/month or you already run the lowest-cost qualifying model, we recommend waiting and offer a price-drop alert instead of pushing unnecessary engineering work.
