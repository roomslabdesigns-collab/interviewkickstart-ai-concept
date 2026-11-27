import "server-only";
import { callJson } from "@/lib/ai/json";
import { MODELS } from "@/lib/ai/models";
import { REVIEWS_SYSTEM, ReviewBatchSchema, reviewsUserMessage } from "@/lib/ai/prompts/reviews";
import { aiEnabled } from "@/lib/ai/status";
import { demoLabelReviews, withReply } from "./demo";
import type { LabelledReview, ReviewInput, ReviewLabel, Theme } from "./schema";

const BATCH_SIZE = 10;

function clamp(label: ReviewLabel): ReviewLabel {
  return {
    ...label,
    themes: label.themes.length ? (label.themes.slice(0, 3) as Theme[]) : ["other"],
    severity: Math.min(3, Math.max(1, Math.round(label.severity))) as 1 | 2 | 3,
    confidence: Math.min(1, Math.max(0, label.confidence)),
  };
}

export type LabelResult = { rows: LabelledReview[]; mode: "ai" | "demo" };

export async function labelReviews(reviews: ReviewInput[]): Promise<LabelResult> {
  if (!aiEnabled()) {
    const demo = demoLabelReviews(reviews);
    if (demo) return { rows: demo, mode: "demo" };
  }

  const batches: ReviewInput[][] = [];
  for (let i = 0; i < reviews.length; i += BATCH_SIZE) batches.push(reviews.slice(i, i + BATCH_SIZE));

  const results = await Promise.all(
    batches.map((batch) =>
      callJson({
        schema: ReviewBatchSchema,
        system: REVIEWS_SYSTEM,
        messages: [{ role: "user", content: reviewsUserMessage(batch) }],
        model: MODELS.cheap,
        maxTokens: 6000,
      }).then((out) => ({ batch, out })),
    ),
  );

  const rows: LabelledReview[] = [];
  for (const { batch, out } of results) {
    for (const r of batch) {
      const l = out.labels.find((x) => x.id === r.id);
      if (!l) {
        rows.push(withReply(r, { id: r.id, sentiment: "mixed", themes: ["other"], stage: "Learning", severity: 1, evidence: "", confidence: 0 }, null));
        continue;
      }
      const label = clamp({ ...l, severity: l.severity as 1 | 2 | 3 });
      rows.push(withReply(r, label, l.reply_draft));
    }
  }
  return { rows, mode: "ai" };
}
