"use client";

import { apiFetch } from "@/lib/api";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Tag } from "@/components/Tag";
import { DemoNotice, useAiStatus } from "@/components/AiStatus";
import { buildReceipt, parseTranscript, RECEIPT_FOOTER, RISK_ORDER } from "@/lib/sales/logic";
import { SAMPLE_CALLS, LABELS, type Call, type CallResult, type ClaimLabel, type Risk } from "@/lib/sales/schema";

type Result = CallResult & { mode: "ai" | "demo" };

const LINE_STYLE: Record<ClaimLabel, string> = {
  "Contradicts terms": "bg-[#FEF3F2] border-l-4 border-danger",
  "Not in terms": "bg-[#FFFAEB] border-l-4 border-[#F79009]",
  "Pressure tactic": "bg-[#F4F3FF] border-l-4 border-[#7A5AF8]",
  "Matches terms": "border-l-4 border-[#ABEFC6]",
};
const PRIORITY: ClaimLabel[] = ["Contradicts terms", "Pressure tactic", "Not in terms", "Matches terms"];
const LABEL_TONE: Record<ClaimLabel, "red" | "amber" | "blue" | "green"> = {
  "Contradicts terms": "red",
  "Not in terms": "amber",
  "Pressure tactic": "blue",
  "Matches terms": "green",
};
const RISK_TONE: Record<Risk, "red" | "amber" | "green"> = { High: "red", Medium: "amber", Low: "green" };

async function analyse(call: Call): Promise<Result> {
  const res = await apiFetch("/api/sales", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ call }),
  });
  const data = (await res.json()) as Result | { error: string };
  if ("error" in data) throw new Error(data.error);
  return data;
}

