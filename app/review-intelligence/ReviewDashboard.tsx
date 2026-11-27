"use client";

import { apiFetch } from "@/lib/api";
import { useMemo, useState, type ChangeEvent } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { KpiCard } from "@/components/KpiCard";
import { Tag } from "@/components/Tag";
import { DemoNotice, useAiStatus } from "@/components/AiStatus";
import { computeKpis, heatmap, needsHumanCheck, themeCounts, toCsv, topIssues } from "@/lib/reviews/aggregate";
import { reviewsFromCsv, reviewsFromText } from "@/lib/reviews/csv";
import { sampleInputs } from "@/lib/reviews/samples";
import type { LabelledReview, ReviewInput } from "@/lib/reviews/schema";

export function ReviewDashboard() {
  const ai = useAiStatus();
  const [text, setText] = useState("");
  const [inputs, setInputs] = useState<ReviewInput[]>([]);
  const [isSample, setIsSample] = useState(false);
  const [rows, setRows] = useState<LabelledReview[] | null>(null);
  const [mode, setMode] = useState<"ai" | "demo" | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState<number | null>(null);

  async function analyse(list: ReviewInput[]) {
    if (!list.length) return;
    setPending(true);
    setError(null);
    const t0 = performance.now();
    try {
      const res = await apiFetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviews: list }),
      });
      const data = (await res.json()) as { rows: LabelledReview[]; mode: "ai" | "demo" } | { error: string };
      if ("error" in data) setError(data.error);
      else {
        setRows(data.rows);
        setMode(data.mode);
        setElapsed((performance.now() - t0) / 1000);
      }
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function loadSample() {
    const s = sampleInputs();
    setInputs(s);
    setIsSample(true);
    setText("");
    void analyse(s);
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((t) => {
      try {
        const list = reviewsFromCsv(t);
        if (!list.length) return setError("No reviews found in that CSV.");
        setInputs(list);
        setIsSample(false);
        void analyse(list);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't read that CSV.");
      }
    });
    e.target.value = "";
  }

  function analysePasted() {
    const list = reviewsFromText(text);
    setInputs(list);
    setIsSample(false);
    void analyse(list);
  }

  function exportCsv() {
    if (!rows) return;
    const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "review-themes.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <DemoNotice ai={ai}>&quot;Load sample data&quot; shows pre-written labels. Your own reviews need the AI.</DemoNotice>

      <Card>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto]">
          <div>
            <label htmlFor="reviews-text" className="text-sm font-semibold text-ink">
              Paste reviews (one per line)
            </label>
            <textarea
              id="reviews-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="Paste reviews, complaints or support tickets…"
              className="mt-2 w-full rounded-lg border border-input p-3 text-sm outline-none focus:border-brand-bright focus:shadow-glow"
            />
          </div>
          <div className="flex flex-wrap items-start gap-3 lg:flex-col lg:pt-7">
            <Button onClick={loadSample} disabled={pending}>
              Load sample data
            </Button>
            <Button variant="secondary" onClick={analysePasted} disabled={pending || !text.trim()}>
              Analyse pasted text
            </Button>
            <label className="cursor-pointer text-sm font-medium text-link hover:underline">
              Upload CSV
              <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} />
            </label>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-2">CSV columns: date, source, rating, text. Sources can be Trustpilot, Reddit, Course Report or support ticket.</p>
        {isSample ? (
          <p className="mt-2">
            <Tag tone="amber">Sample data, written for this demo</Tag>
          </p>
        ) : null}
        {pending ? <p className="mt-3 text-sm text-muted">Analysing {inputs.length} reviews…</p> : null}
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Card>

      {rows ? <Dashboard rows={rows} mode={mode} elapsed={elapsed} onExport={exportCsv} /> : null}
    </div>
  );
}

