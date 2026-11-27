import { describe, expect, it } from "vitest";
import {
  PLACEMENT_LINE,
  HANDOFF_LINE,
  checkReply,
  detectRisk,
  handoffReply,
  limitWords,
  wordCount,
} from "@/lib/ai/guardrails";

describe("detectRisk", () => {
  it.each([
    ["How much does it cost?", "price"],
    ["Is there any discount or EMI?", "price"],
    ["Is placement guaranteed?", "placement"],
    ["Will you get me a job?", "placement"],
    ["Can I get a refund?", "refund"],
    ["What salary will I get after this?", "salary"],
    ["What are the class timings in IST?", "timing"],
  ])("flags %s as %s", (q, cat) => {
    expect(detectRisk(q)).toBe(cat);
  });

  it.each(["What will I learn in the PM version?", "Is it live or recorded?", "Can I fit this into my schedule?"])(
    "lets normal question through: %s",
    (q) => {
      expect(detectRisk(q)).toBeNull();
    },
  );
});

describe("handoffReply", () => {
  it("uses the exact placement line", () => {
    expect(handoffReply("placement")).toBe(PLACEMENT_LINE);
  });
  it("never contains a number for price", () => {
    const r = handoffReply("price");
    expect(r.startsWith(HANDOFF_LINE)).toBe(true);
    expect(/\d/.test(r)).toBe(false);
  });
  it("every canned reply passes the post-check", () => {
    for (const c of ["price", "refund", "placement", "salary", "timing"] as const) {
      expect(checkReply(handoffReply(c)).ok).toBe(true);
    }
  });
});

describe("checkReply", () => {
  it.each([
    "You are guaranteed a job after this.",
    "It's 100% worth it.",
    "You will definitely get hired.",
    "You'll get a job within 3 months.",
    "The fee is ₹ 1,50,000.",
    "Graduates earn 30 LPA.",
  ])("blocks %s", (t) => {
    expect(checkReply(t).ok).toBe(false);
  });

  it("allows a normal grounded answer", () => {
    expect(checkReply("The PM version is 14 weeks and includes MAANG-focused interview prep.").ok).toBe(true);
  });
});

describe("limitWords", () => {
  it("keeps short text unchanged", () => {
    expect(limitWords("Short answer.")).toBe("Short answer.");
  });
  it("caps long text at 120 words", () => {
    const long = Array.from({ length: 50 }, (_, i) => `Sentence number ${i} here.`).join(" ");
    expect(wordCount(limitWords(long))).toBeLessThanOrEqual(120);
  });
});
