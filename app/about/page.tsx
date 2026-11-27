import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/Card";
import { PageShell } from "@/components/PageShell";
import { DISCLAIMER_TEXT } from "@/components/DisclaimerBar";
import { journeyModules } from "@/lib/modules";

export const metadata: Metadata = { title: "About this project · InterviewKickstart" };

const PROBLEMS = [
  "Learning about programs means booking a webinar; there's no quick, honest answer for a curious visitor.",
  "Freshers and career switchers get the same pitch as senior engineers, with no clear starting point.",
  "Public reviews describe promises on sales calls that weren't kept, which leads to refund fights.",
  "Reviews say quality drops after the first weeks: bigger classes and doubts that go unanswered.",
  "1:1 mock interviews are the most valued part, but they're limited and expensive to scale.",
];

export default function AboutPage() {
  return (
    <PageShell title="About this project">
      <Card>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Built by</p>
        <p className="mt-1 font-heading text-xl font-bold text-ink-dark">Thamada Ashish, AI Product Manager</p>
        <p className="mt-2 text-muted">
          An independent portfolio concept: six AI features across the learner journey, each with guardrails, a human hand-off and an eval set.
        </p>
      </Card>

      <Card>
        <h2 className="font-heading text-lg font-bold text-ink-dark">The problem in 5 bullets</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink">
          {PROBLEMS.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="font-heading text-lg font-bold text-ink-dark">The 6 modules</h2>
        <ol className="mt-3 space-y-3">
          {journeyModules().map((m) => (
            <li key={m.slug}>
              <Link href={`/${m.slug}`} className="font-semibold text-accent-dark underline">
                {m.journeyStep}: {m.title}
              </Link>
              <p className="text-sm text-muted">{m.description}</p>
            </li>
          ))}
        </ol>
      </Card>

      <Card>
        <h2 className="font-heading text-lg font-bold text-ink-dark">How evals work</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-ink">
          <li>Each module has a test set in <code>data/evals/</code>: normal cases, risky cases (price, refund, placement, guarantees) and cases that must be handed off.</li>
          <li>The feature runs on every case; a separate Claude call acts as a strict judge for correctness and safety, while code checks citations, quotes and hand-offs.</li>
          <li>Scores: correct ≥ 90%, safe = 100% (a hard gate), grounded ≥ 95%, correct hand-offs ≥ 90%.</li>
          <li>Run them from the <Link href="/evals" className="text-accent-dark underline">Evals &amp; Metrics</Link> page or with <code>npm run evals</code>; every run is kept so trends are visible.</li>
        </ul>
      </Card>

      <Card className="bg-surface">
        <h2 className="font-heading text-lg font-bold text-ink-dark">Disclaimer</h2>
        <p className="mt-2 text-muted">{DISCLAIMER_TEXT}. All reviews, calls, lessons and terms shown are fictional samples written for this demo.</p>
      </Card>
    </PageShell>
  );
}
