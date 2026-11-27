import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Tag } from "@/components/Tag";
import { journeyModules, getModule } from "@/lib/modules";

export default function HomePage() {
  const steps = journeyModules();
  const evals = getModule("evals");

  return (
    <>
      <PageHeader
        title={
          <>
            <b>6 ways AI can fix</b> the upskilling journey, from first visit to job offer
          </>
        }
        intro="Visit → Assess → Buy → Learn → Practise → Review. Each step has one AI feature, measured with real evals."
      />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <ol aria-label="Learner journey" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6" data-testid="journey-strip">
          {steps.map((m, i) => (
            <li key={m.slug} className="relative">
              <Link
                href={`/${m.slug}`}
                className="flex h-full flex-col rounded-lg border border-border bg-white p-4 shadow-[var(--shadow-card)] transition hover:border-accent"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                    {i + 1}. {m.journeyStep}
                  </span>
                  {m.built ? <Tag tone="green">Live</Tag> : null}
                </span>
                <span className="mt-2 font-heading text-base font-bold text-ink-dark">{m.title}</span>
                <span className="mt-1 text-sm text-muted">{m.description}</span>
              </Link>
            </li>
          ))}
        </ol>
        {evals ? (
          <p className="mt-6 text-sm text-muted">
            Every module is checked by the{" "}
            <Link href="/evals" className="font-medium text-accent-dark underline">
              Evals &amp; Metrics
            </Link>{" "}
            dashboard: correct, safe, grounded and handed off when it should be.
          </p>
        ) : null}
      </div>
    </>
  );
}
