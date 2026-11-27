import type { Metadata } from "next";
import { AdvisorChat } from "./AdvisorChat";

export const metadata: Metadata = { title: "Course Advisor · InterviewKickstart" };

export default function CourseAdvisorPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <AdvisorChat />
    </div>
  );
}
