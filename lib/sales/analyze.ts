import "server-only";
import { callJson } from "@/lib/ai/json";
import { SALES_SYSTEM } from "@/lib/ai/prompts/sales";
import { aiEnabled } from "@/lib/ai/status";
import { callToText } from "./logic";
import { demoAnalyzeCall, finishAnalysis } from "./demo";
import { AnalysisSchema, type Call, type CallResult } from "./schema";

export async function analyzeCall(call: Call): Promise<CallResult & { mode: "ai" | "demo" }> {
  if (!aiEnabled()) {
    const demo = demoAnalyzeCall(call);
    if (demo) return { ...demo, mode: "demo" };
  }
  const out = await callJson({
    schema: AnalysisSchema,
    system: SALES_SYSTEM,
    messages: [{ role: "user", content: `TRANSCRIPT:\n${callToText(call)}` }],
    maxTokens: 4000,
  });
  return { ...finishAnalysis(out, call.lines.length), mode: "ai" };
}
