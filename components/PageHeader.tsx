import type { ReactNode } from "react";

/** Page hero: light-blue gradient, Manrope title (key words bold), Inter 20px intro. */
export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: ReactNode; intro?: ReactNode }) {
  return (
    <section className="hero-bg">
      <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
        {eyebrow ? <p className="text-sm font-semibold uppercase tracking-wide text-accent">{eyebrow}</p> : null}
        <h1 className="mt-2 font-heading text-[32px] font-normal leading-tight text-ink sm:text-[42px]">{title}</h1>
        {intro ? <p className="mt-4 max-w-3xl text-lg text-muted sm:text-xl">{intro}</p> : null}
      </div>
    </section>
  );
}
