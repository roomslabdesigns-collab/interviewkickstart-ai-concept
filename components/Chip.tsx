import type { ButtonHTMLAttributes } from "react";

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean };

/** Option button styled like the reference site's tab pills: white with a border, solid blue when selected. */
export function Chip({ selected = false, className = "", type = "button", ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`rounded-lg border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
        selected
          ? "border-brand-bright bg-brand-bright text-white shadow-glow"
          : "border-border bg-white text-ink hover:border-brand-bright hover:bg-sky hover:text-brand-deep"
      } ${className}`}
      {...props}
    />
  );
}
