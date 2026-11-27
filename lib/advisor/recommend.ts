import { getProgram, type Program } from "@/lib/knowledge";
import type { Profile } from "./profile";

export type Recommendation = {
  best: Program;
  /** Which version of the best program fits, when the program has versions. */
  version: string | null;
  alternative: Program;
  whyFits: [string, string];
  notes: string[];
  sources: string[];
};

const VERSION_FOR_ROLE: Partial<Record<Profile["role"], string>> = {
  "Software Engineer": "Software Engineers",
  "Product Manager": "Product Managers",
  "Engineering Manager": "Engineering Managers",
  TPM: "TPMs",
  "Data / ML": "Data Engineers",
};

const LEADERSHIP_OR_PRODUCT = new Set<Profile["role"]>(["Product Manager", "Engineering Manager", "TPM"]);

function pick(profile: Profile): { bestId: string; altId: string } {
  const { role, goal, hours } = profile;

  if (role === "Fresher / Student") {
    return { bestId: "transformative-genai", altId: "interview-prep-lab" };
  }
  if (goal === "Crack MAANG+ interviews") {
    return { bestId: "interview-prep-lab", altId: "genai-agentic-interview-lab" };
  }
  if (goal === "Not sure yet") {
    return { bestId: "genai-agentic-interview-lab", altId: "transformative-genai" };
  }
  if (goal === "Upskill in my current role") {
    if (role === "Career switcher") return { bestId: "transformative-genai", altId: "agentic-ai-career-accelerator" };
    return { bestId: "genai-agentic-interview-lab", altId: "transformative-genai" };
  }
  // Switch into AI roles
  if (role === "Data / ML") {
    return hours === "10+"
      ? { bestId: "flagship-ml", altId: "agentic-ai-career-accelerator" }
      : { bestId: "agentic-ai-career-accelerator", altId: "flagship-ml" };
  }
  if (role === "Software Engineer") return { bestId: "agentic-ai-career-accelerator", altId: "fde-track" };
  if (LEADERSHIP_OR_PRODUCT.has(role)) return { bestId: "genai-agentic-interview-lab", altId: "agentic-ai-career-accelerator" };
  return { bestId: "agentic-ai-career-accelerator", altId: "transformative-genai" }; // Career switcher
}

function goalReason(profile: Profile, best: Program): string {
  switch (profile.goal) {
    case "Switch into AI roles":
      return `You want to switch into AI roles, and ${best.name} focuses on ${best.learn[0].toLowerCase()}.`;
    case "Crack MAANG+ interviews":
      return `You want to crack MAANG+ interviews, and this program is built around MAANG+ interview preparation with 1:1 mock interviews.`;
    case "Upskill in my current role":
      return `You want to upskill in your current role, and this program is live, practical training you can apply at work.`;
    case "Not sure yet":
      return `You're not sure yet, so this broad program is a safe starting point; the free webinar can help you confirm.`;
  }
}

function roleReason(profile: Profile, version: string | null): string {
  if (version) return `As a ${profile.role} with ${profile.experience} years' experience, the ${version} version is tailored to your domain.`;
  if (profile.role === "Fresher / Student") return "As a fresher / student, this is the closest general fit; it doesn't assume a specific job role.";
  if (profile.role === "Career switcher") return `As a career switcher with ${profile.experience} years' experience, this gives you a focused route in.`;
  return `It fits a ${profile.role} with ${profile.experience} years' experience, which matches the working professionals these programs are designed for.`;
}

/** Deterministic, testable recommendation using only knowledge.json. */
export function recommend(profile: Profile): Recommendation {
  const { bestId, altId } = pick(profile);
  const best = getProgram(bestId);
  const alternative = getProgram(altId);

  const roleVersion = VERSION_FOR_ROLE[profile.role];
  const version =
    best.versions.length > 0 ? (roleVersion && best.versions.includes(roleVersion) ? roleVersion : "All") : null;

  const notes: string[] = [];
  if (profile.role === "Fresher / Student" || profile.experience === "0") {
    notes.push(
      "To be honest: most programs are designed for working professionals. This is the closest fit, and the free webinar is the best way to confirm it suits you.",
    );
  }
  if (profile.hours === "under 5") {
    notes.push(
      "Classes are live, so the weekly time needed matters. I don't have the exact hours confirmed; an advisor can tell you before you decide.",
    );
  }
  if (profile.goal === "Not sure yet") {
    notes.push("Since you're still deciding, the free webinar is a no-pressure way to compare options.");
  }

  return {
    best,
    version,
    alternative,
    whyFits: [goalReason(profile, best), roleReason(profile, version)],
    notes,
    sources: ["programs", "company_public_facts"],
  };
}
