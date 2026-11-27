import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { Assessment } from "./Assessment";

export const metadata: Metadata = { title: "Skill-Gap Assessment · InterviewKickstart" };

export default function SkillGapPage() {
  return (
    <PageShell title="Skill-Gap Assessment">
      <Assessment />
    </PageShell>
  );
}
