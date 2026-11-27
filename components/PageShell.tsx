import type { ReactNode } from "react";

/** Plain product-page container: no concept header (see CLAUDE.md). */
export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6">
      <h1 className="font-heading text-[28px] font-normal text-ink sm:text-[34px]">
        <b>{title}</b>
      </h1>
      {children}
    </div>
  );
}