export function SalesChecker() {
  const ai = useAiStatus();
  const [call, setCall] = useState<Call>(SAMPLE_CALLS[3]);
  const [isSample, setIsSample] = useState(true);
  const [pasted, setPasted] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [all, setAll] = useState<Record<string, Result>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function run(c: Call, sample: boolean) {
    setCall(c);
    setIsSample(sample);
    setResult(null);
    setSent(false);
    setError(null);
    setPending(true);
    try {
      const r = await analyse(c);
      setResult(r);
      if (sample) setAll((a) => ({ ...a, [c.id]: r }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  async function runAll() {
    setPending(true);
    setError(null);
    try {
      const entries = await Promise.all(SAMPLE_CALLS.map(async (c) => [c.id, await analyse(c)] as const));
      setAll(Object.fromEntries(entries));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  const receipt = result ? buildReceipt(result.claims) : [];
  const claimsByLine = new Map<number, CallResult["claims"]>();
  for (const c of result?.claims ?? []) claimsByLine.set(c.line, [...(claimsByLine.get(c.line) ?? []), c]);

  return (
    <div className="space-y-6">
      <DemoNotice ai={ai}>the 8 sample calls show pre-written labels. Pasted transcripts need the AI.</DemoNotice>

      <Card>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-ink">Sample calls</p>
            <p className="text-xs text-muted-2">Fictional sample calls, written for this demo.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SAMPLE_CALLS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => run(c, true)}
                  disabled={pending}
                  className={`rounded border px-3 py-2 text-left text-sm transition ${
                    call.id === c.id && isSample ? "border-accent bg-[#EAF4FD]" : "border-border hover:border-accent"
                  }`}
                >
                  <span className="font-semibold text-ink-dark">{c.id}</span> <span className="text-muted">{c.title}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="transcript" className="text-sm font-semibold text-ink">
              Or paste a transcript
            </label>
            <textarea
              id="transcript"
              rows={5}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder={"Advisor: Hi, thanks for joining…\nProspect: …"}
              className="mt-2 w-full rounded-lg border border-input p-3 text-sm outline-none focus:border-brand-bright focus:shadow-glow"
            />
            <Button
              variant="secondary"
              className="mt-2"
              disabled={pending || parseTranscript(pasted).length < 2}
              onClick={() => run({ id: "PASTED", title: "Pasted transcript", lines: parseTranscript(pasted) }, false)}
            >
              Check pasted call
            </Button>
          </div>
        </div>
        {pending ? <p className="mt-3 text-sm text-muted">Checking…</p> : null}
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      </Card>

      {result ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold text-ink-dark">
                {call.id} · {call.title}
              </h2>
              {isSample ? <Tag tone="amber">Fictional sample call</Tag> : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
              <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-danger" /> Contradicts terms</span>
              <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-[#F79009]" /> Not in terms</span>
              <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-sm bg-[#7A5AF8]" /> Pressure tactic</span>
            </div>
            <ol className="mt-4 space-y-1.5" data-testid="transcript">
              {call.lines.map((l, i) => {
                const cs = claimsByLine.get(i) ?? [];
                const top = PRIORITY.find((p) => cs.some((c) => c.label === p));
                const why = cs.map((c) => `${c.label}: ${c.reason}`).join("\n");
                return (
                  <li
                    key={i}
                    title={why || undefined}
                    tabIndex={cs.length ? 0 : undefined}
                    data-label={top ?? ""}
                    className={`group relative rounded px-3 py-1.5 text-sm ${top ? LINE_STYLE[top] : ""}`}
                  >
                    <span className={`font-semibold ${l.speaker === "Advisor" ? "text-accent-dark" : "text-muted"}`}>{l.speaker}:</span>{" "}
                    <span className="text-ink">{l.text}</span>
                    {cs.length && top !== "Matches terms" ? (
                      <span className="pointer-events-none absolute left-3 top-full z-10 mt-1 hidden w-72 rounded bg-ink-dark p-2 text-xs text-white shadow-lg group-hover:block group-focus:block">
                        {cs.map((c) => (
                          <span key={c.quote} className="block">
                            <b>{c.label}:</b> {c.reason}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </Card>

          <div className="space-y-6">
            <Card data-testid="scorecard">
              <h2 className="font-heading text-lg font-bold text-ink-dark">Call scorecard</h2>
              <p className="mt-2 flex items-center gap-2 text-sm">
                Risk <Tag tone={RISK_TONE[result.risk]}>{result.risk}</Tag>
              </p>
              <dl className="mt-3 space-y-1 text-sm">
                {LABELS.map((l) => (
                  <div key={l} className="flex justify-between">
                    <dt className="text-muted">{l}</dt>
                    <dd className="font-semibold text-ink">{result.counts[l]}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm font-semibold text-ink">Coaching tips</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
                {result.coaching_tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </Card>

            <Card className="border-accent" data-testid="receipt">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-blue">For the student</p>
              <h2 className="font-heading text-lg font-bold text-ink-dark">Your promise receipt</h2>
              <p className="mt-1 text-sm text-muted">What was agreed on your call, in the company&apos;s written terms:</p>
              <ul className="mt-3 space-y-2 text-sm">
                {receipt.map((r) => (
                  <li key={r.term_id} className="flex gap-2">
                    <span className="text-success">✓</span>
                    <span className="text-ink">{r.text}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm font-semibold text-ink">{RECEIPT_FOOTER}</p>
              <Button className="mt-4" onClick={() => setSent(true)}>
                Send receipt (demo)
              </Button>
              {sent ? <p className="mt-2 text-xs text-muted-2">Demo only: nothing was sent.</p> : null}
            </Card>
          </div>
        </div>
      ) : null}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-ink-dark">All sample calls by risk</h2>
          <Button variant="secondary" onClick={runAll} disabled={pending}>
            Check all 8 calls
          </Button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm" data-testid="calls-table">
            <thead>
              <tr className="text-left text-muted-2">
                <th className="py-2 pr-3 font-medium">Call</th>
                <th className="py-2 pr-3 font-medium">Risk</th>
                <th className="py-2 font-medium">Issues found</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_CALLS.filter((c) => all[c.id])
                .sort((a, b) => RISK_ORDER[all[a.id].risk] - RISK_ORDER[all[b.id].risk])
                .map((c) => {
                  const r = all[c.id];
                  const issues = r.claims.filter((x) => x.label !== "Matches terms");
                  return (
                    <tr key={c.id} className="border-t border-border align-top">
                      <td className="py-2 pr-3">
                        <button type="button" className="text-left font-medium text-link hover:underline" onClick={() => run(c, true)}>
                          {c.id} · {c.title}
                        </button>
                      </td>
                      <td className="py-2 pr-3">
                        <Tag tone={RISK_TONE[r.risk]}>{r.risk}</Tag>
                      </td>
                      <td className="py-2">
                        {issues.length === 0 ? (
                          <span className="text-muted">None</span>
                        ) : (
                          <span className="flex flex-wrap gap-1">
                            {issues.map((x) => (
                              <Tag key={`${x.line}-${x.quote}`} tone={LABEL_TONE[x.label]}>
                                {x.claim}
                              </Tag>
                            ))}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
          {Object.keys(all).length === 0 ? <p className="mt-2 text-sm text-muted">Click &quot;Check all 8 calls&quot; to fill this table.</p> : null}
        </div>
      </Card>
    </div>
  );
}
