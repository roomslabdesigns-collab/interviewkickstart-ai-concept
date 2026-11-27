export type ProductMetric = { module: string; northStar: string; guardrail: string; test: string; launchRule: string };

/** Illustrative targets for a pilot. */
export const PRODUCT_METRICS: ProductMetric[] = [
  {
    module: "Course Advisor",
    northStar: "Qualified leads per 1,000 visitors",
    guardrail: "Refund rate; 1-star reviews mentioning sales",
    test: "50/50 split: current page vs page with the advisor, 4 weeks",
    launchRule: "Ship if leads rise ≥10% and guardrails don't get worse",
  },
  {
    module: "Sales-Call Checker",
    northStar: "Refund requests per 100 enrolments",
    guardrail: "Enrolment conversion; advisor satisfaction",
    test: "Half of advisors get coaching + receipts, half business as usual, 6 weeks",
    launchRule: "Ship if refund requests fall ≥15% with conversion within −3%",
  },
  {
    module: "AI Teaching Assistant",
    northStar: "Median doubt resolution time",
    guardrail: "Wrong-answer reports; week-6 attendance",
    test: "Two comparable batches, one with the assistant, one cohort length",
    launchRule: "Ship if resolution time halves and wrong-answer reports stay under 2%",
  },
  {
    module: "AI Mock Interviewer",
    northStar: "Practice interviews per student",
    guardrail: "Human mock bookings (must not drop); feedback thumbs-down rate",
    test: "Offer to 50% of a cohort for 6 weeks",
    launchRule: "Ship if practice per student doubles and human mock bookings hold",
  },
  {
    module: "Skill-Gap Assessment",
    northStar: "Assessment → enrolment conversion",
    guardrail: "Assessment drop-off; refund rate of assessed students",
    test: "Show the assessment CTA to 50% of fresher / switcher traffic, 4 weeks",
    launchRule: "Ship if conversion of new segments rises ≥10% with no refund increase",
  },
  {
    module: "Review Intelligence",
    northStar: "Time to detect a new recurring issue",
    guardrail: "Mislabel rate on human-checked reviews",
    test: "Run alongside the manual weekly review for 4 weeks",
    launchRule: "Ship if issues surface ≥3 days sooner and mislabel rate < 10%",
  },
];
