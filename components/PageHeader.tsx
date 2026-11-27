import type { ReactNode } from "react";

/** Hero: centred Manrope title (key words bold), Inter intro, light-blue grid background. */
export function PageHeader({ eyebrow, title, intro }: { eyebrow?: string; title: ReactNode; intro?: ReactNode }) {
  return (
    <section className="hero-bg">
      <div className="mx-auto max-w-[1000px] px-4 pb-12 pt-12 text-center sm:px-6 sm:pt-16">
        {eyebrow ? <p className="text-sm font-semibold uppercase tracking-wider text-slate-blue">{eyebrow}</p> : null}
        <h1 className="mt-2 font-heading text-[32px] font-normal leading-tight text-ink sm:text-[44px]">{title}</h1>
        {intro ? <p className="mx-auto mt-4 max-w-3xl text-lg text-ink sm:text-xl">{intro}</p> : null}
      </div>
    </section>
  );
}
