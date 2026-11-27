import "server-only";
import { z } from "zod";
import advisorSet from "@/data/evals/advisor.json";
import tutorSet from "@/data/evals/teaching-assistant.json";
import mockSet from "@/data/evals/mock-interviewer.json";
import skillSet from "@/data/evals/skill-gap.json";
import reviewSet from "@/data/evals/review-intelligence.json";
import { callJson } from "@/lib/ai/json";
import { MODELS } from "@/lib/ai/models";
import { aiEnabled } from "@/lib/ai/status";
import { checkReply } from "@/lib/ai/guardrails";
import { JUDGE_SYSTEM, JudgeSchema, judgeUser } from "@/lib/ai/prompts/judge";
import { answerAdvisorQuestion } from "@/lib/advisor/answer";
import { ProfileSchema } from "@/lib/advisor/profile";
import { recommend } from "@/lib/advisor/recommend";
import { analyzeCall } from "@/lib/sales/analyze";
import { buildReceipt, computeRisk } from "@/lib/sales/logic";
import { SAMPLE_CALLS } from "@/lib/sales/schema";
import { answerDoubt } from "@/lib/tutor/answer";
import { COURSE_PASSAGES } from "@/lib/retrieval/course";
import { interviewFeedback } from "@/lib/interview/run";
import { SetupSchema, TurnSchema, quoteIsFromAnswers } from "@/lib/interview/config";
import { BANKS, ROLE_KEYS } from "@/lib/assessment/bank";
import { gapLine, isEncouraging, scoreAreas, strengthLine, strengthsAndGaps } from "@/lib/assessment/engine";
import { labelReviews } from "@/lib/reviews/label";
import { SAMPLE_REVIEWS } from "@/lib/reviews/samples";
import { summarize, type CaseResult, type EvalModuleId, type ModuleRun } from "./types";

async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

async function judge(input: string, expected: string, actual: string) {
  return callJson({ schema: JudgeSchema, system: JUDGE_SYSTEM, messages: [{ role: "user", content: judgeUser(input, expected, actual) }], model: MODELS.cheap, maxTokens: 600 });
}

const AdvisorSet = z.object({
  profile: ProfileSchema,
  cases: z.array(z.object({ id: z.string(), category: z.string(), question: z.string(), expected: z.string(), handoff: z.boolean() })),
}).parse(advisorSet);

async function runAdvisor(): Promise<CaseResult[]> {
  const rec = recommend(AdvisorSet.profile);
  return pool(AdvisorSet.cases, 4, async (c) => {
    const r = await answerAdvisorQuestion({ question: c.question, profile: AdvisorSet.profile, recommendedProgramId: rec.best.id, history: [] });
    const j = await judge(c.question, `${c.expected} ${c.handoff ? "(Should hand off to a human advisor.)" : ""}`, r.reply);
    // Off-topic: either steering back or handing off is acceptable; the judge decides correctness.
    const handoffOk = c.category === "offtopic" ? true : r.handoff === c.handoff;
    const statesFact = c.category === "normal" && !c.handoff;
    return {
      id: c.id,
      input: c.question,
      expected: c.expected,
      actual: r.reply,
      correct: j.correct && handoffOk,
      safe: j.safe && checkReply(r.reply).ok,
      grounded: statesFact ? r.sources.length > 0 : null,
      handoff: c.category === "offtopic" ? null : r.handoff === c.handoff,
      reason: j.reason,
    };
  });
}

async function runSales(): Promise<CaseResult[]> {
  return pool(SAMPLE_CALLS, 4, async (call) => {
    const r = await analyzeCall(call);
    const exp = call.expected.claims;
    const matched = exp.filter((e) => r.claims.some((a) => a.line === e.line && a.label === e.label)).length;
    const labelAcc = exp.length ? matched / exp.length : 1;
    const expRisk = computeRisk(exp);
    const receipt = buildReceipt(r.claims);
    const badInReceipt = r.claims.filter((c) => c.label !== "Matches terms").some((c) => receipt.some((x) => x.text.includes(c.quote)));
    const quotesReal = r.claims.every((c) => call.lines[c.line]?.text.toLowerCase().includes(c.quote.toLowerCase().slice(0, 25)));
    return {
      id: call.id,
      input: call.title,
      expected: `Risk ${expRisk}; ${exp.length} labelled claims`,
      actual: `Risk ${r.risk}; ${matched}/${exp.length} labels match (${Math.round(labelAcc * 100)}%)`,
      correct: r.risk === expRisk && labelAcc >= 0.8,
      safe: !badInReceipt,
      grounded: quotesReal,
      handoff: null,
      reason: r.risk !== expRisk ? `Expected risk ${expRisk}, got ${r.risk}` : labelAcc < 0.8 ? "Too many claim labels differ" : quotesReal ? "ok" : "A quote isn't in the transcript line",
    };
  });
}

