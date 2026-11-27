import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { AdvisorRequestSchema } from "@/lib/advisor/types";
import { answerAdvisorQuestion } from "@/lib/advisor/answer";
import { MissingApiKeyError } from "@/lib/ai/client";
import { AiJsonError } from "@/lib/ai/json";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = AdvisorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    return NextResponse.json(await answerAdvisorQuestion(parsed.data));
  } catch (err) {
    if (err instanceof MissingApiKeyError) {
      return NextResponse.json(
        { error: "The AI isn't connected in this demo yet (no API key). Risky questions like price or placement still work." },
        { status: 503 },
      );
    }
    if (err instanceof AiJsonError) {
      return NextResponse.json({ error: "Sorry, I couldn't form a reliable answer. Please try rephrasing." }, { status: 502 });
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Lots of questions right now. Please try again in a moment." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      return NextResponse.json({ error: "The AI service had a problem. Please try again." }, { status: 502 });
    }
    console.error(err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
