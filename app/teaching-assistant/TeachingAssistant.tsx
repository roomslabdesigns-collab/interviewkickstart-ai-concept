"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { KpiCard } from "@/components/KpiCard";
import { Tag } from "@/components/Tag";
import { DemoNotice, useAiStatus } from "@/components/AiStatus";
import { COURSE, COURSE_PASSAGES, notesToPassages, type Passage } from "@/lib/retrieval/course";
import type { TutorMode } from "@/lib/ai/prompts/tutor";
import type { TutorResult } from "@/lib/tutor/answer";

type Msg = { id: number; from: "student" | "ta"; text: string; question?: string; result?: TutorResult; label?: string };
type QueueItem = { id: string; question: string; draft: string; created: number };
type Stats = { ai: number; handedOff: number; totalMs: number };

const STORE = { queue: "ta-queue", faq: "ta-faq", stats: "ta-stats" };
function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

let nextId = 1;
/** Wall-clock helper, only called from event handlers (not during render). */
const nowMs = () => Date.now();

export function TeachingAssistant() {
  const ai = useAiStatus();
  const [view, setView] = useState<"student" | "instructor">("student");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [faq, setFaq] = useState<Passage[]>([]);
  const [notes, setNotes] = useState<Passage[]>([]);
  const [stats, setStats] = useState<Stats>({ ai: 0, handedOff: 0, totalMs: 0 });
  const [highlight, setHighlight] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Restore instructor queue, FAQ and stats saved in this browser.
    /* eslint-disable react-hooks/set-state-in-effect */
    setQueue(load(STORE.queue, []));
    setFaq(load(STORE.faq, []));
    setStats(load(STORE.stats, { ai: 0, handedOff: 0, totalMs: 0 }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function ask(question: string, mode: TutorMode = "answer", previousAnswer: string | null = null, label?: string) {
    setPending(true);
    setError(null);
    setMessages((m) => [...m, { id: nextId++, from: "student", text: label ?? question }]);
    const t0 = nowMs();
    try {
      const res = await apiFetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, mode, previousAnswer, extra: [...notes, ...faq] }),
      });
      const data = (await res.json()) as TutorResult | { error: string };
      if ("error" in data) {
        setError(data.error);
        return;
      }
      const finished = nowMs();
      const ms = finished - t0;
      setMessages((m) => [...m, { id: nextId++, from: "ta", text: data.answer, question, result: data }]);
      const s = { ai: stats.ai + (data.handoff ? 0 : 1), handedOff: stats.handedOff + (data.handoff ? 1 : 0), totalMs: stats.totalMs + ms };
      setStats(s);
      save(STORE.stats, s);
      if (data.handoff && mode === "answer") {
        const q = [...queue, { id: `Q${finished}`, question, draft: data.draft ?? "", created: finished }];
        setQueue(q);
        save(STORE.queue, q);
      }
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q || pending) return;
    setInput("");
    void ask(q);
  }

  function showPassage(id: string) {
    setHighlight(id);
    const el = document.getElementById(`passage-${id}`);
    const panel = panelRef.current;
    if (el && panel) panel.scrollTo({ top: el.offsetTop - panel.offsetTop - 12, behavior: "smooth" });
  }

  async function onUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    let text = "";
    if (file.type === "application/pdf") {
      const form = new FormData();
      form.append("file", file);
      const res = await apiFetch("/api/notes", { method: "POST", body: form });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!data.text) return setError(data.error ?? "Couldn't read that file.");
      text = data.text;
    } else {
      text = await file.text();
    }
    const added = notesToPassages(file.name, text).map((p, i) => ({ ...p, id: `U${notes.length + i + 1}` }));
    if (!added.length) return setError("No readable paragraphs found in that file.");
    setNotes((n) => [...n, ...added]);
  }

  function resolve(item: QueueItem, answer: string | null) {
    const q = queue.filter((x) => x.id !== item.id);
    setQueue(q);
    save(STORE.queue, q);
    if (answer) {
      const f = [...faq, { id: `FAQ${faq.length + 1}`, kind: "faq" as const, lesson: null, label: "Instructor FAQ", text: `Q: ${item.question} A: ${answer}` }];
      setFaq(f);
      save(STORE.faq, f);
    }
  }

  const avg = stats.ai + stats.handedOff ? (stats.totalMs / (stats.ai + stats.handedOff) / 1000).toFixed(1) : "–";

  return (
    <div className="space-y-6">
      <DemoNotice ai={ai}>answers show the most relevant course passage instead of an AI-written answer. Hand-offs work the same.</DemoNotice>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          <b className="text-ink">{COURSE.title}</b> · <Tag tone="amber">Sample lesson material written for this demo</Tag>
        </p>
        <div className="inline-flex rounded border border-border p-0.5" role="tablist" aria-label="View">
          {(["student", "instructor"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded px-4 py-1.5 text-sm font-medium ${view === v ? "bg-accent text-white" : "text-muted"}`}
            >
              {v === "student" ? "Student" : `Instructor${queue.length ? ` (${queue.length})` : ""}`}
            </button>
          ))}
        </div>
      </div>

      {view === "student" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <Card className="flex flex-col self-start !p-0">
            <div className="border-b border-border px-5 py-3">
              <p className="font-heading font-bold text-ink-dark">Ask a doubt</p>
              <p className="text-xs text-muted-2">Answers only from the course material, with citations. Unsure? It goes to your instructor.</p>
            </div>
            <div ref={logRef} className="max-h-[560px] min-h-[320px] space-y-4 overflow-y-auto px-5 py-5" data-testid="ta-log" aria-live="polite">
              {messages.length === 0 ? (
                <div className="space-y-2 text-sm text-muted">
                  <p>Try one of these:</p>
                  {["What chunk size should I use?", "Why do hallucinations happen?", "How should I score evals with an LLM judge?"].map((s) => (
                    <button key={s} type="button" onClick={() => ask(s)} className="block rounded border border-border px-3 py-2 text-left text-ink hover:border-accent">
                      {s}
                    </button>
                  ))}
                </div>
              ) : null}
              {messages.map((m) =>
                m.from === "student" ? (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-lg rounded-br-sm bg-accent px-4 py-2 text-sm text-white">{m.text}</p>
                  </div>
                ) : (
                  <div key={m.id} className="flex justify-start" data-testid="ta-answer">
                    <div className={`max-w-[90%] rounded-lg rounded-bl-sm border px-4 py-3 text-sm ${m.result?.handoff ? "border-[#FEDF89] bg-[#FFFAEB]" : "border-border bg-surface"}`}>
                      <p className="whitespace-pre-line text-ink">{m.text}</p>
                      {m.result && !m.result.handoff ? (
                        <>
                          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-2">
                            {m.result.citations.map((c) => (
                              <button key={c.id} type="button" onClick={() => showPassage(c.id)} className="rounded border border-[#C9E3F8] bg-[#EAF4FD] px-2 py-0.5 font-medium text-accent-dark">
                                {c.label}
                              </button>
                            ))}
                            <span>confidence {m.result.confidence.toFixed(2)}</span>
                            {m.result.mode === "demo" ? <span>· most relevant passage</span> : null}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {(
                              [
                                ["simpler", "Explain simpler"],
                                ["example", "Give an example"],
                                ["quiz", "Quiz me on this"],
                              ] as const
                            ).map(([mode, label]) => (
                              <button
                                key={mode}
                                type="button"
                                disabled={pending}
                                onClick={() => ask(m.question ?? "", mode, m.text, label)}
                                className="rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-ink hover:border-accent"
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </>
                      ) : (
                        <p className="mt-2 text-xs text-muted-2">Added to the instructor queue.</p>
                      )}
                    </div>
                  </div>
                ),
              )}
              {pending ? <p className="text-sm text-muted-2">Looking through the lessons…</p> : null}
            </div>
            <form onSubmit={onSubmit} className="flex gap-2 border-t border-border p-3">
              <label htmlFor="ta-input" className="sr-only">
                Your question
              </label>
              <input
                id="ta-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Ask about this week's lessons…"
                className="min-w-0 flex-1 rounded-lg border border-input px-3 py-2 text-base outline-none focus:border-brand-bright focus:shadow-glow"
              />
              <Button type="submit" disabled={pending || !input.trim()}>
                Ask
              </Button>
            </form>
            {error ? <p className="px-4 pb-3 text-sm text-danger">{error}</p> : null}
          </Card>

          <Card className="!p-0">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <p className="font-heading font-bold text-ink-dark">Course material</p>
              <label className="cursor-pointer text-sm font-medium text-link hover:underline">
                Add notes (PDF or text)
                <input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" className="sr-only" onChange={onUpload} />
              </label>
            </div>
            <div ref={panelRef} className="relative max-h-[620px] overflow-y-auto px-5 py-4 text-sm" data-testid="material-panel">
              {notes.length ? <PassageGroup title={`Your notes (${notes.length})`} passages={notes} highlight={highlight} /> : null}
              {faq.length ? <PassageGroup title="Instructor FAQ" passages={faq} highlight={highlight} /> : null}
              {COURSE.lessons.map((l) => (
                <PassageGroup
                  key={l.n}
                  title={`Lesson ${l.n}: ${l.title}`}
                  passages={COURSE_PASSAGES.filter((p) => p.lesson === l.n)}
                  highlight={highlight}
                />
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-6" data-testid="instructor-view">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard label="Answered by AI" value={stats.ai} />
            <KpiCard label="Handed off" value={stats.handedOff} />
            <KpiCard label="Avg response time" value={`${avg}s`} />
          </div>
          <Card>
            <h2 className="font-heading text-lg font-bold text-ink-dark">Instructor queue ({queue.length})</h2>
            {queue.length === 0 ? <p className="mt-2 text-sm text-muted">No open doubts. Handed-off questions appear here.</p> : null}
            <ul className="mt-3 space-y-4">
              {queue.map((item) => (
                <QueueRow key={item.id} item={item} onResolve={resolve} />
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-heading text-lg font-bold text-ink-dark">Approved FAQ ({faq.length})</h2>
            <p className="text-sm text-muted-2">The assistant uses these next time a similar question comes in.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {faq.map((f) => (
                <li key={f.id} className="rounded border border-border p-3 text-ink">
                  {f.text}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}

function PassageGroup({ title, passages, highlight }: { title: string; passages: Passage[]; highlight: string | null }) {
  return (
    <section className="mb-5">
      <h3 className="mb-2 font-semibold text-ink-dark">{title}</h3>
      <div className="space-y-2">
        {passages.map((p) => (
          <p
            key={p.id}
            id={`passage-${p.id}`}
            className={`rounded px-2 py-1 transition ${p.id === highlight ? "bg-[#FFF4C2]" : ""} ${p.kind === "transcript" ? "text-muted" : "text-ink"}`}
          >
            <span className="mr-1 text-xs font-semibold text-accent">{p.kind === "transcript" ? p.label.split(" · ")[1] : p.label.split(" · ")[1] ?? ""}</span>
            {p.text}
          </p>
        ))}
      </div>
    </section>
  );
}

function QueueRow({ item, onResolve }: { item: QueueItem; onResolve: (i: QueueItem, a: string | null) => void }) {
  const [text, setText] = useState(item.draft);
  return (
    <li className="rounded border border-border p-4">
      <p className="text-sm font-semibold text-ink-dark">{item.question}</p>
      <p className="mt-1 text-xs text-muted-2">Asked {new Date(item.created).toLocaleString()}</p>
      <label className="mt-3 block text-xs font-semibold text-muted">
        {item.draft ? "AI draft (edit before approving)" : "Your answer"}
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="mt-1 w-full rounded-lg border border-input p-2 text-sm font-normal text-ink outline-none focus:border-brand-bright focus:shadow-glow"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button className="!px-4 !py-2 !text-sm" disabled={!text.trim()} onClick={() => onResolve(item, text.trim())}>
          Approve
        </Button>
        <Button variant="secondary" className="!px-4 !py-2 !text-sm" onClick={() => onResolve(item, null)}>
          Reject
        </Button>
      </div>
    </li>
  );
}
