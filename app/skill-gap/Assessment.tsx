"use client";

import { apiFetch } from "@/lib/api";
import { useMemo, useState } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, Legend, ResponsiveContainer, Tooltip } from "recharts";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { SourceTag, Tag } from "@/components/Tag";
import { DemoNotice, useAiStatus } from "@/components/AiStatus";
import { BANKS, ROLE_KEYS, type Mcq, type RoleKey } from "@/lib/assessment/bank";
import {
  buildPlan,
  gapLine,
  learningPath,
  nextDifficulty,
  pickQuestion,
  scoreAreas,
  shuffledOptions,
  strengthLine,
  strengthsAndGaps,
  type Answers,
  type Difficulty,
} from "@/lib/assessment/engine";
import { getProgram } from "@/lib/knowledge";

type Grade = { score: number; criteria: { criterion: string; points: number; met: boolean; note: string }[]; mode: "ai" | "demo" };

export function Assessment() {
  const ai = useAiStatus();
  const [role, setRole] = useState<RoleKey | null>(null);
  const [step, setStep] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>(2);
  const [streak, setStreak] = useState<boolean[]>([]);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState<Mcq | null>(null);
  const [answers, setAnswers] = useState<Answers>({ mcq: [], selfRatings: {}, scenarioScore: null });
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [scenario, setScenario] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bank = role ? BANKS[role] : null;
  const plan = useMemo(() => (bank ? buildPlan(bank) : []), [bank]);
  const done = grade != null;

  function start(r: RoleKey) {
    const b = BANKS[r];
    const p = buildPlan(b);
    const first = p[0].kind === "mcq" ? pickQuestion(b, p[0].area, 2, new Set()) : null;
    setRole(r);
    setStep(0);
    setDifficulty(2);
    setStreak([]);
    setAsked(new Set(first ? [first.id] : []));
    setCurrent(first);
    setAnswers({ mcq: [], selfRatings: {}, scenarioScore: null });
    setRatings({});
    setScenario("");
    setGrade(null);
  }

  function advance(nextStep: number, nextDiff: Difficulty, askedNow: Set<string>) {
    setStep(nextStep);
    const s = plan[nextStep];
    if (s?.kind === "mcq" && bank) {
      const q = pickQuestion(bank, s.area, nextDiff, askedNow);
      setCurrent(q);
      if (q) setAsked(new Set([...askedNow, q.id]));
    } else setCurrent(null);
  }

  function answerMcq(choice: number) {
    if (!current) return;
    const { correct } = shuffledOptions(current);
    const ok = choice === correct;
    const results = [...streak, ok];
    const { difficulty: d, reset } = nextDifficulty(difficulty, results);
    setStreak(reset ? [] : results);
    setDifficulty(d);
    setAnswers((a) => ({ ...a, mcq: [...a.mcq, { questionId: current.id, area: current.area, difficulty: current.difficulty, correct: ok }] }));
    advance(step + 1, d, asked);
  }

  function submitRatings(areas: string[]) {
    const next = { ...answers.selfRatings };
    for (const a of areas) next[a] = ratings[a] ?? 3;
    setAnswers((x) => ({ ...x, selfRatings: next }));
    advance(step + 1, difficulty, asked);
  }

  async function submitScenario() {
    if (!role) return;
    setPending(true);
    setError(null);
    try {
      const res = await apiFetch("/api/assessment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, answer: scenario }),
      });
      const data = (await res.json()) as Grade | { error: string };
      if ("error" in data) setError(data.error);
      else {
        setGrade(data);
        setAnswers((a) => ({ ...a, scenarioScore: data.score }));
      }
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (!role || !bank) {
    return (
      <div className="space-y-6">
        <Card>
          <h2 className="font-heading text-xl font-bold text-ink-dark">Pick your target role</h2>
          <p className="mt-1 text-sm text-muted">
            15 questions, about 15 minutes. Questions adapt to you. You&apos;ll get a radar of 6 skill areas and a 12-week path. We score
            your answers only, never your background, college or age.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {ROLE_KEYS.map((k) => (
              <Chip key={k} onClick={() => start(k)}>
                {BANKS[k].role}
              </Chip>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (done) return <Results role={role} answers={answers} grade={grade} onRestart={() => setRole(null)} />;

  const s = plan[step];
  return (
    <div className="space-y-6">
      <DemoNotice ai={ai}>the scenario question is graded by a simple keyword rubric instead of the AI.</DemoNotice>
      <Card>
        <div className="flex items-center justify-between gap-3 text-sm text-muted">
          <span>
            {bank.role} · Question {step + 1} of {plan.length}
          </span>
          {s?.kind === "mcq" && current ? <Tag tone="blue">Level {current.difficulty}</Tag> : null}
        </div>
        <div className="mt-2 h-1.5 rounded bg-surface">
          <div className="h-1.5 rounded bg-accent" style={{ width: `${(step / plan.length) * 100}%` }} />
        </div>

        {s?.kind === "mcq" && current ? (
          <div className="mt-5" data-testid="mcq">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-blue">{bank.areas.find((a) => a.id === current.area)?.name}</p>
            <h2 className="mt-1 font-heading text-lg font-bold text-ink-dark">{current.q}</h2>
            <div className="mt-4 grid gap-2">
              {shuffledOptions(current).options.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => answerMcq(i)}
                  className="rounded border border-border px-4 py-3 text-left text-sm text-ink transition hover:border-accent hover:bg-[#F5FAFE]"
                >
                  {o}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {s?.kind === "self" ? (
          <div className="mt-5" data-testid="self-rating">
            <h2 className="font-heading text-lg font-bold text-ink-dark">{bank.self_rating[s.index].prompt}</h2>
            <p className="text-sm text-muted">1 = just starting, 5 = could teach it.</p>
            <div className="mt-4 space-y-4">
              {bank.self_rating[s.index].areas.map((id) => (
                <label key={id} className="block text-sm">
                  <span className="flex justify-between text-ink">
                    {bank.areas.find((a) => a.id === id)?.name}
                    <b>{ratings[id] ?? 3}</b>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={ratings[id] ?? 3}
                    onChange={(e) => setRatings((r) => ({ ...r, [id]: Number(e.target.value) }))}
                    className="mt-1 w-full accent-[#3996D2]"
                  />
                </label>
              ))}
            </div>
            <Button className="mt-5" onClick={() => submitRatings(bank.self_rating[s.index].areas)}>
              Next
            </Button>
          </div>
        ) : null}

        {s?.kind === "scenario" ? (
          <div className="mt-5" data-testid="scenario">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-blue">Scenario</p>
            <h2 className="mt-1 font-heading text-lg font-bold text-ink-dark">{bank.scenario.prompt}</h2>
            <textarea
              rows={6}
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              maxLength={4000}
              aria-label="Your answer"
              className="mt-4 w-full rounded-lg border border-input p-3 text-sm outline-none focus:border-brand-bright focus:shadow-glow"
              placeholder="A few sentences is enough."
            />
            <Button className="mt-3" onClick={submitScenario} disabled={pending || !scenario.trim()}>
              {pending ? "Scoring…" : "See my results"}
            </Button>
            {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
          </div>
        ) : null}
      </Card>
    </div>
  );
}

function Results({ role, answers, grade, onRestart }: { role: RoleKey; answers: Answers; grade: Grade | null; onRestart: () => void }) {
  const bank = BANKS[role];
  const scores = scoreAreas(bank, answers);
  const { strengths, gaps } = strengthsAndGaps(scores);
  const path = learningPath(bank, gaps, strengths);
  const program = getProgram(bank.program_id);
  const [showRubric, setShowRubric] = useState(false);
  const [cta, setCta] = useState(false);
  const data = scores.map((s) => ({ area: s.name, You: s.score, Target: s.target }));

  return (
    <div className="space-y-6" data-testid="results">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-bold text-ink-dark">Your starting point: {bank.role}</h2>
          <Button variant="secondary" onClick={onRestart}>
            Retake
          </Button>
        </div>
        <p className="mt-1 text-sm text-muted">This is a starting point, not a verdict. Everyone begins somewhere.</p>
        <div className="mt-4 h-[340px]" data-testid="radar">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} outerRadius="70%">
              <PolarGrid stroke="#E4E7EC" />
              <PolarAngleAxis dataKey="area" tick={{ fontSize: 12, fill: "#475467" }} />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#667085" }} />
              <Radar name="Target for the role" dataKey="Target" stroke="#667085" fill="#667085" fillOpacity={0.08} />
              <Radar name="Where you are" dataKey="You" stroke="#3996D2" fill="#3996D2" fillOpacity={0.35} />
              <Legend />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        <button type="button" className="text-sm font-medium text-link hover:underline" onClick={() => setShowRubric((v) => !v)}>
          How was this scored?
        </button>
        {showRubric ? (
          <div className="mt-3 rounded border border-border bg-surface p-4 text-sm text-muted">
            <p>
              Each area combines your multiple-choice answers (harder questions earn more credit) at 75% and your self-rating at 25%. The
              scenario counts for 25% of {bank.areas.find((a) => a.id === bank.scenario.area)?.name}. Only your answers are scored, never
              your background, college or age.
            </p>
            <p className="mt-3 font-semibold text-ink">Scenario rubric {grade?.mode === "demo" ? "(keyword check, AI not connected)" : ""}</p>
            <ul className="mt-1 space-y-1">
              {(grade?.criteria ?? bank.scenario.rubric.map((r) => ({ ...r, met: false, note: "" }))).map((c) => (
                <li key={c.criterion}>
                  {c.met ? "✓" : "○"} {c.criterion} ({c.points} pts){c.note ? ` · ${c.note}` : ""}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <h3 className="font-heading text-lg font-bold text-ink-dark">Your strengths</h3>
          <ul className="mt-2 space-y-2 text-sm text-ink">
            {strengths.map((s) => (
              <li key={s.id}>✓ {strengthLine(s)}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="font-heading text-lg font-bold text-ink-dark">Where to grow next</h3>
          <ul className="mt-2 space-y-2 text-sm text-ink">
            {gaps.map((g) => (
              <li key={g.id}>→ {gapLine(g)}</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h3 className="font-heading text-lg font-bold text-ink-dark">Your 12-week path</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {path.map((b) => (
            <div key={b.weeks} className="rounded border border-border p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-blue">{b.weeks}</p>
              <p className="mt-1 font-semibold text-ink-dark">{b.focus}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {b.topics.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <Tag tone="blue">Best matching program</Tag>
        <h3 className="mt-2 font-heading text-lg font-bold text-ink-dark">{program.name}</h3>
        <p className="text-sm text-muted">
          {program.duration}
          {bank.program_version ? ` · ${bank.program_version} version` : ""}
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          {program.learn.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <SourceTag sections={["programs"]} />
        <Button className="mt-4" onClick={() => setCta(true)}>
          Discuss my plan with an advisor
        </Button>
        {cta ? (
          <p className="mt-3 text-sm text-muted">
            An advisor would receive your role, radar scores and 12-week path. <Tag tone="amber">Demo: no data is sent anywhere.</Tag>
          </p>
        ) : null}
      </Card>
    </div>
  );
}
