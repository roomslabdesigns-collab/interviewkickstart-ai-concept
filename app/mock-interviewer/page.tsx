import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { MockInterview } from "./MockInterview";

export const metadata: Metadata = { title: "AI Mock Interviewer · InterviewKickstart" };

export default function MockInterviewerPage() {
  return (
    <PageShell title="AI Mock Interviewer">
      <MockInterview />
    </PageShell>
  );
}
