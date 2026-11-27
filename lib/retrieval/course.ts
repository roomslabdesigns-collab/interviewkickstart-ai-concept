import MiniSearch from "minisearch";
import { z } from "zod";
import raw from "@/data/samples/course/week3.json";

export type PassageKind = "notes" | "transcript" | "upload" | "faq";
export type Passage = { id: string; kind: PassageKind; lesson: number | null; label: string; text: string };

const CourseSchema = z.object({
  title: z.string(),
  lessons: z.array(
    z.object({
      n: z.number(),
      title: z.string(),
      paragraphs: z.array(z.string()),
      transcript: z.array(z.tuple([z.string(), z.string()])),
    }),
  ),
});
export const COURSE = CourseSchema.parse(raw);

export const COURSE_PASSAGES: Passage[] = COURSE.lessons.flatMap((l) => [
  ...l.paragraphs.map((text, i) => ({
    id: `L${l.n}-P${i + 1}`,
    kind: "notes" as const,
    lesson: l.n,
    label: `Lesson ${l.n} · Notes ¶${i + 1}`,
    text,
  })),
  ...l.transcript.map(([ts, text]) => ({
    id: `L${l.n}-T${ts.replace(":", "")}`,
    kind: "transcript" as const,
    lesson: l.n,
    label: `Lesson ${l.n} · ${ts}`,
    text,
  })),
]);

const STOPWORDS = new Set(
  "a about an and any are as at be been but by can could do does doing for from how i if in into is it its me my of on or our should so tell than that the their them then there these they this to us was we what when where which who why will with would you your explain please mean means difference between vs give example".split(
    " ",
  ),
);

export function contentTerms(text: string): string[] {
  return [
    ...new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/[\s-]+/)
        .filter((t) => t.length > 2 && !STOPWORDS.has(t)),
    ),
  ];
}

export type Retrieval = { passages: Passage[]; coverage: number; matchedTerms: string[]; queryTerms: string[] };

/** BM25 keyword search (MiniSearch) over course passages plus any uploaded notes / approved FAQ. */
export function retrieve(question: string, extra: Passage[] = [], k = 5): Retrieval {
  const docs = [...COURSE_PASSAGES, ...extra];
  const ms = new MiniSearch<Passage>({
    fields: ["text", "label"],
    storeFields: ["id"],
    processTerm: (term) => {
      const t = term.toLowerCase();
      return t.length > 2 && !STOPWORDS.has(t) ? t : null;
    },
    searchOptions: { boost: { text: 2 }, prefix: true, fuzzy: 0.15 },
  });
  ms.addAll(docs);
  const queryTerms = contentTerms(question);
  if (!queryTerms.length) return { passages: [], coverage: 0, matchedTerms: [], queryTerms };

  const results = ms.search(queryTerms.join(" ")).slice(0, k);
  const byId = new Map(docs.map((d) => [d.id, d]));
  const passages = results.map((r) => byId.get(r.id as string)!).filter(Boolean);

  // Coverage: share of the question's content terms that the top passages actually match.
  const matched = new Set<string>();
  for (const r of results.slice(0, 3)) {
    for (const qt of r.queryTerms) matched.add(qt);
  }
  const matchedTerms = queryTerms.filter((t) => matched.has(t));
  return { passages, coverage: matchedTerms.length / queryTerms.length, matchedTerms, queryTerms };
}

export const CONFIDENCE_THRESHOLD = 0.7;
export const COVERAGE_THRESHOLD = 0.5;

/** Hand off when retrieval is weak or the model isn't confident. */
export function shouldHandOff(r: { coverage: number; passages: Passage[] }, modelConfidence: number | null = null): boolean {
  if (r.passages.length === 0) return true;
  if (r.coverage < COVERAGE_THRESHOLD) return true;
  if (modelConfidence != null && modelConfidence < CONFIDENCE_THRESHOLD) return true;
  return false;
}

export function notesToPassages(name: string, text: string, max = 60): Passage[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 40)
    .slice(0, max)
    .map((p, i) => ({ id: `U-${i + 1}`, kind: "upload" as const, lesson: null, label: `${name} · ¶${i + 1}`, text: p.slice(0, 2000) }));
}
