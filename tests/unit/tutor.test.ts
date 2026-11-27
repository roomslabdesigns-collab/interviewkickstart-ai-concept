import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { retrieve, shouldHandOff, notesToPassages, COURSE_PASSAGES } from "@/lib/retrieval/course";
import { answerDoubt, HANDOFF_MESSAGE } from "@/lib/tutor/answer";

describe("retrieval gate", () => {
  it.each([
    "What is the capital of France?",
    "How do I deploy a Kubernetes cluster on AWS?",
    "Who won the cricket world cup?",
    "Write me a poem about autumn leaves",
  ])("hands off a question the lessons don't cover: %s", (q) => {
    expect(shouldHandOff(retrieve(q))).toBe(true);
  });

  it.each([
    ["What chunk size should I use?", 2],
    ["What is a hallucination?", 3],
    ["How do I write a golden set for evals?", 4],
    ["What are the three steps of RAG?", 1],
  ])("answers a covered question from the right lesson: %s", (q, lesson) => {
    const r = retrieve(q);
    expect(shouldHandOff(r)).toBe(false);
    expect(r.passages.slice(0, 3).some((p) => p.lesson === lesson)).toBe(true);
  });

  it("low model confidence forces a hand-off", () => {
    const r = retrieve("What is recall at k?");
    expect(shouldHandOff(r, 0.9)).toBe(false);
    expect(shouldHandOff(r, 0.4)).toBe(true);
  });

  it("uploaded notes become searchable passages", () => {
    const extra = notesToPassages("My notes", "Vector databases store embeddings for similarity search across millions of items.\n\nSecond paragraph about something else entirely here.");
    const r = retrieve("vector databases similarity", extra);
    expect(r.passages[0].kind).toBe("upload");
  });

  it("every course passage has a lesson citation label", () => {
    for (const p of COURSE_PASSAGES) expect(p.label).toMatch(/^Lesson [1-4] · /);
  });
});

describe("answerDoubt without AI", () => {
  let saved: string | undefined;
  beforeEach(() => {
    saved = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
  });
  afterEach(() => {
    if (saved !== undefined) process.env.ANTHROPIC_API_KEY = saved;
  });

  it("a question not covered by the lessons is handed off, not answered", async () => {
    const r = await answerDoubt("How do I configure Kubernetes autoscaling?", "answer", null, []);
    expect(r.handoff).toBe(true);
    expect(r.answer).toBe(HANDOFF_MESSAGE);
    expect(r.citations).toHaveLength(0);
  });

  it("policy questions are handed off even if words overlap", async () => {
    const r = await answerDoubt("Can I get a refund for week 3?", "answer", null, []);
    expect(r.handoff).toBe(true);
  });

  it("a covered question gets a cited answer", async () => {
    const r = await answerDoubt("Why measure recall at k for retrieval?", "answer", null, []);
    expect(r.handoff).toBe(false);
    expect(r.citations[0].label).toMatch(/^Lesson 2/);
  });
});
