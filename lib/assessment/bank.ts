import { z } from "zod";
import aiPm from "@/data/assessment/ai-pm.json";
import aiMl from "@/data/assessment/ai-ml-engineer.json";
import swe from "@/data/assessment/swe-ai.json";
import de from "@/data/assessment/data-engineer.json";

const AreaSchema = z.object({ id: z.string(), name: z.string(), target: z.number(), topics: z.array(z.string()).length(4) });
const McqSchema = z.object({
  id: z.string(),
  area: z.string(),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  q: z.string(),
  options: z.array(z.string()).length(4),
  a: z.number().int().min(0).max(3),
});
const RubricItemSchema = z.object({ criterion: z.string(), points: z.number(), keywords: z.array(z.string()) });
const BankSchema = z.object({
  role: z.string(),
  program_id: z.string(),
  program_version: z.string().nullable(),
  areas: z.array(AreaSchema).length(6),
  questions: z.array(McqSchema),
  self_rating: z.array(z.object({ id: z.string(), prompt: z.string(), areas: z.array(z.string()) })).length(2),
  scenario: z.object({ id: z.string(), area: z.string(), prompt: z.string(), rubric: z.array(RubricItemSchema) }),
});

export type Bank = z.infer<typeof BankSchema>;
export type Mcq = z.infer<typeof McqSchema>;
export type Area = z.infer<typeof AreaSchema>;
export type RubricItem = z.infer<typeof RubricItemSchema>;

export const ROLE_KEYS = ["ai-pm", "ai-ml-engineer", "swe-ai", "data-engineer"] as const;
export type RoleKey = (typeof ROLE_KEYS)[number];

export const BANKS: Record<RoleKey, Bank> = {
  "ai-pm": BankSchema.parse(aiPm),
  "ai-ml-engineer": BankSchema.parse(aiMl),
  "swe-ai": BankSchema.parse(swe),
  "data-engineer": BankSchema.parse(de),
};
