import raw from "@/data/samples/reviews.json";
import type { ReviewInput, ReviewLabel } from "./schema";
import { ReviewLabelSchema } from "./schema";

type SampleReview = ReviewInput & { demo: Omit<ReviewLabel, "id"> };

export const SAMPLE_REVIEWS: SampleReview[] = (raw.reviews as SampleReview[]).map((r) => ({
  ...r,
  demo: ReviewLabelSchema.omit({ id: true }).parse(r.demo),
}));

export function sampleInputs(): ReviewInput[] {
  return SAMPLE_REVIEWS.map(({ id, date, source, rating, text }) => ({ id, date, source, rating, text }));
}

/** Pre-written label for a sample review, if the text is unchanged. */
export function demoLabelFor(review: ReviewInput): ReviewLabel | null {
  const s = SAMPLE_REVIEWS.find((x) => x.id === review.id && x.text === review.text);
  return s ? { id: s.id, ...s.demo } : null;
}
