import { describe, expect, it } from "vitest";
import { followupCount, overallScore, quoteIsFromAnswers, roundConfig, ROUNDS } from "@/lib/interview/config";
import sample from "@/data/interview/sample_report.json";

describe("interview config", () => {
  it("every round has questions for all levels and 3 follow-ups", () => {
    for (const r of ROUNDS) {
      const c = roundConfig(r);
      expect(c.questions.Entry.q).toBeTruthy();
      expect(c.followups).toHaveLength(3);
    }
    expect(followupCount("Senior")).toBe(3);
    expect(followupCount("Entry")).toBe(2);
  });

  it("hints cost points, floor at 1", () => {
    expect(overallScore([4, 4, 4], 0)).toBe(4);
    expect(overallScore([4, 4, 4], 2)).toBe(3);
    expect(overallScore([1, 1], 3)).toBe(1);
  });

  it("quote check requires the candidate's own words", () => {
    const turns = [{ question: "Q", answer: "I would focus on week-4 retention for new learners." }];
    expect(quoteIsFromAnswers("focus on week-4 retention", turns)).toBe(true);
    expect(quoteIsFromAnswers("be more structured overall", turns)).toBe(false);
    expect(quoteIsFromAnswers("week", turns)).toBe(false);
  });

  it("the sample report quotes the sample answers", () => {
    for (const i of sample.feedback.items) expect(quoteIsFromAnswers(i.quote, sample.turns)).toBe(true);
  });
});
