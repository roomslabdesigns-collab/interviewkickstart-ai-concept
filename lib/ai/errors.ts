import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { MissingApiKeyError } from "./client";
import { AiJsonError } from "./json";

/** Shared friendly error mapping for every AI route. */
export function aiErrorResponse(err: unknown): NextResponse {
  if (err instanceof MissingApiKeyError) {
    return NextResponse.json({ error: "The AI isn't connected in this demo (no API key)." }, { status: 503 });
  }
  if (err instanceof AiJsonError) {
    return NextResponse.json({ error: "Sorry, the AI couldn't produce a reliable result. Please try again." }, { status: 502 });
  }
  if (err instanceof Anthropic.RateLimitError) {
    return NextResponse.json({ error: "Lots of requests right now. Please try again in a moment." }, { status: 429 });
  }
  if (err instanceof Anthropic.APIError) {
    console.error("Claude API error", err.status, err.message);
    return NextResponse.json({ error: "The AI service had a problem. Please try again." }, { status: 502 });
  }
  console.error(err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function badRequest(message = "Invalid request.") {
  return NextResponse.json({ error: message }, { status: 400 });
}
