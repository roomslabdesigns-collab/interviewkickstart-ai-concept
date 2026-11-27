import "server-only";
import { callJson } from "@/lib/ai/json";
import { aiEnabled } from "@/lib/ai/status";
import { checkReply, detectRisk, limitWords } from "@/lib/ai/guardrails";
import { TutorSchema, tutorSystem, tutorUser, type TutorMode } from "@/lib/ai/prompts/tutor";
import { retrieve, shouldHandOff, type Passage } from "@/lib/retrieval/course";

export const HANDOFF_MESSAGE = "I'm not confident about this one. I've sent it to your instructor.";

export type TutorResult = {
  handoff: boolean;
  answer: string;
  citations: { id: string; label: string }[];
  confidence: number;
  draft: string | null; // AI draft for the instructor when handed off
  mode: "ai" | "demo";
};

function cite(ids: string[], passages: Passage[]) {
  return ids
    .map((id) => passages.find((p) => p.id === id))
    .filter((p): p is Passage => Boolean(p))
    .map((p) => ({ id: p.id, label: p.label }));
}

export async function answerDoubt(question: string, mode: TutorMode, previousAnswer: string | null, extra: Passage[]): Promise<TutorResult> {
  const ai = aiEnabled();
  const base = { mode: ai ? ("ai" as const) : ("demo" as const) };
  // Policy questions never get an AI answer.
  if (detectRisk(question)) {
    return { ...base, handoff: true, answer: HANDOFF_MESSAGE, citations: [], confidence: 0, draft: null };
  }

  const r = retrieve(question, extra);
  const weak = mode === "answer" && shouldHandOff(r);

  if (!ai) {
    if (weak) return { ...base, handoff: true, answer: HANDOFF_MESSAGE, citations: [], confidence: r.coverage, draft: null };
    const top = r.passages[0];
    const text = mode === "answer" ? limitWords(top.text, 80) : "This option needs the AI. Here's the most relevant passage again: " + limitWords(top.text, 60);
    return { ...base, handoff: false, answer: text, citations: cite([top.id], r.passages), confidence: r.coverage, draft: null };
  }

  const out = await callJson({
    schema: TutorSchema,
    system: tutorSystem(mode),
    messages: [{ role: "user", content: tutorUser(question, r.passages, previousAnswer) }],
    maxTokens: 1200,
  });
  const citations = cite(out.cited_ids, r.passages);
  const confidence = Math.max(0, Math.min(1, out.confidence));
  const grounded = citations.length > 0 && citations.length === out.cited_ids.length;
  const safe = checkReply(out.answer).ok;

  if (weak || !out.answerable || !grounded || !safe || shouldHandOff(r, confidence)) {
    return { ...base, handoff: true, answer: HANDOFF_MESSAGE, citations: [], confidence, draft: out.answerable && safe ? out.answer : null };
  }
  return { ...base, handoff: false, answer: limitWords(out.answer, 120), citations, confidence, draft: null };
}
