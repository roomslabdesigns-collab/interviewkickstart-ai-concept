import { NextResponse } from "next/server";
import { z } from "zod";
import { SetupSchema, TurnSchema } from "@/lib/interview/config";
import { interviewFeedback, nextFollowup } from "@/lib/interview/run";
import { aiErrorResponse, badRequest, readJson } from "@/lib/ai/errors";

export const maxDuration = 60;

const BodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("followup"), setup: SetupSchema, turns: z.array(TurnSchema).min(1).max(6) }),
  z.object({ action: z.literal("feedback"), setup: SetupSchema, turns: z.array(TurnSchema).min(1).max(6), hintsUsed: z.number().int().min(0).max(10) }),
]);

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest();
  const body = parsed.data;
  try {
    if (body.action === "followup") return NextResponse.json(await nextFollowup(body.setup, body.turns));
    return NextResponse.json(await interviewFeedback(body.setup, body.turns, body.hintsUsed));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