function Dashboard({
  rows,
  mode,
  elapsed,
  onExport,
}: {
  rows: LabelledReview[];
  mode: "ai" | "demo" | null;
  elapsed: number | null;
  onExport: () => void;
}) {
  const kpis = useMemo(() => computeKpis(rows), [rows]);
  const themes = useMemo(() => themeCounts(rows), [rows]);
  const heat = useMemo(() => heatmap(rows), [rows]);
  const issues = useMemo(() => topIssues(rows), [rows]);
  const check = useMemo(() => needsHumanCheck(rows), [rows]);
  const negatives = rows.filter((r) => r.reply);
  const maxCell = Math.max(1, ...heat.flatMap((h) => h.cells.map((c) => c.count)));

  return (
    <div className="space-y-6" data-testid="review-dashboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {mode === "demo" ? "Pre-written sample labels" : "Labelled by AI"}
          {elapsed != null ? ` · ${elapsed.toFixed(1)}s` : ""}
        </p>
        <Button variant="secondary" onClick={onExport}>
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="kpis">
        <KpiCard label="Total reviews" value={kpis.total} />
        <KpiCard label="% negative" value={`${kpis.pctNegative}%`} />
        <KpiCard label="Top negative theme" value={kpis.topNegativeTheme} />
        <KpiCard label="Severity-3 issues" value={kpis.severity3} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card data-testid="theme-chart">
          <h2 className="font-heading text-lg font-bold text-ink-dark">Themes by sentiment</h2>
          <div className="mt-4 h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={themes} layout="vertical" margin={{ left: 8, right: 8 }}>
                <CartesianGrid horizontal={false} stroke="#E4E7EC" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#667085" }} />
                <YAxis type="category" dataKey="theme" width={150} tick={{ fontSize: 12, fill: "#475467" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="positive" name="Positive" stackId="s" fill="#12B76A" />
                <Bar dataKey="mixed" name="Mixed" stackId="s" fill="#F79009" />
                <Bar dataKey="negative" name="Negative" stackId="s" fill="#D14040" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="font-heading text-lg font-bold text-ink-dark">Journey stage × sentiment</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-2">
                  <th className="py-2 font-medium">Stage</th>
                  <th className="py-2 text-center font-medium">Positive</th>
                  <th className="py-2 text-center font-medium">Mixed</th>
                  <th className="py-2 text-center font-medium">Negative</th>
                </tr>
              </thead>
              <tbody>
                {heat.map((h) => (
                  <tr key={h.stage} className="border-t border-border">
                    <td className="py-2 pr-2 text-ink">{h.stage}</td>
                    {h.cells.map((c) => {
                      const rgb = c.sentiment === "positive" ? "18,183,106" : c.sentiment === "mixed" ? "247,144,9" : "209,64,64";
                      const alpha = c.count ? 0.15 + 0.75 * (c.count / maxCell) : 0;
                      return (
                        <td key={c.sentiment} className="p-1 text-center">
                          <span
                            className="block rounded py-2 font-medium"
                            style={{ background: `rgba(${rgb},${alpha})`, color: alpha > 0.55 ? "#fff" : "#324158" }}
                          >
                            {c.count}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <section>
        <h2 className="font-heading text-xl font-bold text-ink-dark">Top 3 issues this week</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {issues.map((i, n) => (
            <Card key={i.theme}>
              <p className="text-xs font-semibold uppercase tracking-wide text-danger">#{n + 1} · {i.count} reviews</p>
              <h3 className="mt-1 font-heading text-lg font-bold text-ink-dark">{i.theme}</h3>
              <blockquote className="mt-2 border-l-2 border-border pl-3 text-sm italic text-muted">&ldquo;{i.quote}&rdquo;</blockquote>
              <p className="mt-3 text-sm">
                <span className="font-semibold text-ink">Owner: </span>
                {i.owner}
              </p>
              <p className="mt-1 text-sm text-muted">
                <span className="font-semibold text-ink">Suggested fix: </span>
                {i.fix}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card data-testid="human-check">
          <h2 className="font-heading text-lg font-bold text-ink-dark">Needs human check ({check.length})</h2>
          <p className="text-sm text-muted-2">Labels with confidence below 0.7, often sarcasm or mixed reviews.</p>
          <ul className="mt-3 space-y-3">
            {check.length === 0 ? <li className="text-sm text-muted">Nothing to check.</li> : null}
            {check.map((r) => (
              <li key={r.id} className="rounded border border-border p-3 text-sm">
                <p className="text-ink">{r.text}</p>
                <p className="mt-2 flex flex-wrap gap-2">
                  <Tag tone="amber">confidence {r.confidence.toFixed(2)}</Tag>
                  <Tag>{r.sentiment}</Tag>
                  {r.themes.map((t) => (
                    <Tag key={t} tone="blue">
                      {t}
                    </Tag>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="font-heading text-lg font-bold text-ink-dark">Reply drafts ({negatives.length})</h2>
          <p className="text-sm text-muted-2">For negative and mixed reviews. No promises, always a human follow-up.</p>
          <ul className="mt-3 max-h-[520px] space-y-3 overflow-y-auto pr-1">
            {negatives.map((r) => (
              <li key={r.id} className="rounded border border-border p-3 text-sm">
                <p className="text-muted-2">
                  {r.source} · {r.rating ?? "–"}★ · &ldquo;{r.evidence}&rdquo;
                </p>
                <p className="mt-2 text-ink">{r.reply}</p>
                <p className="mt-2">
                  <Tag tone="amber">Draft: needs human approval</Tag>
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
