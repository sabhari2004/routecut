import { NextResponse } from "next/server";
import {
  buildWorkloadParserUserPrompt,
  WORKLOAD_PARSER_SYSTEM_PROMPT,
} from "@/lib/intake-prompt";
import {
  IntakeRequestSchema,
  parseIntakeResponseWithFallback,
} from "@/lib/intake-schema";
import {
  checkIpRateLimit,
  estimateParseCallCostUsd,
  getClientIp,
  getDailyLlmSpendStatus,
  recordLlmSpend,
} from "@/lib/rate-limit";

const DEFAULT_PARSE_MODEL = "gpt-6-luna";
const PARSE_RATE_LIMIT_PER_HOUR = 10;
const PARSE_TIMEOUT_MS = 12_000;
const FALLBACK_CALL_COST_USD = 0.002;

interface OpenAIChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkIpRateLimit(
    "parse-workload",
    ip,
    PARSE_RATE_LIMIT_PER_HOUR
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many plain-English parse requests from this IP. You can enter or edit your workloads manually below.",
        fallbackToManual: true,
        code: "RATE_LIMITED",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      }
    );
  }

  const spendStatus = getDailyLlmSpendStatus();
  if (!spendStatus.allowed) {
    return NextResponse.json(
      {
        error: `Daily AI intake budget ($${spendStatus.dailyCapUsd.toFixed(
          2
        )}) has been reached. Switched to manual workload entry.`,
        fallbackToManual: true,
        code: "DAILY_CAP_REACHED",
      },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid request JSON. Please edit your workloads manually below.",
        fallbackToManual: true,
        code: "BAD_REQUEST",
      },
      { status: 400 }
    );
  }

  const parsedInput = IntakeRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0]?.message ?? "Invalid input.";
    return NextResponse.json(
      {
        error: firstIssue,
        fallbackToManual: true,
        code: "VALIDATION_ERROR",
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Plain-English AI parsing is not configured on this server yet. Please enter or adjust your workloads manually below.",
        fallbackToManual: true,
        code: "API_KEY_MISSING",
      },
      { status: 503 }
    );
  }

  const modelId =
    process.env.OPENAI_PARSE_MODEL?.trim() || DEFAULT_PARSE_MODEL;

  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        temperature: 0,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: WORKLOAD_PARSER_SYSTEM_PROMPT },
          {
            role: "user",
            content: buildWorkloadParserUserPrompt(parsedInput.data.description),
          },
        ],
      }),
      signal: AbortSignal.timeout(PARSE_TIMEOUT_MS),
    });

    if (!upstream.ok) {
      recordLlmSpend(FALLBACK_CALL_COST_USD);
      return NextResponse.json(
        {
          error:
            "AI parser is temporarily unavailable. Switched to manual workload entry.",
          fallbackToManual: true,
          code: "UPSTREAM_ERROR",
        },
        { status: 502 }
      );
    }

    const payload = (await upstream.json()) as OpenAIChatResponse;
    const promptTokens = payload.usage?.prompt_tokens ?? 0;
    const completionTokens = payload.usage?.completion_tokens ?? 0;
    const callCostUsd =
      promptTokens > 0 || completionTokens > 0
        ? estimateParseCallCostUsd(modelId, promptTokens, completionTokens)
        : FALLBACK_CALL_COST_USD;

    const updatedSpend = recordLlmSpend(callCostUsd);

    const rawContent = payload.choices?.[0]?.message?.content ?? "";
    const parsedOutcome = parseIntakeResponseWithFallback(rawContent);

    if (!parsedOutcome.ok) {
      return NextResponse.json(
        {
          error: parsedOutcome.error,
          fallbackToManual: true,
          code: "SCHEMA_MISMATCH",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      workloads: parsedOutcome.workloads,
      dailyRemainingUsd: Math.round(updatedSpend.remainingUsd * 10000) / 10000,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    recordLlmSpend(FALLBACK_CALL_COST_USD);

    return NextResponse.json(
      {
        error: isTimeout
          ? "AI parser timed out. Switched to manual workload entry."
          : "Network error reaching AI parser. Switched to manual workload entry.",
        fallbackToManual: true,
        code: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
