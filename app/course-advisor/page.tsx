import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { WhyThisExists } from "@/components/WhyThisExists";
import { AdvisorChat } from "./AdvisorChat";

export const metadata: Metadata = { title: "Course Advisor · IK AI Copilot" };

export default function CourseAdvisorPage() {
  return (
    <>
      <PageHeader
        eyebrow="Module 1 · Visit"
        title={
          <>
            <b>Find the right program</b> in under 2 minutes
          </>
        }
        intro="An honest AI advisor. It answers only from public information, never quotes prices or promises placement, and hands you to a human when it isn't sure."
      />
      <div className="mx-auto max-w-[1200px] space-y-8 px-4 py-8 sm:px-6">
        <AdvisorChat />
        <WhyThisExists
          items={[
            { label: "Problem", text: "on the public site, the only way to learn about programs is to book a webinar." },
            {
              label: "Hypothesis",
              text: "an honest AI advisor answers common questions instantly, so more visitors become qualified leads and fewer feel over-sold.",
            },
            { label: "Primary metric", text: "qualified leads per 1,000 visitors." },
            { label: "Guardrails", text: "refund requests and 1-star reviews mentioning sales." },
          ]}
        />
      </div>
    </>
  );
}
