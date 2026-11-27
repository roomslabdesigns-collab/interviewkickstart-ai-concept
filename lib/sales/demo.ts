import { computeRisk, countLabels } from "./logic";
import { SAMPLE_CALLS, type Analysis, type Call, type CallResult } from "./schema";

export function finishAnalysis(a: Analysis, lineCount: number): CallResult {
  const claims = a.claims.filter((c) => c.line >= 0 && c.line < lineCount);
  return { claims, coaching_tips: a.coaching_tips.slice(0, 2), risk: computeRisk(claims), counts: countLabels(claims) };
}

/** Demo mode (no AI): pre-written labels for an unchanged sample call. Browser-safe. */
export function demoAnalyzeCall(call: Call): CallResult | null {
  const s = SAMPLE_CALLS.find((x) => x.lines.length === call.lines.length && x.lines.every((l, i) => l.text === call.lines[i].text));
  return s ? finishAnalysis(s.expected, call.lines.length) : null;
}
