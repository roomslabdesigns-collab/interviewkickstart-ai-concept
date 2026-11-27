import { z } from "zod";
import { ProfileSchema } from "./profile";

export const AdvisorRequestSchema = z.object({
  question: z.string().trim().min(1).max(1000),
  profile: ProfileSchema.nullable(),
  recommendedProgramId: z.string().nullable(),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(2000) }))
    .max(12)
    .default([]),
});
export type AdvisorRequest = z.infer<typeof AdvisorRequestSchema>;

export type AdvisorResponse = {
  reply: string;
  sources: string[];
  handoff: boolean;
  /** Why the reply was produced this way: "risk-precheck", "model", "postcheck-blocked". */
  path: "risk-precheck" | "model" | "postcheck-blocked";
};
