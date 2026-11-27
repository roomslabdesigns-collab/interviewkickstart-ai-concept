import { z } from "zod";

export const ROLES = [
  "Software Engineer",
  "Product Manager",
  "Data / ML",
  "Engineering Manager",
  "TPM",
  "Fresher / Student",
  "Career switcher",
] as const;
export const EXPERIENCE = ["0", "1–2", "3–5", "6–10", "10+"] as const;
export const GOALS = ["Switch into AI roles", "Crack MAANG+ interviews", "Upskill in my current role", "Not sure yet"] as const;
export const HOURS = ["under 5", "5–10", "10+"] as const;

export const ProfileSchema = z.object({
  role: z.enum(ROLES),
  experience: z.enum(EXPERIENCE),
  goal: z.enum(GOALS),
  hours: z.enum(HOURS),
});

export type Profile = z.infer<typeof ProfileSchema>;
export type PartialProfile = Partial<Profile>;

export type FlowStep = {
  key: keyof Profile;
  label: string;
  question: string;
  options: readonly string[];
};

export const FLOW: FlowStep[] = [
  {
    key: "role",
    label: "Role",
    question: "Hi! I'll help you find the right program in under 2 minutes. What's your current role?",
    options: ROLES,
  },
  { key: "experience", label: "Experience", question: "How many years of experience do you have?", options: EXPERIENCE },
  { key: "goal", label: "Goal", question: "What's your main goal right now?", options: GOALS },
  { key: "hours", label: "Hours per week", question: "How many hours a week can you give to learning?", options: HOURS },
];

export function formatAnswer(key: keyof Profile, value: string): string {
  if (key === "experience") return value === "0" ? "0 years" : `${value} years`;
  if (key === "hours") return `${value} hours / week`;
  return value;
}
