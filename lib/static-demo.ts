import { detectRisk, handoffReply } from "@/lib/ai/guardrails";
import { BANKS, type RoleKey } from "@/lib/assessment/bank";
import { keywordGrade } from "@/lib/assessment/engine";
import { runSkillGap } from "@/lib/evals/skillgap";
import { summarize, type ModuleRun } from "@/lib/evals/types";
import { roundConfig, type Setup, type Turn } from "@/lib/interview/config";
import type { Passage } from "@/lib/retrieval/course";
import { demoLabelReviews } from "@/lib/reviews/demo";
import type { ReviewInput } from "@/lib/reviews/schema";
import { demoAnalyzeCall } from "@/lib/sales/demo";
import type { Call } from "@/lib/sales/schema";
import { demoTutorAnswer } from "@/lib/tutor/demo";
import type { TutorMode } from "@/lib/ai/prompts/tutor";

const NEEDS_AI = "This needs the AI, which isn't connected in this online demo. Run the full version with an API key to try it.";
const HISTORY_KEY = "static-eval-history";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

function readHistory(): ModuleRun[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as ModuleRun[];
  } catch {
    return [];
  }
}

/** Browser-only stand-in for app/api/** in the static GitHub Pages build (demo mode). */
export async function handleStatic(path: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  let body: Record<string, unknown> = {};
  if (typeof init?.body === "string") {
    try {
      body = JSON.parse(init.body) as Record<string, unknown>;
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
  }

  switch (path) {
    case "/api/status":
      return json({ ai: false });

    case "/api/advisor": {
      const risk = detectRisk(String(body.question ?? ""));
      if (risk) return json({ reply: handoffReply(risk), sources: ["unknown_must_not_answer"], handoff: true, path: "risk-precheck" });
      return json({ error: `${NEEDS_AI} Questions about price, refunds or placement still work.` }, 503);
    }

    case "/api/reviews": {
      const rows = demoLabelReviews((body.reviews as ReviewInput[]) ?? []);
      return rows ? json({ rows, mode: "demo" }) : json({ error: `Your own reviews: ${NEEDS_AI}` }, 503);
    }

    case "/api/sales": {
      const r = demoAnalyzeCall(body.call as Call);
      return r ? json({ ...r, mode: "demo" }) : json({ error: `Pasted transcripts: ${NEEDS_AI}` }, 503);
    }

    case "/api/assessment": {
      const bank = BANKS[body.role as RoleKey];
      if (!bank) return json({ error: "Invalid request." }, 400);
      const k = keywordGrade(bank.scenario.rubric, String(body.answer ?? ""));
      return json({ score: k.score, criteria: k.criteria.map((c) => ({ ...c, note: c.met ? "Covered." : "Worth adding next time." })), mode: "demo" });
    }

    case "/api/interview": {
      if (body.action === "followup") {
        const setup = body.setup as Setup;
        const turns = body.turns as Turn[];
        const list = roundConfig(setup.round).followups;
        return json({ question: list[Math.min(turns.length - 1, list.length - 1)], mode: "demo" });
      }
      return json({ error: `Written feedback: ${NEEDS_AI} Use "View sample report" to see one.` }, 503);
    }

    case "/api/tutor":
      return json(demoTutorAnswer(String(body.question ?? ""), (body.mode as TutorMode) ?? "answer", (body.extra as Passage[]) ?? []));

    case "/api/notes":
      return json({ error: "PDF upload needs the full server version. Upload a .txt or .md file instead." }, 501);

    case "/api/evals": {
      if (method === "GET") return json({ history: readHistory(), ai: false });
      const ranAt = new Date().toISOString();
      if (body.module !== "skillgap") {
        return json({ module: body.module, ranAt, status: "skipped", message: "Needs an API key (evals test the real model).", scores: null, cases: [] });
      }
      const cases = runSkillGap();
      const run: ModuleRun = { module: "skillgap", ranAt, status: "ok", scores: summarize(cases), cases };
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify([...readHistory(), run].slice(-50)));
      } catch {
        /* storage unavailable */
      }
      return json(run);
    }

    default:
      return json({ error: "Not available in the online demo." }, 404);
  }
}
