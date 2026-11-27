"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Chip } from "@/components/Chip";
import { SourceTag, Tag } from "@/components/Tag";
import { FLOW, formatAnswer, ProfileSchema, type PartialProfile, type Profile } from "@/lib/advisor/profile";
import { recommend, type Recommendation } from "@/lib/advisor/recommend";
import type { AdvisorResponse } from "@/lib/advisor/types";

type Msg = {
  id: number;
  from: "bot" | "user";
  text: string;
  sources?: string[];
  handoff?: boolean;
  error?: boolean;
};

type LeadSource = "Book free webinar" | "Talk to an advisor";

let nextId = 1;
const msg = (m: Omit<Msg, "id">): Msg => ({ id: nextId++, ...m });

export function AdvisorChat() {
  const [messages, setMessages] = useState<Msg[]>(() => [msg({ from: "bot", text: FLOW[0].question })]);
  const [profile, setProfile] = useState<PartialProfile>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [openQuestions, setOpenQuestions] = useState<string[]>([]);
  const [lead, setLead] = useState<LeadSource | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLDivElement>(null);

  const fullProfile: Profile | null = useMemo(() => {
    const r = ProfileSchema.safeParse(profile);
    return r.success ? r.data : null;
  }, [profile]);
  const rec: Recommendation | null = useMemo(() => (fullProfile ? recommend(fullProfile) : null), [fullProfile]);

  // Scroll inside the chat box only, never the page.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (lead) leadRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [lead]);

  const currentStep = stepIndex < FLOW.length ? FLOW[stepIndex] : null;

  function choose(value: string) {
    if (!currentStep) return;
    const updated = { ...profile, [currentStep.key]: value } as PartialProfile;
    const added: Msg[] = [msg({ from: "user", text: formatAnswer(currentStep.key, value) })];
    const next = stepIndex + 1;

    if (next < FLOW.length) {
      added.push(msg({ from: "bot", text: FLOW[next].question }));
    } else {
      const done = ProfileSchema.parse(updated);
      const r = recommend(done);
      const intro =
        done.role === "Fresher / Student"
          ? "Thanks! To be honest, most programs are designed for working professionals."
          : "Thanks! Here's my recommendation.";
      added.push(
        msg({
          from: "bot",
          text: `${intro} Best fit: ${r.best.name}${r.version ? ` (${r.version} version)` : ""}, ${r.best.duration}. Alternative: ${r.alternative.name}. You can see why on the right. Ask me anything else about it.`,
          sources: r.sources,
        }),
      );
    }
    setProfile(updated);
    setStepIndex(next);
    setMessages((m) => [...m, ...added]);
  }

  async function ask(e: FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || pending) return;
    setInput("");
    setOpenQuestions((q) => [...q, question]);
    const history = messages
      .filter((m) => !m.error)
      .slice(-10)
      .map((m) => ({ role: m.from === "user" ? ("user" as const) : ("assistant" as const), content: m.text }));
    // The API needs alternating turns starting with a user turn.
    while (history.length && history[0].role !== "user") history.shift();

    setMessages((m) => [...m, msg({ from: "user", text: question })]);
    setPending(true);
    try {
      const res = await apiFetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          profile: fullProfile,
          recommendedProgramId: rec?.best.id ?? null,
          history: mergeTurns(history),
        }),
      });
      const data = (await res.json()) as AdvisorResponse | { error: string };
      if ("error" in data) {
        setMessages((m) => [...m, msg({ from: "bot", text: data.error, error: true })]);
      } else {
        setMessages((m) => [...m, msg({ from: "bot", text: data.reply, sources: data.sources, handoff: data.handoff })]);
      }
    } catch {
      setMessages((m) => [...m, msg({ from: "bot", text: "I couldn't reach the server. Please try again.", error: true })]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Left: chat */}
      <Card className="flex flex-col self-start !p-0">
        <div className="border-b border-border px-5 py-3">
          <p className="font-heading font-bold text-ink-dark">Course Advisor</p>
          <p className="text-xs text-muted-2">Answers only from public information · hands off to a human when unsure</p>
        </div>
        <div
          ref={logRef}
          className="max-h-[560px] min-h-[360px] flex-1 space-y-4 overflow-y-auto px-5 py-5"
          aria-live="polite"
          data-testid="chat-log"
        >
          {messages.map((m) => (
            <ChatBubble key={m.id} m={m} onHandoff={() => setLead("Talk to an advisor")} />
          ))}
          {pending ? <p className="text-sm text-muted-2">Advisor is typing…</p> : null}
          {currentStep ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label={currentStep.label}>
              {currentStep.options.map((o) => (
                <Chip key={o} onClick={() => choose(o)}>
                  {currentStep.key === "hours" ? `${o} hours` : o}
                </Chip>
              ))}
            </div>
          ) : null}
        </div>
        <form onSubmit={ask} className="flex gap-2 border-t border-border p-3">
          <label htmlFor="advisor-input" className="sr-only">
            Ask a question
          </label>
          <input
            id="advisor-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder={currentStep ? "Pick an option above, or ask a question…" : "Ask anything about the programs…"}
            className="min-w-0 flex-1 rounded-lg border border-input px-3 py-2 text-base outline-none focus:border-brand-bright focus:shadow-glow"
          />
          <Button type="submit" disabled={pending || !input.trim()}>
            Send
          </Button>
        </form>
      </Card>

      {/* Right: profile + recommendation */}
      <div className="space-y-6">
        <Card data-testid="profile-card">
          <h2 className="font-heading text-lg font-bold text-ink-dark">Your profile</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {FLOW.map((s) => (
              <div key={s.key} className="flex justify-between gap-4 border-b border-border pb-2 last:border-0">
                <dt className="text-muted-2">{s.label}</dt>
                <dd className="text-right font-medium text-ink">
                  {profile[s.key] ? formatAnswer(s.key, profile[s.key] as string) : <span className="text-muted-2">—</span>}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        {rec ? (
          <RecommendationCard rec={rec} />
        ) : (
          <Card className="border-dashed text-sm text-muted-2">Your recommended program will appear here.</Card>
        )}

        {rec ? (
          <Card>
            <h2 className="font-heading text-lg font-bold text-ink-dark">Next step</h2>
            <p className="mt-1 text-sm text-muted">No pressure. A webinar or a quick chat with a human can confirm the details I can&apos;t.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={() => setLead("Book free webinar")}>Book free webinar</Button>
              <Button variant="secondary" onClick={() => setLead("Talk to an advisor")}>
                Talk to an advisor
              </Button>
            </div>
          </Card>
        ) : null}

        {lead ? (
          <div ref={leadRef}>
            <LeadSummary
              source={lead}
              profile={profile}
              rec={rec}
              questions={openQuestions}
              onClose={() => setLead(null)}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Collapse consecutive same-role turns so the API gets strictly alternating messages. */
function mergeTurns(turns: { role: "user" | "assistant"; content: string }[]) {
  const out: typeof turns = [];
  for (const t of turns) {
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content += `\n${t.content}`;
    else out.push({ ...t });
  }
  // The new question is appended server-side as the last user turn.
  if (out.length && out[out.length - 1].role === "user") out.pop();
  return out;
}

function ChatBubble({ m, onHandoff }: { m: Msg; onHandoff: () => void }) {
  if (m.from === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-lg rounded-br-sm bg-accent px-4 py-2 text-sm text-white">{m.text}</p>
      </div>
    );
  }
  return (
    <div className="flex justify-start" data-testid="bot-message">
      <div
        className={`max-w-[85%] rounded-lg rounded-bl-sm border px-4 py-3 text-sm ${
          m.error ? "border-[#FECDCA] bg-[#FEF3F2] text-danger" : "border-border bg-surface text-ink"
        }`}
      >
        <p className="whitespace-pre-line">{m.text}</p>
        {m.sources ? <SourceTag sections={m.sources} /> : null}
        {m.handoff ? (
          <div className="mt-3">
            <Button variant="secondary" className="!px-4 !py-2 !text-sm" onClick={onHandoff}>
              Talk to an advisor
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function RecommendationCard({ rec }: { rec: Recommendation }) {
  return (
    <Card data-testid="recommendation-card">
      <Tag tone="blue">Best fit for you</Tag>
      <h2 className="mt-2 font-heading text-xl font-bold text-ink-dark">{rec.best.name}</h2>
      <p className="mt-1 text-sm text-muted">
        {rec.best.duration}
        {rec.version ? ` · ${rec.version} version` : ""}
      </p>
      <p className="mt-3 text-sm text-ink">
        <span className="font-semibold">Who it&apos;s for: </span>
        {rec.best.who_for}
      </p>
      <p className="mt-3 text-sm font-semibold text-ink">What you&apos;ll learn</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
        {rec.best.learn.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <p className="mt-3 text-sm font-semibold text-ink">Why this fits you</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">
        {rec.whyFits.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      {rec.notes.map((n) => (
        <p key={n} className="mt-3 rounded border border-[#FEDF89] bg-[#FFFAEB] px-3 py-2 text-sm text-[#93370D]">
          {n}
        </p>
      ))}
      <div className="mt-4 border-t border-border pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-2">Alternative</p>
        <p className="mt-1 text-sm font-medium text-ink">
          {rec.alternative.name} · {rec.alternative.duration}
        </p>
      </div>
      <SourceTag sections={rec.sources} />
    </Card>
  );
}

function LeadSummary({
  source,
  profile,
  rec,
  questions,
  onClose,
}: {
  source: LeadSource;
  profile: PartialProfile;
  rec: Recommendation | null;
  questions: string[];
  onClose: () => void;
}) {
  const rows: [string, string][] = [
    ["Requested", source],
    ["Role", profile.role ?? "—"],
    ["Experience", profile.experience ? formatAnswer("experience", profile.experience) : "—"],
    ["Goal", profile.goal ?? "—"],
    ["Hours", profile.hours ? formatAnswer("hours", profile.hours) : "—"],
    ["Recommended", rec ? `${rec.best.name}${rec.version ? ` (${rec.version})` : ""}` : "—"],
  ];
  return (
    <Card className="border-accent" data-testid="lead-summary">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-ink-dark">Lead summary</h2>
        <button type="button" onClick={onClose} className="text-sm text-muted-2 hover:text-ink" aria-label="Close lead summary">
          Close
        </button>
      </div>
      <p className="mt-1">
        <Tag tone="amber">Demo: no data is sent anywhere.</Tag>
      </p>
      <p className="mt-2 text-sm text-muted">What a human advisor would receive:</p>
      <dl className="mt-3 space-y-1.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-muted-2">{k}</dt>
            <dd className="text-right font-medium text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted-2">Open questions</p>
      {questions.length ? (
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
          {questions.map((q, i) => (
            <li key={`${i}-${q}`}>{q}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-ink">None yet</p>
      )}
    </Card>
  );
}
