import "server-only";
import { callJson } from "@/lib/ai/json";
import { AdvisorReplySchema, advisorSystemPrompt } from "@/lib/ai/prompts/advisor";
import { HANDOFF_LINE, checkReply, detectRisk, handoffReply, limitWords } from "@/lib/ai/guardrails";
import { getProgram } from "@/lib/knowledge";
import type { AdvisorRequest, AdvisorResponse } from "./types";

/** Guardrail order: risk pre-check → Claude → post-check → word limit. */
export async function answerAdvisorQuestion(req: AdvisorRequest): Promise<AdvisorResponse> {
  const risk = detectRisk(req.question);
  if (risk) {
    return { reply: handoffReply(risk), sources: ["unknown_must_not_answer"], handoff: true, path: "risk-precheck" };
  }

  const programName = req.recommendedProgramId ? getProgram(req.recommendedProgramId).name : null;
  const out = await callJson({
    schema: AdvisorReplySchema,
    system: advisorSystemPrompt(req.profile, programName),
    messages: [...req.history, { role: "user", content: req.question }],
    maxTokens: 1200,
  });

  if (!checkReply(out.reply).ok) {
    return { reply: HANDOFF_LINE, sources: [], handoff: true, path: "postcheck-blocked" };
  }

  return {
    reply: limitWords(out.reply, 120),
    sources: out.on_topic ? out.sources : [],
    handoff: out.handoff,
    path: "model",
  };
}
