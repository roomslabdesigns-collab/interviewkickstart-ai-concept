import type { ButtonHTMLAttributes } from "react";

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean };

export function Chip({ selected = false, className = "", type = "button", ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
        selected
          ? "border-accent bg-accent text-white"
          : "border-border bg-white text-ink hover:border-accent hover:text-accent-dark"
      } ${className}`}
      {...props}
    />
  );
}
