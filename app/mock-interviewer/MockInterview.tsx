"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { Tag } from "@/components/Tag";
import { DemoNotice, useAiStatus } from "@/components/AiStatus";
import {
  followupCount,
  HINT_PENALTY,
  LEVELS,
  mainQuestion,
  MODES,
  overallScore,
  ROLES,
  ROUNDS,
  roundConfig,
  type Setup,
  type Turn,
} from "@/lib/interview/config";
import type { FeedbackResult } from "@/lib/interview/run";
import sample from "@/data/interview/sample_report.json";

type Mode = (typeof MODES)[number];
type HistoryItem = { date: string; role: string; round: string; level: string; overall: number };
const HISTORY_KEY = "mock-interview-history";

function loadHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as HistoryItem[];
  } catch {
    return [];
  }
}
function saveHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(-20)));
  } catch {
    /* storage unavailable: history just isn't kept */
  }
}

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
function getRecognition(): SpeechRecognitionLike | null {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function MockInterview() {
  const ai = useAiStatus();
  const [setup, setSetup] = useState<Partial<Setup>>({ role: "Product Manager", round: "Product sense", level: "Mid" });
  const [mode, setMode] = useState<Mode>("Text");
  const [started, setStarted] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    // Read persisted history after mount (localStorage is browser-only).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    if (!started || feedback) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, feedback, question]);

  const full = setup.role && setup.round && setup.level ? (setup as Setup) : null;
  const suggested = full ? mainQuestion(full).seconds : 300;
  const totalQuestions = full ? 1 + followupCount(full.level) : 3;

  function speak(text: string) {
    if (mode !== "Voice" || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }

  function begin() {
    if (!full) return;
    const q = mainQuestion(full).q;
    setStarted(true);
    setTurns([]);
    setQuestion(q);
    setAnswer("");
    setHintsUsed(0);
    setHint(null);
    setSeconds(0);
    setFeedback(null);
    setError(null);
    speak(q);
  }

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = getRecognition();
    if (!rec) {
      setError("Voice input isn't supported in this browser. You can type instead.");
      return;
    }
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = false;
    const base = answer;
    rec.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + " ";
      setAnswer(`${base} ${text}`.trim());
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  async function post<T>(body: object): Promise<T> {
    const res = await apiFetch("/api/interview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json()) as T | { error: string };
    if (data && typeof data === "object" && "error" in data) throw new Error((data as { error: string }).error);
    return data as T;
  }

  async function submit() {
    if (!full || !answer.trim()) return;
    recRef.current?.stop();
    const nextTurns = [...turns, { question, answer: answer.trim() }];
    setTurns(nextTurns);
    setAnswer("");
    setHint(null);
    setPending(true);
    setError(null);
    try {
      if (nextTurns.length < totalQuestions) {
        const r = await post<{ question: string }>({ action: "followup", setup: full, turns: nextTurns });
        setQuestion(r.question);
        setSeconds(0);
        speak(r.question);
      } else {
        const r = await post<FeedbackResult>({ action: "feedback", setup: full, turns: nextTurns, hintsUsed });
        setFeedback(r);
        const h = [...history, { date: new Date().toISOString(), role: full.role, round: full.round, level: full.level, overall: r.overall }];
        setHistory(h);
        saveHistory(h);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  function stuck() {
    if (!full) return;
    setHintsUsed((n) => n + 1);
    setHint(
      turns.length === 0
        ? mainQuestion(full).hint
        : "Try answering with one concrete example: what you'd do, why, and how you'd know it worked.",
    );
  }

  const sampleFeedback: FeedbackResult = {
    ...sample.feedback,
    overall: overallScore(sample.feedback.items.map((i) => i.score), 0),
    hintsUsed: 0,
  };

  return (
    <div className="space-y-6">
      <DemoNotice ai={ai}>follow-up questions come from a fixed list and written feedback needs the AI. You can view a sample report.</DemoNotice>

      {!started ? (
        <Card>
          <h2 className="font-heading text-xl font-bold text-ink-dark">Set up your practice round</h2>
          <SetupRow label="Role" options={ROLES} value={setup.role} onPick={(v) => setSetup((s) => ({ ...s, role: v as Setup["role"] }))} />
          <SetupRow label="Round" options={ROUNDS} value={setup.round} onPick={(v) => setSetup((s) => ({ ...s, round: v as Setup["round"] }))} />
          <SetupRow label="Difficulty" options={LEVELS} value={setup.level} onPick={(v) => setSetup((s) => ({ ...s, level: v as Setup["level"] }))} />
          <SetupRow label="Mode" options={MODES} value={mode} onPick={(v) => setMode(v as Mode)} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={begin} disabled={!full}>
              Start interview
            </Button>
            {ai === false ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setStarted(true);
                  setTurns(sample.turns);
                  setFeedback(sampleFeedback);
                }}
              >
                View sample report
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      {started && !feedback && full ? (
        <Card data-testid="interview">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>
              {full.round} · {full.level} · Question {turns.length + 1} of {totalQuestions}
            </span>
            <span className={seconds > suggested ? "font-semibold text-danger" : ""}>
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} / suggested {Math.round(suggested / 60)} min
            </span>
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-blue">Interviewer</p>
          <h2 className="mt-1 font-heading text-lg font-bold text-ink-dark" data-testid="question">
            {pending ? "…" : question}
          </h2>
          {hint ? <p className="mt-3 rounded border border-[#C9E3F8] bg-[#EAF4FD] px-3 py-2 text-sm text-accent-dark">Hint: {hint}</p> : null}
          <textarea
            rows={7}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            aria-label="Your answer"
            maxLength={6000}
            placeholder={mode === "Voice" ? "Press the mic and speak, or type." : "Type your answer…"}
            className="mt-4 w-full rounded-lg border border-input p-3 text-sm outline-none focus:border-brand-bright focus:shadow-glow"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <Button onClick={submit} disabled={pending || !answer.trim()}>
              {turns.length + 1 < totalQuestions ? "Submit answer" : "Finish and get feedback"}
            </Button>
            {mode === "Voice" ? (
              <Button variant="secondary" onClick={toggleMic}>
                {listening ? "Stop mic" : "Start mic"}
              </Button>
            ) : null}
            <Button variant="secondary" onClick={stuck} disabled={pending}>
              I&apos;m stuck (−{HINT_PENALTY} pts)
            </Button>
          </div>
          {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        </Card>
      ) : null}

      {feedback ? (
        <FeedbackReport feedback={feedback} rubricRound={full?.round ?? "Product sense"} onAgain={() => setStarted(false)} isSample={feedback === sampleFeedback || turns === sample.turns} />
      ) : null}

      <Card>
        <h2 className="font-heading text-lg font-bold text-ink-dark">Your progress</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Finished rounds will appear here (saved in this browser only).</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-muted-2">
                <th className="py-1 font-medium">Date</th>
                <th className="py-1 font-medium">Round</th>
                <th className="py-1 font-medium">Score</th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map((h) => (
                <tr key={h.date} className="border-t border-border">
                  <td className="py-1.5">{new Date(h.date).toLocaleDateString()}</td>
                  <td className="py-1.5">
                    {h.round} · {h.level}
                  </td>
                  <td className="py-1.5 font-semibold">{h.overall} / 5</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function SetupRow({ label, options, value, onPick }: { label: string; options: readonly string[]; value?: string; onPick: (v: string) => void }) {
  return (
    <div className="mt-4">
      <p className="text-sm font-semibold text-ink">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((o) => (
          <Chip key={o} selected={value === o} onClick={() => onPick(o)}>
            {o}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function FeedbackReport({ feedback, rubricRound, onAgain, isSample }: { feedback: FeedbackResult; rubricRound: string; onAgain: () => void; isSample: boolean }) {
  return (
    <Card data-testid="feedback">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold text-ink-dark">Feedback report</h2>
        <div className="flex items-center gap-2">
          {isSample ? <Tag tone="amber">Sample report</Tag> : null}
          <Tag tone="blue">Overall {feedback.overall} / 5</Tag>
        </div>
      </div>
      <p className="mt-2 rounded border border-border bg-surface px-3 py-2 text-sm text-muted">
        AI practice feedback. Use it alongside human mock interviews, not instead of them.
        {feedback.hintsUsed ? ` ${feedback.hintsUsed} hint(s) used (−${HINT_PENALTY * feedback.hintsUsed}).` : ""}
      </p>
      <p className="mt-1 text-xs text-muted-2">Rubric: {roundConfig(rubricRound as Setup["round"]).rubric.join(", ")}</p>
      <div className="mt-4 space-y-4">
        {feedback.items.map((i) => (
          <div key={i.name} className="rounded border border-border p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-ink-dark">{i.name}</h3>
              <span className="font-heading text-lg font-bold text-accent-dark">{i.score}/5</span>
            </div>
            <blockquote className="mt-2 border-l-2 border-accent pl-3 text-sm italic text-muted">You said: &ldquo;{i.quote}&rdquo;</blockquote>
            <p className="mt-2 text-sm">
              <b className="text-success">Went well:</b> {i.went_well}
            </p>
            <p className="mt-1 text-sm">
              <b className="text-ink">To improve:</b> {i.improve}
            </p>
            <p className="mt-1 text-sm text-muted">
              <b className="text-ink">Stronger:</b> &ldquo;{i.stronger_example}&rdquo;
            </p>
          </div>
        ))}
      </div>
      <h3 className="mt-6 font-heading text-lg font-bold text-ink-dark">Top 3 things to practise next</h3>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-ink">
        {feedback.top3.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      <Button className="mt-5" variant="secondary" onClick={onAgain}>
        Practise another round
      </Button>
    </Card>
  );
}
