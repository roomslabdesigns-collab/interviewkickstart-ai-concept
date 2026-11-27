export type ModuleInfo = {
  slug: string;
  number: number;
  title: string;
  journeyStep: string | null;
  description: string;
  built: boolean;
};

// Order of tabs in the top navigation.
export const MODULES: ModuleInfo[] = [
  {
    slug: "course-advisor",
    number: 1,
    title: "Course Advisor",
    journeyStep: "Visit",
    description: "An honest AI advisor that recommends a program in under 2 minutes, without the sales pitch.",
    built: true,
  },
  {
    slug: "sales-call-checker",
    number: 2,
    title: "Sales-Call Checker",
    journeyStep: "Buy",
    description: "Flags over-promises on sales calls and gives students a written promise receipt.",
    built: false,
  },
  {
    slug: "teaching-assistant",
    number: 3,
    title: "AI Teaching Assistant",
    journeyStep: "Learn",
    description: "Answers doubts 24/7 from the course material, and hands off to an instructor when unsure.",
    built: false,
  },
  {
    slug: "mock-interviewer",
    number: 4,
    title: "AI Mock Interviewer",
    journeyStep: "Practise",
    description: "Unlimited interview practice with specific, rubric-based feedback between human mocks.",
    built: false,
  },
  {
    slug: "skill-gap",
    number: 5,
    title: "Skill-Gap Assessment",
    journeyStep: "Assess",
    description: "A 15-minute adaptive quiz that gives freshers and switchers a personal learning path.",
    built: false,
  },
  {
    slug: "review-intelligence",
    number: 6,
    title: "Review Intelligence",
    journeyStep: "Review",
    description: "Turns hundreds of reviews into weekly themes so the team can spot and fix issues fast.",
    built: false,
  },
  {
    slug: "evals",
    number: 7,
    title: "Evals & Metrics",
    journeyStep: null,
    description: "Automated evals for every module (correct, safe, grounded, handed off) plus pilot metrics.",
    built: false,
  },
];

// Journey order on the home page: Visit → Assess → Buy → Learn → Practise → Review.
export const JOURNEY_ORDER = ["Visit", "Assess", "Buy", "Learn", "Practise", "Review"] as const;

export function journeyModules(): ModuleInfo[] {
  return JOURNEY_ORDER.map((step) => {
    const m = MODULES.find((x) => x.journeyStep === step);
    if (!m) throw new Error(`No module for journey step ${step}`);
    return m;
  });
}

export function getModule(slug: string): ModuleInfo | undefined {
  return MODULES.find((m) => m.slug === slug);
}
