import type { ReactNode } from "react";

type Tone = "grey" | "blue" | "green" | "red" | "amber";

const tones: Record<Tone, string> = {
  grey: "bg-surface text-muted-2 border-border",
  blue: "bg-[#EAF4FD] text-accent-dark border-[#C9E3F8]",
  green: "bg-[#ECFDF3] text-[#027A48] border-[#ABEFC6]",
  red: "bg-[#FEF3F2] text-danger border-[#FECDCA]",
  amber: "bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]",
};

export function Tag({ tone = "grey", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Small grey "Source: <section>" tag shown under any stated fact (guardrail 5). */
export function SourceTag({ sections }: { sections: string[] }) {
  if (sections.length === 0) return null;
  return (
    <p className="mt-2 text-xs text-muted-2" data-testid="source-tag">
      Source: {sections.join(", ")}
    </p>
  );
}
