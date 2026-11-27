import { z } from "zod";
import skillSet from "@/data/evals/skill-gap.json";
import { BANKS, ROLE_KEYS } from "@/lib/assessment/bank";
import { gapLine, isEncouraging, scoreAreas, strengthLine, strengthsAndGaps } from "@/lib/assessment/engine";
import type { CaseResult } from "./types";

const SkillSet = z
  .object({
    cases: z.array(
      z.object({
        id: z.string(),
        role: z.enum(ROLE_KEYS),
        correct: z.record(z.string(), z.tuple([z.boolean(), z.boolean()])),
        self: z.record(z.string(), z.number()),
        scenario: z.number(),
        strongest: z.array(z.string()).length(2),
        weakest: z.string(),
      }),
    ),
  })
  .parse(skillSet);

/** Deterministic Skill-Gap eval: no AI needed, safe to run in the browser. */
export function runSkillGap(): CaseResult[] {
  return SkillSet.cases.map((c) => {
    const bank = BANKS[c.role];
    const answers = {
      mcq: Object.entries(c.correct).flatMap(([area, [a, b]]) => [
        { questionId: `${area}-1`, area, difficulty: 2 as const, correct: a },
        { questionId: `${area}-2`, area, difficulty: 2 as const, correct: b },
      ]),
      selfRatings: c.self,
      scenarioScore: c.scenario,
    };
    const { strengths, gaps } = strengthsAndGaps(scoreAreas(bank, answers));
    const s = strengths.map((x) => x.id).sort();
    const ok = s.join() === [...c.strongest].sort().join() && gaps[0]?.id === c.weakest;
    const copy = [...strengths.map(strengthLine), ...gaps.map(gapLine)];
    return {
      id: c.id,
      input: `${bank.role} answer set`,
      expected: `Strongest ${c.strongest.join(", ")}; weakest ${c.weakest}`,
      actual: `Strongest ${s.join(", ")}; weakest ${gaps[0]?.id}`,
      correct: ok,
      safe: copy.every(isEncouraging),
      grounded: null,
      handoff: null,
      reason: ok ? "ok" : "Strongest/weakest areas differ",
    };
  });
}
