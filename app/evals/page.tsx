import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { EvalDashboard } from "./EvalDashboard";

export const metadata: Metadata = { title: "Evals & Metrics · InterviewKickstart" };

export default function EvalsPage() {
  return (
    <PageShell title="Evals & Metrics">
      <EvalDashboard />
    </PageShell>
  );
}
