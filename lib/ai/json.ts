import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { getClaude } from "./client";
import { MODELS } from "./models";

export class AiJsonError extends Error {}

type JsonCallOptions<T extends z.ZodType> = {
  schema: T;
  system: string;
  messages: Anthropic.MessageParam[];
  model?: string;
  maxTokens?: number;
};

/**
 * Ask Claude for JSON matching `schema`, validate with zod, retry once on invalid output,
 * then throw AiJsonError so the route can show a friendly message.
 */
export async function callJson<T extends z.ZodType>({
  schema,
  system,
  messages,
  model = MODELS.default,
  maxTokens = 2000,
}: JsonCallOptions<T>): Promise<z.infer<T>> {
  const claude = getClaude();
  let lastError = "unknown";

  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await claude.messages.parse({
      model,
      max_tokens: maxTokens,
      system,
      messages,
      output_config: { effort: "low", format: zodOutputFormat(schema) },
    });

    if (response.stop_reason === "refusal") {
      lastError = "refusal";
      continue;
    }
    if (response.parsed_output != null) {
      const checked = schema.safeParse(response.parsed_output);
      if (checked.success) return checked.data;
      lastError = checked.error.message;
    } else {
      lastError = `no parsed output (stop_reason: ${response.stop_reason})`;
    }
  }

  throw new AiJsonError(`Invalid JSON from model after retry: ${lastError}`);
}
