import type { Theme } from "./schema";

const LINES: Partial<Record<Theme, string>> = {
  "Refund process": "We're sorry your refund has taken this long. A member of our support team will contact you to check the status and next steps.",
  "Sales pressure": "Thank you for telling us about your sales call. That isn't the experience we want anyone to have, and a team lead will follow up with you personally.",
  "Doubt resolution": "Sorry your questions went unanswered. A learning-support lead will reach out to help with the open doubts.",
  "Class size / attention": "Thank you for the honest feedback on class size. Our academics team will reach out to understand what support would help you.",
  "Instructor quality": "Thank you for sharing this. Our academics team will contact you to hear more about your classes.",
  "Career support": "We're sorry career support didn't feel personal. A career services member will reach out to you directly.",
  Scheduling: "Sorry about the schedule changes. Our operations team will contact you to help plan around them.",
  "Price / value": "Thank you for raising this. A member of our team will contact you to go through the details of your enrolment.",
  "Curriculum & structure": "Thanks for the feedback on the course content. Our curriculum team will reach out to learn more.",
};

/** Safe template reply used in demo mode and as a fallback when a model draft fails the guardrails. */
export function templateReply(themes: Theme[]): string {
  const line = themes.map((t) => LINES[t]).find(Boolean) ?? "Thank you for your feedback. A member of our team will reach out to you directly.";
  return `Hi there. ${line} – The team`;
}
