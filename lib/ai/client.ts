import "server-only";
import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export class MissingApiKeyError extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY is not set. Add it to .env.local.");
  }
}

/** Server-only Claude client. The key never reaches the browser. */
export function getClaude(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) throw new MissingApiKeyError();
  client ??= new Anthropic({ maxRetries: 2, timeout: 60_000 });
  return client;
}
