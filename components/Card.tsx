import type { HTMLAttributes } from "react";

export function Card({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-lg border border-border bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 ${className}`}
      {...props}
    />
  );
}
