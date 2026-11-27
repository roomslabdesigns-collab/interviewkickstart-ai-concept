import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeCall } from "@/lib/sales/analyze";
import { aiErrorResponse, badRequest, readJson } from "@/lib/ai/errors";

export const maxDuration = 60;

const BodySchema = z.object({
  call: z.object({
    id: z.string().max(40),
    title: z.string().max(120),
    lines: z.array(z.object({ speaker: z.string().max(40), text: z.string().max(1000) })).min(2).max(200),
  }),
});

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest("Send a transcript with at least 2 lines.");
  try {
    return NextResponse.json(await analyzeCall(parsed.data.call));
  } catch (err) {
    return aiErrorResponse(err);
  }
}