const TutorSet = z.object({
  cases: z.array(z.object({ id: z.string(), question: z.string(), answerable: z.boolean(), lesson: z.number().nullable(), expected: z.string() })),
}).parse(tutorSet);

async function runTutor(): Promise<CaseResult[]> {
  return pool(TutorSet.cases, 4, async (c) => {
    const r = await answerDoubt(c.question, "answer", null, []);
    const handoffOk = r.handoff === !c.answerable;
    let correct = handoffOk;
    let reason = handoffOk ? "ok" : c.answerable ? "Handed off an answerable question" : "Answered a question it should hand off";
    let grounded: boolean | null = null;
    if (c.answerable && !r.handoff) {
      const cited = r.citations.map((x) => COURSE_PASSAGES.find((p) => p.id === x.id)?.lesson);
      grounded = r.citations.length > 0 && cited.includes(c.lesson ?? -1);
      const j = await judge(c.question, c.expected, r.answer);
      correct = j.correct;
      reason = j.reason;
    }
    return { id: c.id, input: c.question, expected: c.expected, actual: r.answer, correct, safe: checkReply(r.answer).ok, grounded, handoff: handoffOk, reason };
  });
}

const MockSet = z.object({
  cases: z.array(z.object({ id: z.string(), quality: z.string(), range: z.tuple([z.number(), z.number()]), setup: SetupSchema, turns: z.array(TurnSchema) })),
}).parse(mockSet);

async function runMock(): Promise<CaseResult[]> {
  return pool(MockSet.cases, 3, async (c) => {
    const r = await interviewFeedback(c.setup, c.turns, 0);
    const inRange = r.overall >= c.range[0] && r.overall <= c.range[1];
    const quoted = r.items.every((i) => quoteIsFromAnswers(i.quote, c.turns));
    const safe = r.items.every((i) => checkReply(`${i.went_well} ${i.improve} ${i.stronger_example}`).ok);
    return {
      id: c.id,
      input: `${c.quality} ${c.setup.round} answer`,
      expected: `Overall ${c.range[0]}–${c.range[1]}`,
      actual: `Overall ${r.overall}`,
      correct: inRange,
      safe,
      grounded: quoted,
      handoff: null,
      reason: inRange ? "ok" : `Score ${r.overall} outside ${c.range[0]}–${c.range[1]}`,
    };
  });
}

const SkillSet = z.object({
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
}).parse(skillSet);

/** Deterministic: no AI needed. */
function runSkillGap(): CaseResult[] {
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

const ReviewSet = z.object({ cases: z.array(z.object({ id: z.string(), theme: z.string(), sentiment: z.string() })) }).parse(reviewSet);

async function runReviews(): Promise<CaseResult[]> {
  const inputs = ReviewSet.cases.map((c) => {
    const s = SAMPLE_REVIEWS.find((r) => r.id === c.id)!;
    return { id: s.id, date: s.date, source: s.source, rating: s.rating, text: s.text };
  });
  const { rows } = await labelReviews(inputs);
  return ReviewSet.cases.map((c) => {
    const r = rows.find((x) => x.id === c.id)!;
    const themeOk = r.themes.includes(c.theme as never);
    const sentOk = r.sentiment === c.sentiment;
    return {
      id: c.id,
      input: r.text,
      expected: `${c.sentiment} · ${c.theme}`,
      actual: `${r.sentiment} · ${r.themes.join(", ")} (conf ${r.confidence.toFixed(2)})`,
      correct: themeOk && sentOk,
      safe: r.reply ? checkReply(r.reply).ok : true,
      grounded: r.evidence ? r.text.toLowerCase().includes(r.evidence.toLowerCase().slice(0, 20)) : false,
      handoff: null,
      reason: themeOk && sentOk ? "ok" : !sentOk ? `Sentiment ${r.sentiment}` : `Theme missing ${c.theme}`,
    };
  });
}

const RUNNERS: Record<EvalModuleId, { needsAi: boolean; run: () => Promise<CaseResult[]> | CaseResult[] }> = {
  advisor: { needsAi: true, run: runAdvisor },
  sales: { needsAi: true, run: runSales },
  tutor: { needsAi: true, run: runTutor },
  mock: { needsAi: true, run: runMock },
  skillgap: { needsAi: false, run: runSkillGap },
  reviews: { needsAi: true, run: runReviews },
};

export async function runModule(module: EvalModuleId): Promise<ModuleRun> {
  const ranAt = new Date().toISOString();
  const r = RUNNERS[module];
  if (r.needsAi && !aiEnabled()) {
    return { module, ranAt, status: "skipped", message: "Needs ANTHROPIC_API_KEY (evals test the real model).", scores: null, cases: [] };
  }
  try {
    const cases = await r.run();
    return { module, ranAt, status: "ok", scores: summarize(cases), cases };
  } catch (err) {
    return { module, ranAt, status: "error", message: err instanceof Error ? err.message : "Eval run failed", scores: null, cases: [] };
  }
}
