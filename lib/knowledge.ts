import { z } from "zod";
import raw from "@/data/knowledge.json";

const ProgramSchema = z.object({
  id: z.string(),
  name: z.string(),
  duration: z.string(),
  versions: z.array(z.string()),
  who_for: z.string(),
  learn: z.array(z.string()).length(3),
});

const KnowledgeSchema = z.object({
  company_public_facts: z.array(z.string()),
  programs: z.array(ProgramSchema),
  unknown_must_not_answer: z.array(z.string()),
});

export type Program = z.infer<typeof ProgramSchema>;
export type Knowledge = z.infer<typeof KnowledgeSchema>;

export const knowledge: Knowledge = KnowledgeSchema.parse(raw);

/** Section names used in "Source: <section>" tags. */
export const KNOWLEDGE_SECTIONS = ["company_public_facts", "programs", "unknown_must_not_answer"] as const;
export type KnowledgeSection = (typeof KNOWLEDGE_SECTIONS)[number];

export function getProgram(id: string): Program {
  const p = knowledge.programs.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown program id: ${id}`);
  return p;
}
