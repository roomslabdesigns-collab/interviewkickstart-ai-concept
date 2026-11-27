import { NextResponse } from "next/server";
import { z } from "zod";
import { TUTOR_MODES } from "@/lib/ai/prompts/tutor";
import { answerDoubt } from "@/lib/tutor/answer";
import { aiErrorResponse, badRequest, readJson } from "@/lib/ai/errors";

export const maxDuration = 60;

const PassageSchema = z.object({
  id: z.string().max(40),
  kind: z.enum(["upload", "faq"]),
  lesson: z.null(),
  label: z.string().max(120),
  text: z.string().max(4000),
});

const BodySchema = z.object({
  question: z.string().trim().min(1).max(1000),
  mode: z.enum(TUTOR_MODES).default("answer"),
  previousAnswer: z.string().max(3000).nullable().default(null),
  extra: z.array(PassageSchema).max(120).default([]),
});

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest();
  const { question, mode, previousAnswer, extra } = parsed.data;
  try {
    return NextResponse.json(await answerDoubt(question, mode, previousAnswer, extra));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
