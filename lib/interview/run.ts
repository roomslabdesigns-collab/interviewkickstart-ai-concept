import "server-only";
import { callJson, AiJsonError } from "@/lib/ai/json";
import { aiEnabled } from "@/lib/ai/status";
import { checkReply } from "@/lib/ai/guardrails";
import { FeedbackSchema, FollowupSchema, feedbackSystem, feedbackUser, followupSystem, followupUser, type Feedback } from "@/lib/ai/prompts/interview";
import { overallScore, quoteIsFromAnswers, roundConfig, type Setup, type Turn } from "./config";

export async function nextFollowup(setup: Setup, turns: Turn[]): Promise<{ question: string; mode: "ai" | "demo" }> {
  if (!aiEnabled()) {
    const list = roundConfig(setup.round).followups;
    return { question: list[Math.min(turns.length - 1, list.length - 1)], mode: "demo" };
  }
  const out = await callJson({
    schema: FollowupSchema,
    system: followupSystem(setup),
    messages: [{ role: "user", content: followupUser(turns) }],
    maxTokens: 400,
  });
  return { question: out.question.trim(), mode: "ai" };
}

export type FeedbackResult = Feedback & { overall: number; hintsUsed: number };

/** Feedback whose every item quotes the candidate's own words; retried once if not. */
export async function interviewFeedback(setup: Setup, turns: Turn[], hintsUsed: number): Promise<FeedbackResult> {
  const rubric = roundConfig(setup.round).rubric;
  let extra = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const out = await callJson({
      schema: FeedbackSchema,
      system: feedbackSystem(setup),
      messages: [{ role: "user", content: feedbackUser(turns) + extra }],
      maxTokens: 4000,
    });
    const items = rubric.map((name) => out.items.find((i) => i.name.toLowerCase() === name.toLowerCase()));
    const complete = items.every(Boolean);
    const quoted = complete && items.every((i) => quoteIsFromAnswers(i!.quote, turns));
    const safe = items.every((i) => !i || checkReply(`${i.went_well} ${i.improve} ${i.stronger_example}`).ok);
    if (complete && quoted && safe) {
      const final = items.map((i) => i!);
      return { items: final, top3: out.top3.slice(0, 3), overall: overallScore(final.map((i) => i.score), hintsUsed), hintsUsed };
    }
    extra = "\n\n(Previous attempt was rejected: every item needs all rubric names and a quote copied word-for-word from the answers above.)";
  }
  throw new AiJsonError("Feedback did not quote the candidate's answers");
}
