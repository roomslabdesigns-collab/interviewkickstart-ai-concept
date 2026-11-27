import { describe, expect, it } from "vitest";
import { BANKS, ROLE_KEYS } from "@/lib/assessment/bank";
import {
  buildPlan,
  gapLine,
  isEncouraging,
  keywordGrade,
  learningPath,
  nextDifficulty,
  pickQuestion,
  scoreAreas,
  shuffledOptions,
  strengthLine,
  strengthsAndGaps,
} from "@/lib/assessment/engine";

describe("nextDifficulty (adaptive rule)", () => {
  it("2 correct in a row → harder", () => expect(nextDifficulty(2, [true, true])).toEqual({ difficulty: 3, reset: true }));
  it("2 wrong in a row → easier", () => expect(nextDifficulty(2, [false, false])).toEqual({ difficulty: 1, reset: true }));
  it("mixed → unchanged", () => expect(nextDifficulty(2, [true, false])).toEqual({ difficulty: 2, reset: false }));
  it("single answer → unchanged", () => expect(nextDifficulty(2, [true])).toEqual({ difficulty: 2, reset: false }));
  it("caps at 3 and floors at 1", () => {
    expect(nextDifficulty(3, [true, true]).difficulty).toBe(3);
    expect(nextDifficulty(1, [false, false]).difficulty).toBe(1);
  });
  it("only looks at the last two", () => expect(nextDifficulty(2, [false, true, true]).difficulty).toBe(3));
});

describe.each(ROLE_KEYS)("bank %s", (key) => {
  const bank = BANKS[key];
  it("has 3 questions per area at difficulties 1-3 and a 15-step plan", () => {
    for (const a of bank.areas) {
      const ds = bank.questions.filter((q) => q.area === a.id).map((q) => q.difficulty).sort();
      expect(ds).toEqual([1, 2, 3]);
    }
    expect(buildPlan(bank)).toHaveLength(15);
  });
  it("shuffle keeps the correct answer", () => {
    for (const q of bank.questions) {
      const s = shuffledOptions(q);
      expect(s.options[s.correct]).toBe(q.options[q.a]);
    }
  });
});

describe("scoring", () => {
  const bank = BANKS["ai-pm"];
  it("picks the closest unasked difficulty", () => {
    const q = pickQuestion(bank, "llm", 3, new Set(["pm-l3"]));
    expect(q?.difficulty).toBe(2);
  });

  it("produces 2 strengths, 3 distinct gaps, a 3-block path and encouraging copy", () => {
    const answers = {
      mcq: bank.areas.flatMap((a, i) => [
        { questionId: `${a.id}-1`, area: a.id, difficulty: 2 as const, correct: i < 2 },
        { questionId: `${a.id}-2`, area: a.id, difficulty: 3 as const, correct: i < 3 },
      ]),
      selfRatings: Object.fromEntries(bank.areas.map((a) => [a.id, 3])),
      scenarioScore: 50,
    };
    const scores = scoreAreas(bank, answers);
    expect(scores.every((s) => s.score >= 0 && s.score <= 100)).toBe(true);
    const { strengths, gaps } = strengthsAndGaps(scores);
    expect(strengths.map((s) => s.id).sort()).toEqual(["metrics", "product"]);
    expect(gaps).toHaveLength(3);
    expect(new Set([...strengths, ...gaps].map((x) => x.id)).size).toBe(5);
    expect(learningPath(bank, gaps, strengths)).toHaveLength(3);
    for (const line of [...strengths.map(strengthLine), ...gaps.map(gapLine)]) expect(isEncouraging(line)).toBe(true);
  });

  it("keyword fallback grades the rubric", () => {
    const g = keywordGrade(bank.scenario.rubric, "Build an eval set with risky price and refund questions, launch only at 100% safe, track leads as the metric and run an A/B test.");
    expect(g.score).toBe(100);
    expect(keywordGrade(bank.scenario.rubric, "I would just ship it").score).toBe(0);
  });
});
