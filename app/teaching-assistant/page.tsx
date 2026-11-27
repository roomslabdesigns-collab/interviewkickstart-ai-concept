import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { TeachingAssistant } from "./TeachingAssistant";

export const metadata: Metadata = { title: "AI Teaching Assistant · InterviewKickstart" };

export default function TeachingAssistantPage() {
  return (
    <PageShell title="AI Teaching Assistant">
      <TeachingAssistant />
    </PageShell>
  );
}
