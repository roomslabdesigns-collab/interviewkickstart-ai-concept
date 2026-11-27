import { z } from "zod";
import raw from "@/data/interview/questions.json";

export const ROLES = ["Product Manager", "AI Product Manager", "Software Engineer (behavioural)", "Engineering Manager"] as const;
export const ROUNDS = ["Product sense", "Metrics / analytical", "AI product design", "Behavioural (STAR)"] as const;
export const LEVELS = ["Entry", "Mid", "Senior"] as const;
export const MODES = ["Text", "Voice"] as const;

export type Round = (typeof ROUNDS)[number];
export type Level = (typeof LEVELS)[number];

export const SetupSchema = z.object({
  role: z.enum(ROLES),
  round: z.enum(ROUNDS),
  level: z.enum(LEVELS),
});
export type Setup = z.infer<typeof SetupSchema>;

export const TurnSchema = z.object({ question: z.string().max(1000), answer: z.string().max(6000) });
export type Turn = z.infer<typeof TurnSchema>;

const QSchema = z.object({ q: z.string(), hint: z.string(), seconds: z.number() });
const RoundSchema = z.object({
  rubric: z.array(z.string()).min(4),
  questions: z.object({ Entry: QSchema, Mid: QSchema, Senior: QSchema }),
  followups: z.array(z.string()).length(3),
});
const Config = z.object({ rounds: z.record(z.enum(ROUNDS), RoundSchema) }).parse(raw);

export function roundConfig(round: Round) {
  return Config.rounds[round];
}

export function mainQuestion(setup: Setup) {
  return roundConfig(setup.round).questions[setup.level];
}

/** Number of follow-ups after the main question. */
export function followupCount(level: Level): number {
  return level === "Senior" ? 3 : 2;
}

export const HINT_PENALTY = 0.5;

export function overallScore(itemScores: number[], hintsUsed: number): number {
  if (!itemScores.length) return 1;
  const avg = itemScores.reduce((s, x) => s + x, 0) / itemScores.length;
  return Math.max(1, Math.round((avg - HINT_PENALTY * hintsUsed) * 10) / 10);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** Feedback must quote the candidate: quote has ≥3 words and appears in their answers. */
export function quoteIsFromAnswers(quote: string, turns: Turn[]): boolean {
  const q = norm(quote);
  if (q.split(" ").length < 3) return false;
  return turns.some((t) => norm(t.answer).includes(q));
}
