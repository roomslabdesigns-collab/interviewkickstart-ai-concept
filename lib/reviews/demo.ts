import { checkReply } from "@/lib/ai/guardrails";
import { demoLabelFor } from "./samples";
import { templateReply } from "./replies";
import type { LabelledReview, ReviewInput, ReviewLabel } from "./schema";

/** Attach a reply draft to non-positive reviews; unsafe or missing drafts fall back to a safe template. */
export function withReply(r: ReviewInput, label: ReviewLabel, draft: string | null): LabelledReview {
  let reply: string | null = null;
  if (label.sentiment !== "positive") {
    reply = draft && draft.trim() && checkReply(draft).ok ? draft.trim() : templateReply(label.themes);
  }
  return { ...r, ...label, reply };
}

/** Demo mode (no AI): pre-written labels, only when every review is an unchanged sample. Browser-safe. */
export function demoLabelReviews(reviews: ReviewInput[]): LabelledReview[] | null {
  const labelled = reviews.map((r) => ({ r, label: demoLabelFor(r) }));
  if (!labelled.every((d) => d.label)) return null;
  return labelled.map(({ r, label }) => withReply(r, label!, null));
}
