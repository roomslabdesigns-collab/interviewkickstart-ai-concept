import "server-only";
import { callJson } from "@/lib/ai/json";
import { aiEnabled } from "@/lib/ai/status";
import { GradeSchema, gradeSystem } from "@/lib/ai/prompts/assessment";
import { BANKS, type RoleKey } from "./bank";
import { keywordGrade } from "./engine";

export type GradeResult = {
  score: number;
  criteria: { criterion: string; points: number; met: boolean; note: string }[];
  mode: "ai" | "demo";
};

export async function gradeScenario(role: RoleKey, answer: string): Promise<GradeResult> {
  const bank = BANKS[role];
  const rubric = bank.scenario.rubric;
  if (!aiEnabled()) {
    const k = keywordGrade(rubric, answer);
    return { score: k.score, criteria: k.criteria.map((c) => ({ ...c, note: c.met ? "Covered." : "Worth adding next time." })), mode: "demo" };
  }
  const out = await callJson({
    schema: GradeSchema,
    system: gradeSystem(bank.role, bank.scenario.prompt, rubric),
    messages: [{ role: "user", content: `ANSWER:\n${answer}` }],
    maxTokens: 1500,
  });
  const criteria = rubric.map((r, i) => {
    const c = out.criteria[i];
    return { criterion: r.criterion, points: r.points, met: Boolean(c?.met), note: c?.note ?? "" };
  });
  const total = rubric.reduce((s, r) => s + r.points, 0);
  const score = Math.round((criteria.reduce((s, c) => s + (c.met ? c.points : 0), 0) / total) * 100);
  return { score, criteria, mode: "ai" };
}
