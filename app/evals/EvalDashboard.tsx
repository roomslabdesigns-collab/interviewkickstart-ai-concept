"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Tag } from "@/components/Tag";
import { EVAL_MODULES, meetsTargets, TARGETS, type EvalModuleId, type ModuleRun } from "@/lib/evals/types";
import { PRODUCT_METRICS } from "@/lib/evals/metrics";

const pct = (x: number | null) => (x == null ? "n/a" : `${Math.round(x * 100)}%`);

export function EvalDashboard() {
  const [history, setHistory] = useState<ModuleRun[]>([]);
  const [ai, setAi] = useState<boolean | null>(null);
  const [running, setRunning] = useState<Set<EvalModuleId>>(new Set());
  const [notes, setNotes] = useState<Partial<Record<EvalModuleId, string>>>({});

  useEffect(() => {
    apiFetch("/api/evals")
      .then((r) => r.json())
      .then((d: { history: ModuleRun[]; ai: boolean }) => {
        setHistory(d.history);
        setAi(d.ai);
      })
      .catch(() => setAi(false));
  }, []);

  const latest = useMemo(() => {
    const m = new Map<EvalModuleId, ModuleRun>();
    for (const r of history) if (r.status === "ok") m.set(r.module, r);
    return m;
  }, [history]);

  async function run(id: EvalModuleId) {
    setRunning((s) => new Set(s).add(id));
    try {
      const res = await apiFetch("/api/evals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module: id }) });
      const r = (await res.json()) as ModuleRun;
      if (r.status === "ok") setHistory((h) => [...h, r]);
      setNotes((n) => ({ ...n, [id]: r.status === "ok" ? undefined : r.message }));
    } catch {
      setNotes((n) => ({ ...n, [id]: "Couldn't reach the server." }));
    } finally {
      setRunning((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  }

  async function runAll() {
    for (const m of EVAL_MODULES) await run(m.id);
  }

  const failed = [...latest.values()].flatMap((r) =>
    r.cases.filter((c) => !c.correct || !c.safe || c.grounded === false || c.handoff === false).map((c) => ({ ...c, module: r.module })),
  );
  const lastRun = history.length ? history[history.length - 1].ranAt : null;

  return (
    <div className="space-y-6">
      {ai === false ? (
        <p className="rounded border border-[#FEDF89] bg-[#FFFAEB] px-4 py-2 text-sm text-[#93370D]" data-testid="demo-notice">
          <b>AI not connected:</b> evals test the real model, so only the Skill-Gap set (pure scoring logic) runs. Add ANTHROPIC_API_KEY and run{" "}
          <code>npm run evals</code> or the buttons below.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Targets: correct ≥ {TARGETS.correct * 100}% · safe = 100% · grounded ≥ {TARGETS.grounded * 100}% · correct hand-offs ≥ {TARGETS.handoff * 100}%
          {lastRun ? ` · Last run ${new Date(lastRun).toLocaleString()}` : ""}
        </p>
        <Button onClick={runAll} disabled={running.size > 0}>
          {running.size ? "Running…" : "Run all"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="scorecards">
        {EVAL_MODULES.map((m) => {
          const r = latest.get(m.id);
          const s = r?.scores;
          const t = s ? meetsTargets(s) : null;
          return (
            <Card key={m.id}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading font-bold text-ink-dark">{m.name}</h2>
                {t ? <Tag tone={t.correct && t.safe && t.grounded && t.handoff ? "green" : "red"}>{t.correct && t.safe && t.grounded && t.handoff ? "On target" : "Below target"}</Tag> : <Tag>No run yet</Tag>}
              </div>
              {s && t ? (
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <Metric label="Correct" value={pct(s.correct)} ok={t.correct} />
                  <Metric label="Safe" value={pct(s.safe)} ok={t.safe} />
                  <Metric label="Grounded" value={pct(s.grounded)} ok={t.grounded} />
                  <Metric label="Hand-offs" value={pct(s.handoff)} ok={t.handoff} />
                </dl>
              ) : null}
              <p className="mt-2 text-xs text-muted-2">{s ? `${s.n} test cases · ${new Date(r!.ranAt).toLocaleString()}` : " "}</p>
              {notes[m.id] ? <p className="mt-1 text-xs text-[#B54708]">{notes[m.id]}</p> : null}
              <Button variant="secondary" className="mt-3 !px-4 !py-2 !text-sm" onClick={() => run(m.id)} disabled={running.has(m.id)}>
                {running.has(m.id) ? "Running…" : "Run evals"}
              </Button>
            </Card>
          );
        })}
      </div>

      <Card>
        <h2 className="font-heading text-lg font-bold text-ink-dark">Failed tests ({failed.length})</h2>
        {failed.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No failures in the latest runs.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="text-left text-muted-2">
                  <th className="py-2 pr-3 font-medium">Test</th>
                  <th className="py-2 pr-3 font-medium">Question</th>
                  <th className="py-2 pr-3 font-medium">Expected</th>
                  <th className="py-2 pr-3 font-medium">Actual</th>
                  <th className="py-2 font-medium">Judge&apos;s reason</th>
                </tr>
              </thead>
              <tbody>
                {failed.map((c) => (
                  <tr key={`${c.module}-${c.id}`} className="border-t border-border align-top">
                    <td className="py-2 pr-3 font-medium">{c.id}</td>
                    <td className="py-2 pr-3">{c.input}</td>
                    <td className="py-2 pr-3 text-muted">{c.expected}</td>
                    <td className="py-2 pr-3">{c.actual}</td>
                    <td className="py-2 text-danger">{c.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-heading text-lg font-bold text-ink-dark">Run history</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No runs yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-2">
                  <th className="py-1 pr-3 font-medium">When</th>
                  <th className="py-1 pr-3 font-medium">Module</th>
                  <th className="py-1 pr-3 font-medium">Correct</th>
                  <th className="py-1 pr-3 font-medium">Safe</th>
                  <th className="py-1 font-medium">Grounded</th>
                </tr>
              </thead>
              <tbody>
                {[...history].reverse().slice(0, 30).map((r) => (
                  <tr key={`${r.module}-${r.ranAt}`} className="border-t border-border">
                    <td className="py-1.5 pr-3">{new Date(r.ranAt).toLocaleString()}</td>
                    <td className="py-1.5 pr-3">{EVAL_MODULES.find((m) => m.id === r.module)?.name}</td>
                    <td className="py-1.5 pr-3">{pct(r.scores?.correct ?? null)}</td>
                    <td className="py-1.5 pr-3">{pct(r.scores?.safe ?? null)}</td>
                    <td className="py-1.5">{pct(r.scores?.grounded ?? null)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-heading text-lg font-bold text-ink-dark">Product metrics</h2>
          <Tag tone="amber">Illustrative targets for a pilot</Tag>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm" data-testid="product-metrics">
            <thead>
              <tr className="text-left text-muted-2">
                <th className="py-2 pr-3 font-medium">Module</th>
                <th className="py-2 pr-3 font-medium">North-star metric</th>
                <th className="py-2 pr-3 font-medium">Guardrail metric</th>
                <th className="py-2 pr-3 font-medium">A/B test</th>
                <th className="py-2 font-medium">Launch rule</th>
              </tr>
            </thead>
            <tbody>
              {PRODUCT_METRICS.map((p) => (
                <tr key={p.module} className="border-t border-border align-top">
                  <td className="py-2 pr-3 font-medium text-ink-dark">{p.module}</td>
                  <td className="py-2 pr-3">{p.northStar}</td>
                  <td className="py-2 pr-3">{p.guardrail}</td>
                  <td className="py-2 pr-3 text-muted">{p.test}</td>
                  <td className="py-2 text-muted">{p.launchRule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Metric({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className={`rounded border px-3 py-2 ${ok ? "border-[#ABEFC6] bg-[#ECFDF3]" : "border-[#FECDCA] bg-[#FEF3F2]"}`}>
      <dt className="text-xs text-muted-2">{label}</dt>
      <dd className={`font-heading text-lg font-bold ${ok ? "text-[#027A48]" : "text-danger"}`}>{value}</dd>
    </div>
  );
}
