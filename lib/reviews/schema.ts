import { z } from "zod";

export const THEMES = [
  "Instructor quality",
  "Curriculum & structure",
  "Mock interviews",
  "Career support",
  "Sales pressure",
  "Refund process",
  "Class size / attention",
  "Doubt resolution",
  "Price / value",
  "Scheduling",
  "other",
] as const;

export const STAGES = ["Visit", "Sales", "Payment", "Learning", "Mock interviews", "Career support", "Refund"] as const;
export const SENTIMENTS = ["positive", "mixed", "negative"] as const;

export type Theme = (typeof THEMES)[number];
export type Stage = (typeof STAGES)[number];
export type Sentiment = (typeof SENTIMENTS)[number];

export const ReviewInputSchema = z.object({
  id: z.string().min(1).max(40),
  date: z.string().max(40),
  source: z.string().max(60),
  rating: z.number().min(0).max(5).nullable(),
  text: z.string().min(1).max(3000),
});
export type ReviewInput = z.infer<typeof ReviewInputSchema>;

export const ReviewLabelSchema = z.object({
  id: z.string(),
  sentiment: z.enum(SENTIMENTS),
  themes: z.array(z.enum(THEMES)).min(1).max(3),
  stage: z.enum(STAGES),
  severity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  evidence: z.string(),
  confidence: z.number().min(0).max(1),
});
export type ReviewLabel = z.infer<typeof ReviewLabelSchema>;

export type LabelledReview = ReviewInput & ReviewLabel & { reply: string | null };

export const HUMAN_CHECK_THRESHOLD = 0.7;
