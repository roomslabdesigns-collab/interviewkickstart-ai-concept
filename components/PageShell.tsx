import type { ReactNode } from "react";

/** Product-page container with a centred Manrope title on a light grid band. */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div className="hero-bg border-b border-border">
        <h1 className="mx-auto max-w-[1200px] px-4 py-8 text-center font-heading text-[28px] font-normal tracking-[0.01em] text-ink sm:px-6 sm:py-10 sm:text-[36px]">
          <b>{title}</b>
        </h1>
      </div>
      <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6">{children}</div>
    </>
  );
}
