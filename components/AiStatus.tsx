"use client";

import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";

/** null while loading, then true/false. */
export function useAiStatus(): boolean | null {
  const [ai, setAi] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    apiFetch("/api/status")
      .then((r) => r.json())
      .then((d: { ai: boolean }) => alive && setAi(Boolean(d.ai)))
      .catch(() => alive && setAi(false));
    return () => {
      alive = false;
    };
  }, []);
  return ai;
}

/** Shown when no API key is set: explains what still works. */
export function DemoNotice({ ai, children }: { ai: boolean | null; children: React.ReactNode }) {
  if (ai !== false) return null;
  return (
    <p
      className="rounded border border-[#FEDF89] bg-[#FFFAEB] px-4 py-2 text-sm text-[#93370D]"
      data-testid="demo-notice"
    >
      <span className="font-semibold">Demo mode (AI not connected): </span>
      {children}
    </p>
  );
}
