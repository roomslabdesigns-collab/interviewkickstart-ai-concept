import "server-only";
import { callJson } from "@/lib/ai/json";
import { SALES_SYSTEM } from "@/lib/ai/prompts/sales";
import { aiEnabled } from "@/lib/ai/status";
import { callToText, computeRisk, countLabels } from "./logic";
import { AnalysisSchema, SAMPLE_CALLS, type Analysis, type Call, type CallResult } from "./schema";

function finish(a: Analysis, lineCount: number): CallResult {
  const claims = a.claims.filter((c) => c.line >= 0 && c.line < lineCount);
  return { claims, coaching_tips: a.coaching_tips.slice(0, 2), risk: computeRisk(claims), counts: countLabels(claims) };
}

function sampleMatch(call: Call) {
  return SAMPLE_CALLS.find(
    (s) => s.lines.length === call.lines.length && s.lines.every((l, i) => l.text === call.lines[i].text),
  );
}

export async function analyzeCall(call: Call): Promise<CallResult & { mode: "ai" | "demo" }> {
  if (!aiEnabled()) {
    const s = sampleMatch(call);
    if (s) return { ...finish(s.expected, call.lines.length), mode: "demo" };
  }
  const out = await callJson({
    schema: AnalysisSchema,
    system: SALES_SYSTEM,
    messages: [{ role: "user", content: `TRANSCRIPT:\n${callToText(call)}` }],
    maxTokens: 4000,
  });
  return { ...finish(out, call.lines.length), mode: "ai" };
}
