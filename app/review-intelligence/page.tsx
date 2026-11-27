import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { ReviewDashboard } from "./ReviewDashboard";

export const metadata: Metadata = { title: "Review Intelligence · InterviewKickstart" };

export default function ReviewIntelligencePage() {
  return (
    <PageShell title="Review Intelligence">
      <ReviewDashboard />
    </PageShell>
  );
}
