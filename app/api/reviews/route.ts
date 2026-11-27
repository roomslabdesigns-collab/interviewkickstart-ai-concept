import { NextResponse } from "next/server";
import { z } from "zod";
import { ReviewInputSchema } from "@/lib/reviews/schema";
import { labelReviews } from "@/lib/reviews/label";
import { aiErrorResponse, badRequest, readJson } from "@/lib/ai/errors";

export const maxDuration = 60;

const BodySchema = z.object({ reviews: z.array(ReviewInputSchema).min(1).max(200) });

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest("Send 1–200 reviews with id, date, source, rating and text.");
  try {
    return NextResponse.json(await labelReviews(parsed.data.reviews));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
