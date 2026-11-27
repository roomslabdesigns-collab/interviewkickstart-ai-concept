import type { Area, Bank, Mcq, RubricItem } from "./bank";

export type Difficulty = 1 | 2 | 3;

/**
 * Adaptive rule: 2 correct answers in a row → one level harder;
 * 2 wrong in a row → one level easier. Streaks reset after a change.
 * `results` is the history of MCQ correctness since the last change.
 */
export function nextDifficulty(current: Difficulty, results: boolean[]): { difficulty: Difficulty; reset: boolean } {
  const last2 = results.slice(-2);
  if (last2.length === 2 && last2.every(Boolean) && current < 3) return { difficulty: (current + 1) as Difficulty, reset: true };
  if (last2.length === 2 && last2.every((r) => !r) && current > 1) return { difficulty: (current - 1) as Difficulty, reset: true };
  return { difficulty: current, reset: false };
}

/** Pick the unasked question in `area` closest to the target difficulty (ties → easier). */
export function pickQuestion(bank: Bank, area: string, difficulty: Difficulty, asked: Set<string>): Mcq | null {
  const pool = bank.questions.filter((q) => q.area === area && !asked.has(q.id));
  if (!pool.length) return null;
  return [...pool].sort((a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty) || a.difficulty - b.difficulty)[0];
}

/** The 15-step plan: 6 MCQ, self-rating, 6 MCQ, self-rating, scenario. */
export type Step = { kind: "mcq"; area: string } | { kind: "self"; index: 0 | 1 } | { kind: "scenario" };

export function buildPlan(bank: Bank): Step[] {
  const areas = bank.areas.map((a) => a.id);
  return [
    ...areas.map((area) => ({ kind: "mcq" as const, area })),
    { kind: "self", index: 0 },
    ...areas.map((area) => ({ kind: "mcq" as const, area })),
    { kind: "self", index: 1 },
    { kind: "scenario" },
  ];
}

/** Deterministic option shuffle so the right answer isn't always in the same slot. */
export function shuffledOptions(q: Mcq): { options: string[]; correct: number } {
  let seed = 0;
  for (const ch of q.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { options: order.map((i) => q.options[i]), correct: order.indexOf(q.a) };
}

export type McqAnswer = { questionId: string; area: string; difficulty: Difficulty; correct: boolean };
export type Answers = {
  mcq: McqAnswer[];
  selfRatings: Record<string, number>; // area → 1..5
  scenarioScore: number | null; // 0..100
};

export type AreaScore = { id: string; name: string; score: number; target: number };

/** Scores answers only. No background, college or age inputs exist. */
export function scoreAreas(bank: Bank, answers: Answers): AreaScore[] {
  return bank.areas.map((area) => {
    const mine = answers.mcq.filter((a) => a.area === area.id);
    const mcq = mine.length ? (mine.reduce((s, a) => s + (a.correct ? 0.55 + 0.15 * a.difficulty : 0), 0) / mine.length) * 100 : 0;
    const rating = answers.selfRatings[area.id];
    const self = rating ? ((rating - 1) / 4) * 100 : mcq;
    let score = 0.75 * mcq + 0.25 * self;
    if (bank.scenario.area === area.id && answers.scenarioScore != null) {
      score = 0.5 * mcq + 0.25 * self + 0.25 * answers.scenarioScore;
    }
    return { id: area.id, name: area.name, score: Math.round(Math.min(100, Math.max(0, score))), target: area.target };
  });
}

/** Strengths: highest score; gaps: largest shortfall vs target. */
export function strengthsAndGaps(scores: AreaScore[]): { strengths: AreaScore[]; gaps: AreaScore[] } {
  const byScore = [...scores].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const strengths = byScore.slice(0, 2);
  const gaps = [...scores]
    .filter((s) => !strengths.includes(s))
    .sort((a, b) => b.target - b.score - (a.target - a.score) || a.score - b.score)
    .slice(0, 3);
  return { strengths, gaps };
}

export function strengthLine(s: AreaScore): string {
  return `${s.name} is a real strength (${s.score}/100). Use it as your anchor in interviews.`;
}

export function gapLine(g: AreaScore): string {
  const diff = Math.max(0, g.target - g.score);
  return diff === 0
    ? `${g.name} is close to the target already; a little practice will lock it in.`
    : `${g.name} is your next growth area: about ${diff} points to reach the role target, very doable in a few focused weeks.`;
}

export type PathBlock = { weeks: string; focus: string; topics: string[] };

export function learningPath(bank: Bank, gaps: AreaScore[], strengths: AreaScore[]): PathBlock[] {
  const area = (id: string): Area => bank.areas.find((a) => a.id === id)!;
  const [g1, g2, g3] = gaps;
  return [
    { weeks: "Weeks 1–4", focus: area(g1.id).name, topics: area(g1.id).topics },
    { weeks: "Weeks 5–8", focus: area(g2.id).name, topics: area(g2.id).topics },
    {
      weeks: "Weeks 9–12",
      focus: `${area(g3.id).name} + a portfolio project`,
      topics: [...area(g3.id).topics.slice(0, 3), `Capstone that shows off your ${strengths[0].name.toLowerCase()}`],
    },
  ];
}

/** Keyword rubric used only in demo mode (no AI). */
export function keywordGrade(rubric: RubricItem[], answer: string): { score: number; criteria: { criterion: string; met: boolean; points: number }[] } {
  const text = answer.toLowerCase();
  const criteria = rubric.map((r) => ({ criterion: r.criterion, points: r.points, met: r.keywords.some((k) => text.includes(k.toLowerCase())) }));
  const total = rubric.reduce((s, r) => s + r.points, 0);
  const got = criteria.reduce((s, c) => s + (c.met ? c.points : 0), 0);
  return { score: Math.round((got / total) * 100), criteria };
}

const BANNED = /\b(not ready|fail|failed|failure|poor|bad)\b/i;
export function isEncouraging(text: string): boolean {
  return !BANNED.test(text);
}
