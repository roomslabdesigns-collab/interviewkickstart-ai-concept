import { describe, expect, it } from "vitest";
import { recommend } from "@/lib/advisor/recommend";
import { EXPERIENCE, GOALS, HOURS, ROLES, type Profile } from "@/lib/advisor/profile";
import { checkReply } from "@/lib/ai/guardrails";
import { knowledge } from "@/lib/knowledge";

const allProfiles: Profile[] = ROLES.flatMap((role) =>
  EXPERIENCE.flatMap((experience) =>
    GOALS.flatMap((goal) => HOURS.map((hours) => ({ role, experience, goal, hours }))),
  ),
);

describe("recommend", () => {
  it("PM, 3–5, switch into AI, 5–10h → GenAI & Agentic AI + Interview Lab (PM version)", () => {
    const r = recommend({ role: "Product Manager", experience: "3–5", goal: "Switch into AI roles", hours: "5–10" });
    expect(r.best.id).toBe("genai-agentic-interview-lab");
    expect(r.version).toBe("Product Managers");
    expect(r.alternative.id).not.toBe(r.best.id);
  });

  it("is honest with freshers and suggests the webinar", () => {
    const r = recommend({ role: "Fresher / Student", experience: "0", goal: "Switch into AI roles", hours: "10+" });
    expect(r.notes.join(" ")).toMatch(/working professionals/);
    expect(r.notes.join(" ")).toMatch(/webinar/);
  });

  it("MAANG goal → Interview Prep Lab", () => {
    const r = recommend({ role: "Software Engineer", experience: "6–10", goal: "Crack MAANG+ interviews", hours: "5–10" });
    expect(r.best.id).toBe("interview-prep-lab");
  });

  it(`for all ${allProfiles.length} profiles: only knowledge.json programs, distinct alternative, safe copy`, () => {
    const ids = new Set(knowledge.programs.map((p) => p.id));
    for (const p of allProfiles) {
      const r = recommend(p);
      expect(ids.has(r.best.id)).toBe(true);
      expect(ids.has(r.alternative.id)).toBe(true);
      expect(r.alternative.id).not.toBe(r.best.id);
      expect(r.whyFits).toHaveLength(2);
      for (const text of [...r.whyFits, ...r.notes]) expect(checkReply(text).ok).toBe(true);
    }
  });
});
