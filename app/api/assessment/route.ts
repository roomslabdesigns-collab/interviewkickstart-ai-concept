import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLE_KEYS } from "@/lib/assessment/bank";
import { gradeScenario } from "@/lib/assessment/grade";
import { aiErrorResponse, badRequest, readJson } from "@/lib/ai/errors";

const BodySchema = z.object({ role: z.enum(ROLE_KEYS), answer: z.string().trim().min(1).max(4000) });

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest("Please write an answer first.");
  try {
    return NextResponse.json(await gradeScenario(parsed.data.role, parsed.data.answer));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
