import { z } from "zod";
import termsRaw from "@/data/written_terms.json";
import callsRaw from "@/data/samples/calls/calls.json";

export const LABELS = ["Matches terms", "Not in terms", "Contradicts terms", "Pressure tactic"] as const;
export type ClaimLabel = (typeof LABELS)[number];
export type Risk = "Low" | "Medium" | "High";

export const ClaimSchema = z.object({
  line: z.number().int().min(0),
  quote: z.string(),
  claim: z.string(),
  label: z.enum(LABELS),
  term_id: z.string().nullable(),
  reason: z.string(),
});
export type Claim = z.infer<typeof ClaimSchema>;

export const AnalysisSchema = z.object({
  claims: z.array(ClaimSchema),
  coaching_tips: z.array(z.string()),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

export type Line = { speaker: string; text: string };
export type Call = { id: string; title: string; lines: Line[] };
export type CallResult = Analysis & { risk: Risk; counts: Record<ClaimLabel, number> };

export const TERMS = z
  .object({ program: z.string(), terms: z.array(z.object({ id: z.string(), term: z.string() })) })
  .parse(termsRaw);

type RawCall = { id: string; title: string; lines: [string, string][]; expected: Analysis };

export const SAMPLE_CALLS: (Call & { expected: Analysis })[] = (callsRaw.calls as unknown as RawCall[]).map((c) => ({
  id: c.id,
  title: c.title,
  lines: c.lines.map(([speaker, text]) => ({ speaker, text })),
  expected: AnalysisSchema.parse(c.expected),
}));
