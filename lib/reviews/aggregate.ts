import { HUMAN_CHECK_THRESHOLD, SENTIMENTS, STAGES, THEMES, type LabelledReview, type Theme } from "./schema";

export type Kpis = { total: number; pctNegative: number; topNegativeTheme: string; severity3: number };

export function computeKpis(rows: LabelledReview[]): Kpis {
  const negative = rows.filter((r) => r.sentiment === "negative");
  const counts = themeCounts(rows);
  const top = [...counts].sort((a, b) => b.negative - a.negative)[0];
  return {
    total: rows.length,
    pctNegative: rows.length ? Math.round((negative.length / rows.length) * 100) : 0,
    topNegativeTheme: top && top.negative > 0 ? top.theme : "—",
    severity3: rows.filter((r) => r.severity === 3).length,
  };
}

export type ThemeCount = { theme: Theme; positive: number; mixed: number; negative: number };

export function themeCounts(rows: LabelledReview[]): ThemeCount[] {
  return THEMES.map((theme) => {
    const withTheme = rows.filter((r) => r.themes.includes(theme));
    return {
      theme,
      positive: withTheme.filter((r) => r.sentiment === "positive").length,
      mixed: withTheme.filter((r) => r.sentiment === "mixed").length,
      negative: withTheme.filter((r) => r.sentiment === "negative").length,
    };
  }).filter((t) => t.positive + t.mixed + t.negative > 0);
}

export function heatmap(rows: LabelledReview[]) {
  return STAGES.map((stage) => ({
    stage,
    cells: SENTIMENTS.map((sentiment) => ({
      sentiment,
      count: rows.filter((r) => r.stage === stage && r.sentiment === sentiment).length,
    })),
  }));
}

const OWNERS: Record<Theme, { owner: string; fix: string }> = {
  "Instructor quality": { owner: "Academics", fix: "Track per-instructor ratings weekly; pair new instructors with a lead for the first 4 weeks." },
  "Curriculum & structure": { owner: "Curriculum", fix: "Add practice sets for the hardest weeks and publish the week-by-week plan upfront." },
  "Mock interviews": { owner: "Interview Prep", fix: "Keep interviewer calibration sessions; share feedback templates across interviewers." },
  "Career support": { owner: "Career Services", fix: "Guarantee one individual profile review per learner instead of only group webinars." },
  "Sales pressure": { owner: "Sales", fix: "Ban 'today only' offers, cap follow-up calls, and send a written promise receipt after every call." },
  "Refund process": { owner: "Finance & Support", fix: "Set a refund SLA with weekly status updates; audit what was promised on the sales call." },
  "Class size / attention": { owner: "Academics", fix: "Cap live class size or add breakout TAs once a batch passes a threshold." },
  "Doubt resolution": { owner: "Learning Support", fix: "Add an AI teaching assistant for instant answers and a 24-hour SLA for human hand-offs." },
  "Price / value": { owner: "Product & Pricing", fix: "Make payment options and what's included explicit in writing before payment." },
  Scheduling: { owner: "Operations", fix: "Freeze the schedule 7 days ahead and auto-reschedule any cancelled session." },
  other: { owner: "Support", fix: "Review manually and add a theme if it repeats." },
};

export type Issue = { theme: Theme; count: number; quote: string; owner: string; fix: string };

/** Top negative themes, weighted by severity. */
export function topIssues(rows: LabelledReview[], n = 3): Issue[] {
  const neg = rows.filter((r) => r.sentiment !== "positive");
  const scored = THEMES.map((theme) => {
    const hits = neg.filter((r) => r.themes.includes(theme) && (r.sentiment === "negative" || r.severity >= 2));
    const weight = hits.reduce((s, r) => s + r.severity, 0);
    const worst = [...hits].sort((a, b) => b.severity - a.severity)[0];
    return { theme, count: hits.length, weight, quote: worst?.evidence ?? "" };
  })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.weight - a.weight || b.count - a.count)
    .slice(0, n);
  return scored.map((s) => ({ theme: s.theme, count: s.count, quote: s.quote, ...OWNERS[s.theme] }));
}

export function needsHumanCheck(rows: LabelledReview[]): LabelledReview[] {
  return rows.filter((r) => r.confidence < HUMAN_CHECK_THRESHOLD);
}

function csvCell(v: string | number | null): string {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: LabelledReview[]): string {
  const header = ["id", "date", "source", "rating", "text", "sentiment", "themes", "stage", "severity", "evidence", "confidence", "reply_draft"];
  const lines = rows.map((r) =>
    [r.id, r.date, r.source, r.rating, r.text, r.sentiment, r.themes.join("; "), r.stage, r.severity, r.evidence, r.confidence, r.reply ?? ""]
      .map(csvCell)
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}
