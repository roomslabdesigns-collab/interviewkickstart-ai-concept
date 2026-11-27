import { NextResponse } from "next/server";
import { z } from "zod";
import { runModule } from "@/lib/evals/run";
import { appendHistory, readHistory } from "@/lib/evals/history";
import { EVAL_MODULES } from "@/lib/evals/types";
import { badRequest, readJson } from "@/lib/ai/errors";
import { aiEnabled } from "@/lib/ai/status";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ids = EVAL_MODULES.map((m) => m.id) as [string, ...string[]];
const BodySchema = z.object({ module: z.enum(ids) });

export async function GET() {
  return NextResponse.json({ history: await readHistory(), ai: aiEnabled() });
}

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest();
  const run = await runModule(parsed.data.module as (typeof EVAL_MODULES)[number]["id"]);
  await appendHistory([run]);
  return NextResponse.json(run);
}
