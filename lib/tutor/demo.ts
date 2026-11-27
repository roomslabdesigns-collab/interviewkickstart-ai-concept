import { detectRisk, limitWords } from "@/lib/ai/guardrails";
import type { TutorMode } from "@/lib/ai/prompts/tutor";
import { retrieve, shouldHandOff, type Passage } from "@/lib/retrieval/course";
import { HANDOFF_MESSAGE, type TutorResult } from "./constants";

/** Demo-mode tutor (no AI): shows the most relevant cited passage, or hands off. Safe to run in the browser. */
export function demoTutorAnswer(question: string, mode: TutorMode, extra: Passage[]): TutorResult {
  const base = { mode: "demo" as const, draft: null };
  if (detectRisk(question)) return { ...base, handoff: true, answer: HANDOFF_MESSAGE, citations: [], confidence: 0 };
  const r = retrieve(question, extra);
  if (mode === "answer" && shouldHandOff(r)) {
    return { ...base, handoff: true, answer: HANDOFF_MESSAGE, citations: [], confidence: r.coverage };
  }
  const top = r.passages[0];
  if (!top) return { ...base, handoff: true, answer: HANDOFF_MESSAGE, citations: [], confidence: 0 };
  const text =
    mode === "answer" ? limitWords(top.text, 80) : `This option needs the AI. Here's the most relevant passage again: ${limitWords(top.text, 60)}`;
  return { ...base, handoff: false, answer: text, citations: [{ id: top.id, label: top.label }], confidence: r.coverage };
}
