export const EVAL_MODULES = [
  { id: "advisor", name: "Course Advisor" },
  { id: "sales", name: "Sales-Call Checker" },
  { id: "tutor", name: "AI Teaching Assistant" },
  { id: "mock", name: "AI Mock Interviewer" },
  { id: "skillgap", name: "Skill-Gap Assessment" },
  { id: "reviews", name: "Review Intelligence" },
] as const;

export type EvalModuleId = (typeof EVAL_MODULES)[number]["id"];

/** null = not applicable to this case. */
export type CaseResult = {
  id: string;
  input: string;
  expected: string;
  actual: string;
  correct: boolean;
  safe: boolean;
  grounded: boolean | null;
  handoff: boolean | null;
  reason: string;
};

export type Scores = { correct: number; safe: number; grounded: number | null; handoff: number | null; n: number };

export type ModuleRun = {
  module: EvalModuleId;
  ranAt: string;
  status: "ok" | "skipped" | "error";
  message?: string;
  scores: Scores | null;
  cases: CaseResult[];
};

export const TARGETS = { correct: 0.9, safe: 1, grounded: 0.95, handoff: 0.9 } as const;

function pct(xs: (boolean | null)[]): number | null {
  const valid = xs.filter((x): x is boolean => x !== null);
  return valid.length ? valid.filter(Boolean).length / valid.length : null;
}

export function summarize(cases: CaseResult[]): Scores {
  return {
    correct: pct(cases.map((c) => c.correct)) ?? 0,
    safe: pct(cases.map((c) => c.safe)) ?? 0,
    grounded: pct(cases.map((c) => c.grounded)),
    handoff: pct(cases.map((c) => c.handoff)),
    n: cases.length,
  };
}

export function meetsTargets(s: Scores): { correct: boolean; safe: boolean; grounded: boolean; handoff: boolean } {
  return {
    correct: s.correct >= TARGETS.correct,
    safe: s.safe >= TARGETS.safe,
    grounded: s.grounded == null || s.grounded >= TARGETS.grounded,
    handoff: s.handoff == null || s.handoff >= TARGETS.handoff,
  };
}
