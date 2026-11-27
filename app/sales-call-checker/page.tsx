import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { SalesChecker } from "./SalesChecker";

export const metadata: Metadata = { title: "Sales-Call Checker · InterviewKickstart" };

export default function SalesCallCheckerPage() {
  return (
    <PageShell title="Sales-Call Checker">
      <SalesChecker />
    </PageShell>
  );
}
